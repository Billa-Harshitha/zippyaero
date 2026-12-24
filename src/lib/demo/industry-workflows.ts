// All records in this module are fictional. The public demo has no API or database access.
export const INDUSTRIES = ["real-estate", "healthcare", "construction", "ecommerce"] as const;
export type IndustryId = (typeof INDUSTRIES)[number];
export type Stage = 0 | 1 | 2 | 3 | 4;
export type Language = "en" | "te";

export interface DemoRecord {
  id: string;
  title: string;
  detail: string;
  stage: Stage;
  owner: string | null;
  appointment: string | null;
  timeline: string[];
}

export interface IndustryDemo {
  name: string;
  title: string;
  description: string;
  recordLabel: string;
  stages: [string, string, string, string, string];
  actions: [string, string, string, string];
  events: [string, string, string, string];
  owners: readonly string[];
  scheduleOptions: readonly string[];
  samples: readonly [string, string][];
  assistant: Record<Language, { greeting: string; prompts: readonly [string, string][] }>;
}

export const WORKFLOWS: Record<IndustryId, IndustryDemo> = {
  "real-estate": {
    name: "Real estate",
    title: "From enquiry to site visit.",
    description: "Turn a property enquiry into a qualified lead, route it to the right agent and confirm a visit in one shared workflow.",
    recordLabel: "Lead",
    stages: ["New enquiry", "Qualified", "Agent assigned", "Visit booked", "Visit completed"],
    actions: ["Qualify lead", "Assign agent", "Book site visit", "Complete visit"],
    events: ["Lead qualified against requirements", "Assigned to sample agent", "Site visit booked (simulation)", "Site visit marked complete"],
    owners: ["Demo agent A", "Demo agent B", "Demo agent C"],
    scheduleOptions: ["Tomorrow · 10:00 AM", "Tomorrow · 2:30 PM", "Next working day · 11:00 AM"],
    samples: [
      ["Enquiry 001", "Kondapur · 2 BHK · ₹80L–₹1Cr"],
      ["Enquiry 002", "Gachibowli · 3 BHK · ₹1.2Cr"],
      ["Enquiry 003", "Kokapet · 2 BHK · ₹95L"],
      ["Enquiry 004", "Tellapur · Villa · ₹2Cr"],
      ["Enquiry 005", "Miyapur · 2 BHK · ₹75L"],
    ],
    assistant: {
      en: { greeting: "Hello! This is a simulated property assistant. How can I help?", prompts: [
        ["I want a 2 BHK.", "I can demonstrate how to capture area, budget and bedroom preferences, then qualify your enquiry."],
        ["Can I visit a property?", "In this demo, an agent can be assigned and a sample visit slot selected. No actual booking happens."],
        ["Speak to a person.", "A live system can hand the query to your agent. Here, you can try the assignment step."],
      ]},
      te: { greeting: "నమస్కారం! ఇది నమూనా ప్రాపర్టీ సహాయకుడు. మీకు ఎలా సహాయం చేయగలను?", prompts: [
        ["నాకు 2 BHK కావాలి.", "ఈ డెమోలో ప్రాంతం, బడ్జెట్ మరియు గదుల వివరాలు నమోదు చేసి, విచారణను అర్హత పొందేలా చేయవచ్చు."],
        ["ప్రాపర్టీని చూడవచ్చా?", "ఈ నమూనాలో ఏజెంట్‌ను కేటాయించి, సందర్శన సమయాన్ని ఎంచుకోవచ్చు. నిజమైన బుకింగ్ జరగదు."],
        ["ఏజెంట్‌తో మాట్లాడాలి.", "నిజమైన వ్యవస్థలో ఏజెంట్‌కు సమాచారం పంపవచ్చు. ఇక్కడ కేటాయింపు దశను ప్రయత్నించండి."],
      ]},
    },
  },
  healthcare: {
    name: "Healthcare",
    title: "A clearer appointment journey.",
    description: "Explore a fictional administrative appointment workflow, with intake, coordinator assignment, scheduling and follow-up. No medical advice or patient records.",
    recordLabel: "Request",
    stages: ["Request received", "Intake checked", "Coordinator assigned", "Slot reserved", "Request closed"],
    actions: ["Check intake", "Assign coordinator", "Reserve sample slot", "Close request"],
    events: ["Administrative intake checked", "Assigned to demo coordinator", "Sample appointment slot reserved", "Administrative request closed"],
    owners: ["Demo coordinator A", "Demo coordinator B", "Demo coordinator C"],
    scheduleOptions: ["Tomorrow · 9:30 AM", "Tomorrow · 4:00 PM", "Next working day · 12:00 PM"],
    samples: [["Request 001", "General enquiry · Morning"], ["Request 002", "Routine appointment · Afternoon"], ["Request 003", "Schedule change · Morning"], ["Request 004", "Administrative follow-up"], ["Request 005", "New appointment enquiry"]],
    assistant: {
      en: { greeting: "Hello! I can demonstrate appointment administration using fictional data.", prompts: [
        ["Request an appointment.", "The demo can check administrative intake and reserve a fictional availability slot."],
        ["Change appointment time.", "A real coordinator could help reschedule. Here you can choose a sample time."],
        ["Talk to the front desk.", "This is a demonstration only. Try assigning a request to a demo coordinator."],
      ]},
      te: { greeting: "నమస్కారం! ఇది నమూనా అపాయింట్‌మెంట్ సహాయకుడు.", prompts: [
        ["అపాయింట్‌మెంట్ కావాలి.", "ఈ డెమోలో నమూనా సమయాన్ని ఎంచుకోవచ్చు."],
        ["సమయం మార్చాలి.", "నమూనా అపాయింట్‌మెంట్ సమయాన్ని మార్చవచ్చు. నిజమైన బుకింగ్ జరగదు."],
        ["సిబ్బందితో మాట్లాడాలి.", "ఈ డెమోలో అభ్యర్థనను నమూనా సిబ్బందికి కేటాయించవచ్చు."],
      ]},
    },
  },
  construction: {
    name: "Construction",
    title: "From project brief to quotation.",
    description: "Keep a fictional project enquiry, scope review, estimator assignment and proposal review in one place.",
    recordLabel: "Project",
    stages: ["Brief received", "Scope reviewed", "Estimator assigned", "Review scheduled", "Proposal ready"],
    actions: ["Review scope", "Assign estimator", "Schedule review", "Mark proposal ready"],
    events: ["Scope reviewed for sample project", "Demo estimator assigned", "Sample proposal review scheduled", "Sample proposal marked ready"],
    owners: ["Demo estimator A", "Demo estimator B", "Demo estimator C"],
    scheduleOptions: ["Tomorrow · 11:00 AM", "Tomorrow · 3:00 PM", "Next working day · 10:00 AM"],
    samples: [["Project 001", "Residential · Scope review"], ["Project 002", "Interior fit-out · Estimate"], ["Project 003", "Commercial · Renovation"], ["Project 004", "Residential · New build"], ["Project 005", "Office · Refurbishment"]],
    assistant: {
      en: { greeting: "Hello! This is a construction enquiry simulation.", prompts: [
        ["I need a project estimate.", "Start by reviewing the sample project scope, then assign an estimator."],
        ["Can I schedule a review?", "After assigning an estimator, select one of the fictional review slots."],
        ["Is this a real quotation?", "No. This demo illustrates workflow, not a priced or binding construction quote."],
      ]},
      te: { greeting: "నమస్కారం! ఇది నిర్మాణ ప్రాజెక్ట్ విచారణ డెమో.", prompts: [
        ["అంచనా కావాలి.", "నమూనా ప్రాజెక్ట్ వివరాలు పరిశీలించి, అంచనా బృందానికి కేటాయించవచ్చు."],
        ["సమీక్ష సమయం కావాలి.", "ఈ డెమోలో నమూనా సమీక్ష సమయాన్ని ఎంచుకోండి."],
        ["ఇది నిజమైన కొటేషన్‌నా?", "కాదు. ఇది కేవలం పని విధానాన్ని చూపే నమూనా."],
      ]},
    },
  },
  ecommerce: {
    name: "E-commerce",
    title: "From order request to resolution.",
    description: "Explore a fictional order-support journey, from request validation and team assignment to the resolution of a support case.",
    recordLabel: "Case",
    stages: ["Request received", "Order checked", "Specialist assigned", "Follow-up scheduled", "Case resolved"],
    actions: ["Check request", "Assign specialist", "Schedule follow-up", "Resolve case"],
    events: ["Sample order request validated", "Demo specialist assigned", "Fictional follow-up scheduled", "Support case marked resolved"],
    owners: ["Demo specialist A", "Demo specialist B", "Demo specialist C"],
    scheduleOptions: ["Tomorrow · 12:00 PM", "Tomorrow · 5:00 PM", "Next working day · 10:00 AM"],
    samples: [["Case 001", "Catalog enquiry · Product A"], ["Case 002", "Delivery status · Sample order"], ["Case 003", "Exchange request · Product B"], ["Case 004", "Product availability"], ["Case 005", "Order support · Product C"]],
    assistant: {
      en: { greeting: "Hello! This is a fictional e-commerce support assistant.", prompts: [
        ["Where is my order?", "This demo uses sample order requests, without fetching real shipping or payment details."],
        ["I need an exchange.", "You can validate a sample request and assign a specialist to demonstrate the process."],
        ["Contact support.", "Try scheduling a fictional follow-up and resolving the case. No message is sent."],
      ]},
      te: { greeting: "నమస్కారం! ఇది నమూనా ఆన్‌లైన్ షాపింగ్ సహాయకుడు.", prompts: [
        ["నా ఆర్డర్ ఎక్కడ ఉంది?", "ఈ డెమోలో నిజమైన ఆర్డర్ లేదా చెల్లింపు వివరాలు సేకరించబడవు."],
        ["మార్పిడి కావాలి.", "నమూనా అభ్యర్థనను పరిశీలించి, సహాయకుడికి కేటాయించవచ్చు."],
        ["సహాయం కావాలి.", "నమూనా ఫాలోఅప్‌ను షెడ్యూల్ చేయవచ్చు. నిజమైన సందేశం పంపబడదు."],
      ]},
    },
  },
};

