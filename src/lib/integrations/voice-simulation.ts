/**
 * Browser-only, deterministic and synthetic. There is intentionally no transport,
 * telephone number, microphone, recording, provider account or persistent storage.
 */
export type Direction = "inbound" | "outbound";
export type DemoLanguage = "english" | "telugu" | "mixed";
export type ScenarioId = "real-estate" | "clinic" | "construction";
export type Phase = "ringing" | "disclosure" | "qualification" | "resolution" | "ended";
export type Outcome = "blocked" | "no_answer" | "declined" | "qualified" | "appointment_requested" | "handoff" | "opted_out" | "ended_early";
export type CallAction = "answer" | "no_answer" | "accept" | "decline" | "qualify" | "appointment" | "handoff" | "complete" | "stop" | "end";
type Text = Record<DemoLanguage, string>;

const script = (english: string, telugu: string, mixed: string): Text => ({ english, telugu, mixed });

export const VOICE_SCENARIOS: Record<ScenarioId, { name: string; customer: string; question: Text; answer: Text; interest: string; appointment: string }> = {
  "real-estate": {
    name: "Real estate", customer: "Sample buyer RE-01", interest: "Apartment enquiry • sample area", appointment: "Site visit request",
    question: script("Are you interested in a site visit for our sample apartment?", "మా నమూనా అపార్ట్‌మెంట్‌ను చూడటానికి ఆసక్తి ఉందా?", "Sample apartment site visit చేయాలనుకుంటున్నారా?"),
    answer: script("Yes, I am interested in a weekend site visit.", "అవును, వారాంతంలో సందర్శించాలనుకుంటున్నాను.", "అవును, weekend site visit కావాలి."),
  },
  clinic: {
    name: "Clinic reception", customer: "Sample visitor CL-02", interest: "General consultation enquiry • no medical information", appointment: "Consultation request",
    question: script("Would you like the reception team to arrange a general consultation?", "సాధారణ అపాయింట్‌మెంట్ కోసం రిసెప్షన్ బృందం సహాయం కావాలా?", "General consultation కోసం reception team సహాయం కావాలా?"),
    answer: script("Yes, please ask reception about available slots.", "అవును, అందుబాటులో ఉన్న సమయాలను రిసెప్షన్‌ను అడగండి.", "అవును, available slots కోసం reception ని అడగండి."),
  },
  construction: {
    name: "Construction", customer: "Sample client CO-03", interest: "Project estimate enquiry • illustrative scope", appointment: "Consultation request",
    question: script("May our team review your sample project scope and discuss an estimate?", "నమూనా ప్రాజెక్ట్ వివరాలను మా బృందం పరిశీలించవచ్చా?", "Sample project scope review చేసి estimate గురించి మాట్లాడాలా?"),
    answer: script("Yes, I would like a quotation discussion with the project team.", "అవును, ప్రాజెక్ట్ బృందంతో అంచనా గురించి చర్చించాలి.", "అవును, project team తో quotation discussion కావాలి."),
  },
};

export const OUTCOME_LABELS: Record<Outcome, string> = {
  blocked: "Consent gate blocked", no_answer: "No answer", declined: "Declined",
  qualified: "Qualified enquiry", appointment_requested: "Appointment requested",
  handoff: "Human review requested", opted_out: "Opted out", ended_early: "Ended early",
};

export type TranscriptLine = { speaker: "system" | "agent" | "caller"; text: string; lang: "en" | "te" };
export const MAX_SAMPLE_CALLS = 30;
export type DemoCall = {
  id: string; direction: Direction; scenario: ScenarioId; language: DemoLanguage;
  priorConsent: boolean; phase: Phase; accepted: boolean; qualified: boolean;
  transcript: TranscriptLine[]; outcome?: Outcome;
};
export type DemoState = { calls: DemoCall[]; activeId: string | null; suppressed: ScenarioId[]; nextId: number };
export type StartRequest = { direction: Direction; scenario: ScenarioId; language: DemoLanguage; priorConsent: boolean };
export type DemoAction = { type: "start"; request: StartRequest } | { type: "advance"; action: CallAction } | { type: "reset" };

