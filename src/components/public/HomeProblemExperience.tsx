"use client";

import React, { useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const PROBLEMS = [
  {
    label: "Customer enquiries",
    title: "Too many messages, too little context.",
    cause: "Enquiries arrive through calls, forms and social channels without a single qualification step.",
    solution: "A structured AI-assisted intake flow",
    outcome: "One enquiry, one clear owner, one next action.",
    demoHref: "/demos?industry=real-estate#try-demo",
    demoLabel: "Try a lead intake",
    steps: [
      ["Capture", "Convert the enquiry into one structured record."],
      ["Qualify", "Check the customer’s need, budget and next step."],
      ["Route", "Assign a team member who owns the next decision."],
      ["Follow up", "Keep status and action history visible to the team."],
    ],
  },
  {
    label: "Slow responses",
    title: "Customers wait while teams search.",
    cause: "Information is fragmented and response work depends on manual handover.",
    solution: "Human-approved service automation",
    outcome: "A consistent, accountable response process with people in control.",
    demoHref: "/demos?industry=ecommerce#try-demo",
    demoLabel: "Try a support workflow",
    steps: [
      ["Receive", "Capture an incoming request and its context."],
      ["Understand", "Identify the request category before choosing a response."],
      ["Draft", "Prepare a response for review rather than silently sending it."],
      ["Respond", "Route the approved next step to the appropriate team."],
    ],
  },
  {
    label: "Appointments",
    title: "Availability is managed by conversation.",
    cause: "Requests, staff schedules and confirmations live in separate places.",
    solution: "An appointment and reminder system",
    outcome: "Staff can see who is responsible and which slots can be used.",
    demoHref: "/demos?industry=healthcare#try-demo",
    demoLabel: "Try sample scheduling",
    steps: [
      ["Request", "Record the request without duplicating administrative work."],
      ["Check", "Confirm the team member and available time."],
      ["Confirm", "Record the selected slot and show scheduling conflicts."],
      ["Remind", "Keep upcoming appointments visible for follow-up."],
    ],
  },
  {
    label: "Missed follow-ups",
    title: "Good leads lose momentum.",
    cause: "There is no reliable owner, next action or follow-up cadence.",
    solution: "A CRM-led lead lifecycle",
    outcome: "Every active enquiry has a visible status; progress can be reviewed.",
    demoHref: "/demos?industry=real-estate#try-demo",
    demoLabel: "Try the lead lifecycle",
    steps: [
      ["Capture", "Create one traceable record for the lead."],
      ["Assign", "Give the next action to a named team role."],
      ["Nurture", "Schedule a follow-up or visit and keep history."],
      ["Review", "Use the pipeline to see the records behind each count."],
    ],
  },
  {
    label: "Disconnected operations",
    title: "Orders and inventory tell different stories.",
    cause: "Teams move between tools that do not share a current operational view.",
    solution: "A connected operations workflow",
    outcome: "When a record changes, the shared view and its numbers agree.",
    demoHref: "/demos?industry=ecommerce#try-demo",
    demoLabel: "Try an operations dashboard",
    steps: [
      ["Record", "Give each customer request one traceable home."],
      ["Sync", "Coordinate the relevant details with the responsible team."],
      ["Update", "Move records through their workflow as decisions happen."],
      ["Report", "Review live sample counts and inspect contributing records."],
    ],
  },
];

export function HomeProblemExperience() {
  const [selected, setSelected] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const uid = useId();
  const tabId = (index: number) => `${uid}-tab-${index}`;
  const panelId = `${uid}-panel`;
  const problem = PROBLEMS[selected];

  function selectProblem(index: number) {
    setSelected(index);
    setActiveStep(0);
  }

  function handleTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let target: number;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") target = (index + 1) % PROBLEMS.length;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") target = (index - 1 + PROBLEMS.length) % PROBLEMS.length;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = PROBLEMS.length - 1;
    else return;
    event.preventDefault();
    selectProblem(target);
    tabRefs.current[target]?.focus();
  }

  return (
    <div className="home-problem-grid">
      <div className="home-problem-index" role="tablist" aria-label="Operational problems" aria-orientation="vertical">
        {PROBLEMS.map((item, index) => (
          <button
            type="button"
            role="tab"
            id={tabId(index)}
            aria-controls={panelId}
            aria-selected={selected === index}
            tabIndex={selected === index ? 0 : -1}
            ref={(element) => { tabRefs.current[index] = element; }}
            key={item.label}
            onClick={() => selectProblem(index)}
            onKeyDown={(event) => handleTabKey(event, index)}
            className={selected === index ? "is-active" : ""}
          >
            <span>{String(index + 1).padStart(2, "0")}</span>
            {item.label}
          </button>
        ))}
      </div>
      <div className="home-problem-stage" role="tabpanel" id={panelId} tabIndex={0} aria-labelledby={tabId(selected)}>
        <div className="home-problem-copy">
          <p className="home-kicker">Problem / {String(selected + 1).padStart(2, "0")}</p>
          <h3>{problem.title}</h3>
          <p>{problem.cause}</p>
          <div className="home-decision-result"><span>What success looks like</span><strong>{problem.outcome}</strong></div>
          <Link href={problem.demoHref}>
            {problem.demoLabel}
            <ArrowUpRight aria-hidden="true" />
          </Link>
          <Link href="/solutions" className="home-problem-secondary">Explore the blueprint <ArrowUpRight aria-hidden="true" /></Link>
        </div>
        <div className="home-problem-system">
          <p className="home-kicker">Zippyaero system / Select a step</p>
          <h4>{problem.solution}</h4>
          <div className="home-flow-line" role="group" aria-label="Workflow steps">
            {problem.steps.map(([step], index) => (
              <button type="button" key={step} aria-pressed={activeStep === index} onClick={() => setActiveStep(index)}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <p>{step}</p>
              </button>
            ))}
          </div>
          <div className="home-step-detail" aria-live="polite">
            <span>Step {String(activeStep + 1).padStart(2, "0")} / {problem.steps[activeStep][0]}</span>
            <p>{problem.steps[activeStep][1]}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
