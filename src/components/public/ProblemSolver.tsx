"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const PROBLEMS = [
  {
    title: "Too many customer enquiries",
    root: "Unstructured enquiries arrive across calls, forms and messages.",
    solution: "AI-assisted enquiry qualification",
    workflow: ["Capture", "Classify", "Route", "Respond"],
    features: ["Structured intake", "Lead scoring", "Team routing", "Follow-up reminders"],
  },
  {
    title: "Slow customer responses",
    root: "Replies depend on manual searching and staff availability.",
    solution: "Human-approved support automation",
    workflow: ["Request", "Draft", "Approve", "Send"],
    features: ["Knowledge prompts", "Conversation history", "Approval gates", "Notifications"],
  },
  {
    title: "Manual appointment scheduling",
    root: "Availability, requests and confirmations are managed separately.",
    solution: "Appointment workflow",
    workflow: ["Request", "Availability", "Confirm", "Remind"],
    features: ["Service catalogue", "Staff schedules", "Enquiry CRM", "Calendar-ready events"],
  },
  {
    title: "Missed leads and follow-ups",
    root: "Opportunities lack ownership, timing and reliable reminders.",
    solution: "CRM lead automation",
    workflow: ["Capture", "Assign", "Follow up", "Convert"],
    features: ["Lead pipeline", "Assignment", "Notes", "Scheduled follow-up"],
  },
  {
    title: "Disconnected orders and inventory",
    root: "Stock, enquiries and fulfilment live in separate tools.",
    solution: "Operations integration",
    workflow: ["Enquire", "Check", "Update", "Fulfil"],
    features: ["Product records", "Inventory status", "Order tracking", "API integration"],
  },
  {
    title: "Repetitive employee tasks",
    root: "Routine steps are repeated manually across teams.",
    solution: "Workflow automation",
    workflow: ["Trigger", "Condition", "Action", "Review"],
    features: ["n8n-ready events", "Idempotency", "Retry handling", "Execution history"],
  },
];

export function ProblemSolver() {
  const [selected, setSelected] = useState(0);
  const problem = PROBLEMS[selected];

  return (
    <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
      <div className="border-t border-[#171713]">
        {PROBLEMS.map((item, index) => (
          <button
            type="button"
            key={item.title}
            onClick={() => setSelected(index)}
            className={`w-full border-b border-[#171713]/15 py-4 text-left text-sm transition-colors ${
              selected === index ? "font-semibold text-[#8F7042]" : "text-[#69675f] hover:text-[#171713]"
            }`}
          >
            <span className="mr-3 font-mono-tech text-[9px]">0{index + 1}</span>
            {item.title}
          </button>
        ))}
      </div>

      <div className="grid gap-8 border-t border-[#171713] pt-5 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <p className="font-mono-tech text-[9px] uppercase tracking-[0.2em] text-[#8F7042]">Diagnose</p>
          <h3 className="mt-4 max-w-md font-heading text-4xl leading-[0.92] tracking-[-0.055em]">{problem.title}</h3>
          <p className="mt-5 max-w-md text-sm leading-6 text-[#69675f]">{problem.root}</p>
          <p className="mt-8 font-mono-tech text-[9px] uppercase tracking-[0.2em]">Recommended system</p>
          <p className="mt-2 font-heading text-2xl tracking-[-0.04em]">{problem.solution}</p>
        </div>
        <div>
          <div className="grid grid-cols-4 border-y border-[#171713]/20 py-5">
            {problem.workflow.map((step, index) => (
              <div key={step} className="border-r border-[#171713]/15 px-2 text-center last:border-r-0">
                <span className="mx-auto flex h-8 w-8 items-center justify-center rounded-full border border-[#171713] text-[10px]">{index + 1}</span>
                <p className="mt-3 font-mono-tech text-[8px] uppercase tracking-[0.12em]">{step}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {problem.features.map((feature) => (
              <div key={feature} className="border-l border-[#171713]/20 pl-3 text-sm text-[#69675f]">{feature}</div>
            ))}
          </div>
          <Link
            href={`/contact?service=${encodeURIComponent(problem.solution)}`}
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#171713] px-5 py-3 text-sm font-semibold text-[#f3efe6]"
          >
            Discuss this solution
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