export const initialDemoState: DemoState = { calls: [], activeId: null, suppressed: [], nextId: 1 };

const copy = {
  inbound: script("Incoming sample call. No connection to a real phone.", "నమూనా ఇన్‌కమింగ్ కాల్. నిజమైన ఫోన్‌కు కనెక్షన్ లేదు.", "Incoming sample call. నిజమైన phone connection లేదు."),
  outbound: script("Sample outbound attempt. No number is dialled.", "నమూనా అవుట్‌గోయింగ్ ప్రయత్నం. నంబర్ డయల్ చేయలేదు.", "Sample outbound attempt. Number dial చేయలేదు."),
  disclosure: script("Hello. I am the ZIPPYAERO simulated virtual assistant. This is a silent scripted demonstration. May we continue?", "నమస్కారం. నేను ZIPPYAERO నమూనా వర్చువల్ అసిస్టెంట్‌ని. ఇది నిశ్శబ్ద ప్రదర్శన. కొనసాగించవచ్చా?", "Hello, నేను ZIPPYAERO simulated virtual assistant‌ని. ఇది silent demo. Continue చేయవచ్చా?"),
  accept: script("Yes, continue this sample.", "అవును, నమూనాను కొనసాగించండి.", "Yes, demo continue చేయండి."),
  decline: script("No, thank you.", "లేదు, ధన్యవాదాలు.", "No, thank you."),
  appointment: script("Please note my sample appointment request.", "నా నమూనా అపాయింట్‌మెంట్ అభ్యర్థనను నమోదు చేయండి.", "Sample appointment request note చేయండి."),
  handoff: script("I'd prefer to speak to a human.", "నాకు ఒక వ్యక్తితో మాట్లాడటం ఇష్టం.", "Human agent తో మాట్లాడాలి."),
  stop: script("Please stop contacting me.", "దయచేసి నన్ను తిరిగి సంప్రదించవద్దు.", "దయచేసి contact చేయడం ఆపండి."),
  qualified: script("The sample enquiry details are ready for review. Nothing was sent.", "నమూనా విచారణ వివరాలు పరిశీలనకు సిద్ధంగా ఉన్నాయి. ఏదీ పంపలేదు.", "Sample enquiry review కి ready. ఏదీ send చేయలేదు."),
  appointmentResult: script("A sample request is ready for human review. No booking or message was made.", "నమూనా అభ్యర్థన పరిశీలనకు సిద్ధంగా ఉంది. నిజమైన బుకింగ్ లేదా సందేశం లేదు.", "Sample request review కి ready. Booking లేదా message లేదు."),
  handoffResult: script("A human review task is shown in the demo dashboard. No transfer was made.", "డెమో డాష్‌బోర్డ్‌లో సమీక్ష పని చూపబడింది. నిజమైన బదిలీ లేదు.", "Demo dashboard లో human review task చూపబడింది. Live transfer లేదు."),
  declineResult: script("Understood. Ending this demonstration.", "అర్థమైంది. ఈ ప్రదర్శనను ముగిస్తున్నాను.", "Understood. Demo ముగిస్తున్నాను."),
  stopResult: script("Opt-out saved for this sample persona in this browser session. No follow-up will be simulated.", "ఈ నమూనా వ్యక్తికి ఇక సంప్రదింపు లేదు. ఈ సెషన్‌లో మాత్రమే గుర్తుంచుకుంటాం.", "ఈ sample persona opt-out ఈ session లో save అయింది. Follow-up demo చేయము."),
};

function add(call: DemoCall, speaker: TranscriptLine["speaker"], text: Text | string): DemoCall {
  return { ...call, transcript: [...call.transcript, { speaker, text: typeof text === "string" ? text : text[call.language], lang: typeof text === "string" || call.language === "english" ? "en" : "te" }] };
}
function end(call: DemoCall, outcome: Outcome): DemoCall {
  return { ...call, phase: "ended", outcome };
}