export function createSampleRecords(industry: IndustryId): DemoRecord[] {
  const workflow = WORKFLOWS[industry];
  return workflow.samples.map(([title, detail], index) => ({
    id: `${industry}-${index + 1}`,
    title,
    detail,
    stage: index as Stage,
    owner: index >= 2 ? workflow.owners[index % workflow.owners.length] : null,
    appointment: index >= 3 ? workflow.scheduleOptions[0] : null,
    timeline: [workflow.stages[0], ...workflow.events.slice(0, index)],
  }));
}

export function advanceRecord(industry: IndustryId, record: DemoRecord, choice?: string): DemoRecord {
  const workflow = WORKFLOWS[industry];
  if (record.stage === 4) return record;
  if (record.stage === 1 && (!choice || !workflow.owners.includes(choice))) return record;
  if (record.stage === 2 && (!choice || !workflow.scheduleOptions.includes(choice))) return record;
  return {
    ...record,
    stage: (record.stage + 1) as Stage,
    owner: record.stage === 1 ? choice! : record.owner,
    appointment: record.stage === 2 ? choice! : record.appointment,
    timeline: [...record.timeline, workflow.events[record.stage]],
  };
}

export function getDemoMetrics(records: DemoRecord[]) {
  const stageCounts = [0, 0, 0, 0, 0];
  for (const record of records) stageCounts[record.stage]++;
  return {
    total: records.length,
    reviewed: records.filter((record) => record.stage >= 1).length,
    scheduled: stageCounts[3],
    resolved: stageCounts[4],
    stageCounts,
  };
}

