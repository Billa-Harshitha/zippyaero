"use client";

import { useReducer, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CircleOff, Phone, ShieldCheck, RotateCcw, ListChecks } from "lucide-react";
import { availableActions, callMetrics, demoReducer, initialDemoState, MAX_SAMPLE_CALLS, OUTCOME_LABELS, VOICE_SCENARIOS, type CallAction, type DemoLanguage, type Direction, type ScenarioId } from "@/lib/integrations/voice-simulation";

const ACTION_LABELS: Record<CallAction, string> = {
  answer: "Answer sample call", no_answer: "Simulate no answer", accept: "Consent to sample conversation",
  decline: "Decline conversation", qualify: "Provide sample enquiry", appointment: "Request a sample appointment",
  handoff: "Request human review", complete: "Complete qualification", stop: "Opt out of follow-ups", end: "End simulation",
};
const PHASE_LABELS = { ringing: "Sample ringing", disclosure: "Disclosure & consent", qualification: "Qualification", resolution: "Review outcome", ended: "Finished" } as const;

export function VoiceAgentStudio() {
  const [state, dispatch] = useReducer(demoReducer, initialDemoState);
  const [direction, setDirection] = useState<Direction>("inbound");
  const [scenario, setScenario] = useState<ScenarioId>("real-estate");
  const [language, setLanguage] = useState<DemoLanguage>("english");
  const [priorConsent, setPriorConsent] = useState(false);
  const call = state.calls.find((item) => item.id === state.activeId);
  const active = !!call && call.phase !== "ended";
  const metrics = callMetrics(state.calls);
  const limitReached = state.calls.length >= MAX_SAMPLE_CALLS;

  function begin() {
    dispatch({ type: "start", request: { direction, scenario, language, priorConsent } });
    setPriorConsent(false);
  }

  return (
    <section id="voice-demo" aria-labelledby="voice-demo-title" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono-tech text-[10px] uppercase tracking-[0.22em]">02 / Voice workflow studio</p>
          <h2 id="voice-demo-title" className="mt-2 font-heading text-3xl leading-tight sm:text-4xl">From sample call to reviewed action.</h2>
        </div>
        <span className="rounded-full border border-[#C8A46A] px-3 py-1.5 text-xs font-semibold text-[#4A1025]">Silent · browser-local simulation</span>
      </div>
      <div className="flex items-start gap-2 rounded-xl border border-[#C8A46A]/60 bg-[#F3E9DB] p-4">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#4A1025]" aria-hidden="true" />
        <p className="text-sm leading-relaxed">All contacts are invented and every conversation is scripted. No microphone, audio, real calls, WhatsApp messages, appointments, customer records or provider costs are involved. Dashboard results are session-only and reset when the page is reloaded.</p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
        <div className="rounded-3xl border border-[#4A1025]/15 bg-[#FBF8F1] p-5 sm:p-6 space-y-5">
          <fieldset disabled={active || limitReached} className="space-y-4 disabled:opacity-70">
            <legend className="mb-3 font-heading text-lg font-semibold">Configure a fictional call</legend>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Call direction">
              {(["inbound", "outbound"] as const).map((item) => (
                <button key={item} type="button" aria-pressed={direction === item} onClick={() => { setDirection(item); setPriorConsent(false); }}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold capitalize ${direction === item ? "border-[#4A1025] bg-[#4A1025] text-[#F7F3EA]" : "border-[#C8A46A]/60 text-[#4A1025]"}`}>
                  {item === "inbound" ? <ArrowDownLeft className="h-4 w-4" aria-hidden="true" /> : <ArrowUpRight className="h-4 w-4" aria-hidden="true" />}{item}
                </button>
              ))}
            </div>
            <label className="block text-xs font-semibold">Industry scenario
              <select value={scenario} onChange={(e) => { setScenario(e.target.value as ScenarioId); setPriorConsent(false); }} className="mt-1 block min-h-11 w-full rounded-xl border p-2.5 text-sm">
                {Object.entries(VOICE_SCENARIOS).map(([id, item]) => <option key={id} value={id}>{item.name}</option>)}
              </select>
            </label>
            <label className="block text-xs font-semibold">Transcript language
              <select value={language} onChange={(e) => setLanguage(e.target.value as DemoLanguage)} className="mt-1 block min-h-11 w-full rounded-xl border p-2.5 text-sm">
                <option value="english">English</option><option value="telugu">తెలుగు / Telugu</option><option value="mixed">Telugu + English</option>
              </select>
            </label>
            <div className="rounded-xl border border-[#4A1025]/12 bg-[#F6F1E8] p-3">
              <p className="text-xs font-semibold">Fictional persona</p><p className="mt-1 text-sm">{VOICE_SCENARIOS[scenario].customer}</p>
              <p className="text-xs">{VOICE_SCENARIOS[scenario].interest}</p>
              {state.suppressed.includes(scenario) && <p className="mt-2 text-xs font-semibold">Opted out: outbound simulations for this persona are blocked until the demo is reset.</p>}
            </div>
            {direction === "outbound" && (
              <label className="flex items-start gap-2 rounded-xl border border-[#C8A46A]/60 p-3 text-xs leading-relaxed">
                <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-[#4A1025]" checked={priorConsent} onChange={(e) => setPriorConsent(e.target.checked)} />
                Fictional customer explicitly requested this sample callback. Leave unchecked to demonstrate the consent gate.
              </label>
            )}
            <button type="button" onClick={begin} disabled={active || limitReached} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4A1025] px-4 py-3 text-sm font-semibold text-[#F7F3EA] disabled:opacity-40">
              <Phone className="h-4 w-4" aria-hidden="true" />{direction === "inbound" ? "Start sample inbound call" : "Attempt sample outbound call"}
            </button>
          </fieldset>
          {limitReached && <p role="status" className="text-xs">Sample call limit reached. Reset the workspace to continue.</p>}
          <button type="button" onClick={() => { dispatch({ type: "reset" }); setPriorConsent(false); }} className="inline-flex items-center gap-2 text-xs font-semibold text-[#4A1025]">
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset call workspace
          </button>
        </div>

        <div className="rounded-3xl border border-[#C8A46A]/45 bg-[#FBF8F1] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><p className="font-mono-tech text-[10px] uppercase tracking-widest">Workflow transcript</p><h3 className="font-heading text-xl font-semibold">{call ? `${call.id} / ${VOICE_SCENARIOS[call.scenario].name}` : "Awaiting a sample call"}</h3></div>
            <span role="status" className="rounded-full border border-[#C8A46A]/60 px-3 py-1.5 text-xs font-semibold text-[#4A1025]">{call ? PHASE_LABELS[call.phase] : "Ready"}</span>
          </div>
          <div role="log" aria-label="Simulated call transcript" aria-live="polite" className="min-h-48 max-h-[30rem] overflow-y-auto space-y-3 rounded-2xl border border-[#4A1025]/12 bg-[#F6F1E8] p-3 sm:p-4">
            {!call && <p className="text-sm">Select a fictional scenario and start a simulated call. Review disclosure, consent, qualification and outcome. No audio plays.</p>}
            {call?.transcript.map((line, index) => (
              <div key={index} className={`rounded-xl border p-3 ${line.speaker === "caller" ? "ml-4 border-[#C8A46A]/50 bg-[#FBF8F1] sm:ml-10" : "mr-4 border-[#4A1025]/12 bg-white/70 sm:mr-10"}`}>
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#4A1025]">{line.speaker === "agent" ? "Simulated agent" : line.speaker === "caller" ? "Sample caller" : "Workflow event"}</span>
                <p lang={line.lang} className="mt-1 text-sm leading-relaxed break-words">{line.text}</p>
              </div>
            ))}
          </div>
          {call?.outcome && <div role="status" className="flex items-start gap-2 rounded-xl border border-[#C8A46A]/60 bg-[#F3E9DB] p-3 text-sm"><ListChecks className="mt-0.5 h-4 w-4 shrink-0 text-[#4A1025]" aria-hidden="true" /> <div><strong className="text-[#4A1025]">{OUTCOME_LABELS[call.outcome]}</strong><p className="text-xs">Recorded in the sample dashboard only. No external effect occurred.</p></div></div>}
          {active && <div className="flex flex-wrap gap-2" aria-label="Simulated call actions">
            {availableActions[call.phase].map((action) => <button key={action} type="button" onClick={() => dispatch({ type: "advance", action })} className={`min-h-10 rounded-lg border px-3 py-2 text-xs font-semibold ${action === "end" || action === "stop" || action === "decline" ? "border-[#C8A46A] text-[#4A1025]" : "border-[#4A1025] bg-[#4A1025] text-[#F7F3EA]"}`}>{ACTION_LABELS[action]}</button>)}
          </div>}
        </div>
      </div>

      <div className="rounded-3xl border border-[#C8A46A]/45 bg-[#FBF8F1] p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div><p className="font-mono-tech text-[10px] uppercase tracking-widest">03 / Sample operations dashboard</p><h3 className="mt-1 font-heading text-2xl font-semibold">Call outcomes</h3></div>
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#4A1025]"><CircleOff className="h-4 w-4" aria-hidden="true" /> Live integrations disabled</span>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ["Attempts", metrics.attempts], ["Qualified", metrics.qualified], ["Appointment requests", metrics.appointments],
            ["Human reviews", metrics.handoffs], ["Inbound", metrics.inbound], ["Outbound", metrics.outbound], ["Blocked", metrics.blocked], ["Opt-outs", metrics.optedOut],
          ].map(([label, value]) => <div key={label} className="rounded-xl border border-[#4A1025]/12 bg-[#F6F1E8] p-3 sm:p-4"><p className="text-xs font-semibold">{label}</p><span className="mt-1 block font-heading text-2xl font-bold text-[#4A1025]">{value}</span></div>)}
        </div>
        <div className="space-y-2" aria-label="Sample call records">
          {state.calls.length === 0 && <p className="rounded-xl border border-dashed border-[#C8A46A] p-4 text-sm">Nothing logged yet. Finish a sample call to populate this dashboard.</p>}
          {[...state.calls].reverse().map((record) => (
            <article key={record.id} className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[#4A1025]/12 bg-white/60 p-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold">{record.id} / {VOICE_SCENARIOS[record.scenario].customer}</p>
                <p className="text-xs capitalize">{record.direction} · {record.language} · {record.accepted ? "Conversation consent captured" : "No conversation consent"}</p>
                {record.outcome === "appointment_requested" && <p className="mt-1 text-xs">{VOICE_SCENARIOS[record.scenario].appointment} · Pending fictional human review; not booked</p>}
                {record.outcome === "handoff" && <p className="mt-1 text-xs">Fictional review queue · No transfer or ticket created</p>}
              </div>
              <span className="rounded-full border border-[#C8A46A]/65 px-2.5 py-1 text-[11px] font-semibold text-[#4A1025]">{record.outcome ? OUTCOME_LABELS[record.outcome] : PHASE_LABELS[record.phase]}</span>
            </article>
          ))}
        </div>
        <p className="text-xs">Counts use only the simulated calls above; they are not client performance metrics, billing data or Supabase records.</p>
      </div>
    </section>
  );
}
