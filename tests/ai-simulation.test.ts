import { describe, expect, it } from "vitest";
import { classifyScope, scopeRecommendation } from "@/lib/integrations/scope-assistant";
import { callMetrics, demoReducer, initialDemoState, MAX_SAMPLE_CALLS, type DemoState, type StartRequest, type CallAction } from "@/lib/integrations/voice-simulation";
import { dispatchReadiness, type VoiceDispatchPlan, type LiveVoiceReadiness } from "@/lib/integrations/voice-provider-contract";

const request: StartRequest = { direction: "inbound", scenario: "real-estate", language: "english", priorConsent: false };
const start = (state: DemoState = initialDemoState, overrides: Partial<StartRequest> = {}) => demoReducer(state, { type: "start", request: { ...request, ...overrides } });
const advance = (state: DemoState, ...actions: CallAction[]) => actions.reduce((current, action) => demoReducer(current, { type: "advance", action }), state);

describe("deterministic scope assistant", () => {
  it("prioritizes workflow intent over clinic, handles CRM and distinguishes maintenance from AI", () => {
    expect(classifyScope("Our fictional clinic needs an AI chatbot").id).toBe("workflow");
    expect(classifyScope("Fictional real estate CRM and portal").id).toBe("portal");
    expect(classifyScope("Please maintain a website").id).toBe("support");
    expect(classifyScope("Custom business dashboard").id).toBe("custom");
    expect(classifyScope("మాకు చాట్‌బాట్ కావాలి").id).toBe("workflow");
    expect(scopeRecommendation("clinic", "support_triage").qualificationQuestions.length).toBe(3);
  });
});

describe("silent voice simulation", () => {
  it("requires outbound prior consent, rejects invalid actions and prevents overlapping calls", () => {
    const blocked = start(initialDemoState, { direction: "outbound" });
    expect(blocked.calls[0].outcome).toBe("blocked");
    expect(advance(blocked, "answer", "accept", "appointment")).toEqual(blocked);
    const active = start(blocked, { direction: "outbound", priorConsent: true });
    expect(start(active)).toEqual(active);
    expect(advance(active, "appointment")).toEqual(active);
    const disclosure = advance(active, "answer");
    expect(disclosure.calls[1].phase).toBe("disclosure");
    expect(advance(disclosure, "qualify")).toEqual(disclosure);
  });

  it("walks a consented inbound sample to a qualified appointment request and derives dashboard counts", () => {
    const completed = advance(start(), "answer", "accept", "qualify", "appointment");
    const call = completed.calls[0];
    expect(call).toMatchObject({ accepted: true, qualified: true, phase: "ended", outcome: "appointment_requested" });
    expect(call.transcript.at(-1)?.text).toContain("No booking");
    expect(callMetrics(completed.calls)).toMatchObject({ attempts: 1, inbound: 1, outbound: 0, qualified: 1, appointments: 1, handoffs: 0 });
  });

  it("caps retained sample sessions until reset", () => {
    let state = initialDemoState;
    for (let n = 0; n < MAX_SAMPLE_CALLS; n++) state = advance(start(state), "end");
    expect(state.calls).toHaveLength(MAX_SAMPLE_CALLS);
    expect(start(state)).toEqual(state);
  });

  it("captures refusal, no answer, handoff, and opt-out with subsequent outbound suppression", () => {
    let state = advance(start(initialDemoState, { language: "mixed" }), "no_answer");
    state = advance(start(state), "answer", "decline");
    state = advance(start(state, { scenario: "clinic", language: "telugu" }), "answer", "accept", "handoff");
    state = advance(start(state), "answer", "stop");
    expect(state.suppressed).toEqual(["real-estate"]);
    state = start(state, { direction: "outbound", priorConsent: true });
    expect(state.calls.map((call) => call.outcome)).toEqual(["no_answer", "declined", "handoff", "opted_out", "blocked"]);
    expect(callMetrics(state.calls)).toMatchObject({ attempts: 5, optedOut: 1, blocked: 1, handoffs: 1 });
    expect(state.calls[2].transcript.some((line) => /[\u0C00-\u0C7F]/.test(line.text))).toBe(true);
    expect(demoReducer(state, { type: "reset" })).toEqual(initialDemoState);
  });
});

describe("future server dispatch readiness contract — no provider transport", () => {
  const plan: VoiceDispatchPlan = { accountId: "sample-account", recipientRef: "sample-contact", purpose: "requested callback", direction: "outbound", idempotencyKey: "sample-1" };
  const now = Date.parse("2026-12-24T12:00:00Z");
  const ready: LiveVoiceReadiness = {
    liveActivationApproved: true, providerVerified: true, lawfulRouteVerified: true, operatorApproved: true,
    spendAuthorized: true, killSwitchOff: true, preferencesPermit: true,
    consent: { id: "sample-consent", accountId: plan.accountId, recipientRef: plan.recipientRef, purpose: plan.purpose, direction: "outbound", grantedAt: "2026-12-24T10:00:00Z", expiresAt: "2026-12-25T10:00:00Z", revokedAt: null },
  };
  it("blocks individually missing approval/route/budget/preference and invalid consent", () => {
    expect(dispatchReadiness(plan, ready, now).eligible).toBe(true);
    for (const key of ["liveActivationApproved", "providerVerified", "lawfulRouteVerified", "operatorApproved", "spendAuthorized", "killSwitchOff", "preferencesPermit"] as const) {
      expect(dispatchReadiness(plan, { ...ready, [key]: false }, now).eligible).toBe(false);
    }
    expect(dispatchReadiness(plan, { ...ready, consent: null }, now).eligible).toBe(false);
    expect(dispatchReadiness(plan, { ...ready, consent: { ...ready.consent!, revokedAt: "2026-12-24T11:00:00Z" } }, now).eligible).toBe(false);
    expect(dispatchReadiness(plan, ready, Date.parse("2026-12-26T00:00:00Z")).eligible).toBe(false);
    expect(dispatchReadiness({ ...plan, recipientRef: "another" }, ready, now).eligible).toBe(false);
    expect(dispatchReadiness({ ...plan, purpose: "another" }, ready, now).eligible).toBe(false);
  });
});