/** Public demo filters always correspond to the exact records behind each counter. */
export type DemoFilter = "all" | "reviewed" | "scheduled" | "completed" | "0" | "1" | "2" | "3" | "4";
export function matchDemoFilter(record: DemoRecord, filter: DemoFilter): boolean {
  if (filter === "all") return true;
  if (filter === "reviewed") return record.stage >= 1;
  if (filter === "scheduled") return record.stage === 3;
  if (filter === "completed") return record.stage === 4;
  return String(record.stage) === filter;
}

export function filterDemoRecords(records: DemoRecord[], filter: DemoFilter, query: string): DemoRecord[] {
  const search = query.toLowerCase().trim();
  return records.filter((record) => matchDemoFilter(record, filter) && [
    record.title, record.detail, record.owner, record.appointment,
  ].filter(Boolean).join(" ").toLowerCase().includes(search));
}

export function isDemoIndustry(value: unknown): value is IndustryId {
  return typeof value === "string" && (INDUSTRIES as readonly string[]).includes(value);
}

export function getDemoFilterLabel(industry: IndustryId, filter: DemoFilter): string {
  if (filter === "all") return "All records";
  if (filter === "reviewed") return "Reviewed or beyond";
  if (filter === "scheduled") return "Scheduled, not completed";
  if (filter === "completed") return "Completed";
  return WORKFLOWS[industry].stages[Number(filter)];
}

