"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const PROBLEMS = [
  {
    label: "Customer enquiries",
    title: "Too many messages, too little context.",
    cause: "Enquiries arrive through calls, forms and social channels without a single qualification step.",
    solution: "A structured AI-assisted intake flow",
    steps: ["Capture", "Qualify", "Route", "Follow up"],
  },
  {
    label: "Slow responses",
    title: "Customers wait while teams search.",
    cause: "Information is fragmented and response work depends on manual handover.",
    solution: "Human-approved service automation",
    steps: ["Receive", "Understand", "Draft", "Respond"],
  },
  {
    label: "Appointments",
    title: "Availability is managed by conversation.",
    cause: "Requests, staff schedules and confirmations live in separate places.",
    solution: "An appointment and reminder system",
    steps: ["Request", "Check", "Confirm", "Remind"],
  },
  {
    label: "Missed follow-ups",
    title: "Good leads lose momentum.",
    cause: "There is no reliable owner, next action or follow-up cadence.",
    solution: "A CRM-led lead lifecycle",
    steps: ["Capture", "Assign", "Nurture", "Convert"],
  },
  {
    label: "Disconnected operations",
    title: "Orders and inventory tell different stories.",
    cause: "Teams move between tools that do not share a current operational view.",
    solution: "A connected operations workflow",
    steps: ["Record", "Sync", "Update", "Report"],
  },
];

export function HomeProblemExperience() {
  const [selected, setSelected] = useState(0);
  const problem = PROBLEMS[selected];

  return (
    <div className="home-problem-grid">
      <div className="home-problem-index" role="tablist" aria-label="Operational problems">
        {PROBLEMS.map((item, index) => (
          <button
            type="button"
            role="tab"
            aria-selected={selected === index}
            key={item.label}
            onClick={() => setSelected(index)}
            className={selected === index ? "is-active" : ""}
          >
            <span>{String(index + 1).padStart(2, "0")}</span>
            {item.label}
          </button>
        ))}
      </div>
      <div className="home-problem-stage">
        <div className="home-problem-copy">
          <p className="home-kicker">Problem / {String(selected + 1).padStart(2, "0")}</p>
          <h3>{problem.title}</h3>
          <p>{problem.cause}</p>
          <Link href="/solutions">
            Explore the solution
            <ArrowUpRight />
          </Link>
        </div>
        <div className="home-problem-system">
          <p className="home-kicker">Zippyaero system</p>
          <h4>{problem.solution}</h4>
          <div className="home-flow-line" aria-label={problem.steps.join(", ")}>
            {problem.steps.map((step, index) => (
              <div key={step}>
                <span>{index + 1}</span>
                <p>{step}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