function start(request: StartRequest, state: DemoState): DemoCall {
  const call: DemoCall = { ...request, id: `SIM-${String(state.nextId).padStart(3, "0")}`, phase: "ringing", accepted: false, qualified: false, transcript: [] };
  if (request.direction === "outbound" && (state.suppressed.includes(request.scenario) || !request.priorConsent)) {
    const reason = state.suppressed.includes(request.scenario)
      ? "Suppressed: sample persona opted out during this session."
      : "Blocked: prior sample callback consent is missing.";
    return end(add(call, "system", reason), "blocked");
  }
  return add(call, "system", copy[request.direction]);
}

export const availableActions: Record<Phase, readonly CallAction[]> = {
  ringing: ["answer", "no_answer", "end"],
  disclosure: ["accept", "decline", "stop", "end"],
  qualification: ["qualify", "handoff", "stop", "end"],
  resolution: ["appointment", "handoff", "complete", "stop", "end"],
  ended: [],
};

export function advanceCall(call: DemoCall, action: CallAction): DemoCall {
  if (!availableActions[call.phase].includes(action)) return call;
  switch (action) {
    case "answer": return { ...add(call, "agent", copy.disclosure), phase: "disclosure" };
    case "no_answer": return end(add(call, "system", "Sample caller did not answer. No retry was placed."), "no_answer");
    case "accept": {
      const accepted = add(call, "caller", copy.accept);
      return { ...add(accepted, "agent", VOICE_SCENARIOS[call.scenario].question), phase: "qualification", accepted: true };
    }
    case "decline": return end(add(add(call, "caller", copy.decline), "agent", copy.declineResult), "declined");
    case "stop": return end(add(add(call, "caller", copy.stop), "agent", copy.stopResult), "opted_out");
    case "qualify": return { ...add(add(call, "caller", VOICE_SCENARIOS[call.scenario].answer), "agent", copy.qualified), phase: "resolution", qualified: true };
    case "appointment": return end(add(add(call, "caller", copy.appointment), "agent", copy.appointmentResult), "appointment_requested");
    case "handoff": return end(add(add(call, "caller", copy.handoff), "agent", copy.handoffResult), "handoff");
    case "complete": return end(add(call, "agent", copy.qualified), "qualified");
    case "end": return end(add(call, "system", "Simulation manually stopped. No external action."), "ended_early");
  }
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  if (action.type === "reset") return initialDemoState;
  const active = state.calls.find((call) => call.id === state.activeId);
  if (action.type === "start") {
    if (state.calls.length >= MAX_SAMPLE_CALLS || (active && active.phase !== "ended")) return state;
    const call = start(action.request, state);
    return { ...state, calls: [...state.calls, call], activeId: call.id, nextId: state.nextId + 1 };
  }
  if (!active) return state;
  const call = advanceCall(active, action.action);
  if (call === active) return state;
  const suppressed = call.outcome === "opted_out" && !state.suppressed.includes(call.scenario)
    ? [...state.suppressed, call.scenario] : state.suppressed;
  return { ...state, calls: state.calls.map((item) => item.id === call.id ? call : item), suppressed };
}

export function callMetrics(calls: readonly DemoCall[]) {
  return {
    attempts: calls.length,
    inbound: calls.filter((call) => call.direction === "inbound").length,
    outbound: calls.filter((call) => call.direction === "outbound").length,
    completed: calls.filter((call) => call.phase === "ended").length,
    qualified: calls.filter((call) => call.qualified).length,
    appointments: calls.filter((call) => call.outcome === "appointment_requested").length,
    handoffs: calls.filter((call) => call.outcome === "handoff").length,
    blocked: calls.filter((call) => call.outcome === "blocked").length,
    optedOut: calls.filter((call) => call.outcome === "opted_out").length,
  };
}