/** Intake uses a fixed, fictional scenario pool, not browser inputs or user information. */
export const DEMO_RECORD_LIMIT = 12;
const NEW_SAMPLE_DETAILS: Record<IndustryId, readonly string[]> = {
  "real-estate": ["Narsingi · 3 BHK · ₹1.4Cr", "Kukatpally · 2 BHK · ₹85L", "Financial District · 3 BHK · ₹1.8Cr"],
  healthcare: ["General appointment enquiry · Afternoon", "Administrative scheduling change", "Routine booking request · Morning"],
  construction: ["Apartment renovation · Scope pending", "Retail fit-out · Estimate required", "Office extension · Brief received"],
  ecommerce: ["Exchange enquiry · Sample item", "Delivery update · Sample order", "Product availability · Demo range"],
};

export function addSampleRecord(industry: IndustryId, records: DemoRecord[]): DemoRecord[] {
  if (records.length >= DEMO_RECORD_LIMIT) return records;
  const workflow = WORKFLOWS[industry];
  const nextNumber = Math.max(0, ...records.map((record) => Number(record.id.split("-").at(-1)) || 0)) + 1;
  const titlePrefix = workflow.samples[0][0].replace(/\s\d+$/, "");
  const details = NEW_SAMPLE_DETAILS[industry];
  return [...records, {
    id: `${industry}-${nextNumber}`,
    title: `${titlePrefix} ${String(nextNumber).padStart(3, "0")}`,
    detail: details[Math.max(0, nextNumber - workflow.samples.length - 1) % details.length],
    stage: 0,
    owner: null,
    appointment: null,
    timeline: [workflow.stages[0]],
  }];
}

/** Only the same fictional team member's active scheduled slot conflicts. */
export function isDemoSlotAvailable(records: DemoRecord[], recordId: string, owner: string, appointment: string): boolean {
  return !records.some((record) => record.id !== recordId && record.stage === 3 && record.owner === owner && record.appointment === appointment);
}

export function getAvailableDemoSlots(industry: IndustryId, records: DemoRecord[], recordId: string, owner: string): readonly string[] {
  return WORKFLOWS[industry].scheduleOptions.filter((slot) => isDemoSlotAvailable(records, recordId, owner, slot));
}

export function advanceDemoWorkspace(industry: IndustryId, records: DemoRecord[], recordId: string, choice?: string): DemoRecord[] {
  const record = records.find((item) => item.id === recordId);
  if (!record) return records;
  if (record.stage === 2 && (!record.owner || !choice || !isDemoSlotAvailable(records, record.id, record.owner, choice))) return records;
  const next = advanceRecord(industry, record, choice);
  return next === record ? records : records.map((item) => item.id === recordId ? next : item);
}

/** A handoff or scheduling adjustment preserves workflow status and its history. */
export function adjustDemoAssignment(industry: IndustryId, records: DemoRecord[], recordId: string, owner: string, appointment: string | null): DemoRecord[] {
  const workflow = WORKFLOWS[industry];
  const record = records.find((item) => item.id === recordId);
  if (!record || (record.stage !== 2 && record.stage !== 3) || !workflow.owners.includes(owner)) return records;
  if (record.stage === 3 && (!appointment || !workflow.scheduleOptions.includes(appointment) || !isDemoSlotAvailable(records, record.id, owner, appointment))) return records;
  const nextAppointment = record.stage === 3 ? appointment : null;
  if (record.owner === owner && record.appointment === nextAppointment) return records;
  const updates = [
    ...(record.owner !== owner ? [`Sample assignment changed to ${owner}`] : []),
    ...(record.appointment !== nextAppointment && nextAppointment ? [`Sample slot changed to ${nextAppointment}`] : []),
  ];
  return records.map((item) => item.id === recordId ? { ...item, owner, appointment: nextAppointment, timeline: [...item.timeline, ...updates] } : item);
}
