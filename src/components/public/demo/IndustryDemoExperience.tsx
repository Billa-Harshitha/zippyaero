"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowUpRight, ArrowRight, Building2, CalendarDays, Check, CircleHelp, ClipboardCheck, HardHat, HeartPulse, MessagesSquare, Plus, RotateCcw, Search, ShoppingBag, Undo2, UserRoundCheck, X } from "lucide-react";
import {
  addSampleRecord, adjustDemoAssignment, advanceDemoWorkspace, createSampleRecords, DEMO_RECORD_LIMIT, filterDemoRecords, getAvailableDemoSlots, getDemoFilterLabel, getDemoMetrics, INDUSTRIES, WORKFLOWS,
  type DemoFilter, type DemoRecord, type IndustryId, type Language,
} from "@/lib/demo/industry-workflows";
import styles from "./industry-demo.module.css";

const industryIcons = { "real-estate": Building2, healthcare: HeartPulse, construction: HardHat, ecommerce: ShoppingBag };
const stageFilters: DemoFilter[] = ["0", "1", "2", "3", "4"];

type WorkspaceView = { selectedId: string; search: string; filter: DemoFilter };
type WorkspaceSnapshot = { records: DemoRecord[]; selectedId: string };
function createViews(): Record<IndustryId, WorkspaceView> {
  return Object.fromEntries(INDUSTRIES.map((id) => [id, { selectedId: `${id}-1`, search: "", filter: "all" }])) as Record<IndustryId, WorkspaceView>;
}

export function IndustryDemoExperience({ initialIndustry = "real-estate" }: { initialIndustry?: IndustryId }) {
  const [industry, setIndustry] = useState<IndustryId>(initialIndustry);
  const [recordsByIndustry, setRecordsByIndustry] = useState(() => Object.fromEntries(INDUSTRIES.map((id) => [id, createSampleRecords(id)])) as Record<IndustryId, DemoRecord[]>);
  const [viewByIndustry, setViewByIndustry] = useState(createViews);
  const [historyByIndustry, setHistoryByIndustry] = useState<Partial<Record<IndustryId, WorkspaceSnapshot[]>>>({});
  const [choice, setChoice] = useState("");
  const [adjustment, setAdjustment] = useState<{ owner: string; appointment: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  const [prompt, setPrompt] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const recordsHeading = useRef<HTMLHeadingElement>(null);
  const resetButton = useRef<HTMLButtonElement>(null);
  const resetCancel = useRef<HTMLButtonElement>(null);

  const workflow = WORKFLOWS[industry];
  const records = recordsByIndustry[industry];
  const view = viewByIndustry[industry];
  const matches = filterDemoRecords(records, view.filter, view.search);
  const record = matches.find((item) => item.id === view.selectedId) ?? matches[0];
  const metrics = getDemoMetrics(records);
  const history = historyByIndustry[industry] ?? [];
  const requiresChoice = record?.stage === 1 || record?.stage === 2;
  const choices = record?.stage === 1 ? workflow.owners : record?.stage === 2 && record.owner ? getAvailableDemoSlots(industry, records, record.id, record.owner) : [];
  const assistant = workflow.assistant[language];
  const changed = JSON.stringify(records) !== JSON.stringify(createSampleRecords(industry));

  function updateView(next: Partial<WorkspaceView>) {
    setViewByIndustry((current) => ({ ...current, [industry]: { ...current[industry], ...next } }));
  }

  function clearDraft() {
    setChoice("");
    setAdjustment(null);
  }

  function switchIndustry(id: IndustryId) {
    if (id === industry) return;
    setIndustry(id);
    clearDraft();
    setConfirmReset(false);
    setPrompt(null);
    setAnnouncement(`${WORKFLOWS[id].name} sample dashboard selected. Previous sample changes are retained.`);
  }

  function focusRecord() {
    requestAnimationFrame(() => detailHeading.current?.focus());
  }

  function selectFilter(filter: DemoFilter, preserveSearch = false) {
    updateView({ filter, ...(!preserveSearch && { search: "" }) });
    clearDraft();
    setAnnouncement(`${getDemoFilterLabel(industry, filter)} filter selected.`);
  }

  function commitRecords(next: DemoRecord[], nextSelectedId = record?.id ?? view.selectedId) {
    if (next === records) return;
    setHistoryByIndustry((current) => ({ ...current, [industry]: [...(current[industry] ?? []), { records, selectedId: record?.id ?? view.selectedId }].slice(-20) }));
    setRecordsByIndustry((current) => ({ ...current, [industry]: next }));
    updateView({ selectedId: nextSelectedId });
    clearDraft();
  }

  function undo() {
    const previous = history.at(-1);
    if (!previous) return;
    setRecordsByIndustry((current) => ({ ...current, [industry]: previous.records }));
    setHistoryByIndustry((current) => ({ ...current, [industry]: history.slice(0, -1) }));
    updateView({ selectedId: previous.selectedId, search: "", filter: "all" });
    clearDraft();
    setConfirmReset(false);
    setAnnouncement("Previous fictional workspace change undone. All records shown.");
    focusRecord();
  }

  function resetIndustry() {
    const reset = createSampleRecords(industry);
    commitRecords(reset, reset[0].id);
    updateView({ selectedId: reset[0].id, search: "", filter: "all" });
    setConfirmReset(false);
    setPrompt(null);
    setAnnouncement("Fictional dashboard reset. Undo is available.");
    focusRecord();
  }

  function addIntake() {
    const next = addSampleRecord(industry, records);
    if (next === records) return;
    const newRecord = next[next.length - 1];
    commitRecords(next, newRecord.id);
    updateView({ selectedId: newRecord.id, search: "", filter: "all" });
    setAnnouncement(`${newRecord.title} captured using fictional sample details. All records shown.`);
    focusRecord();
  }

  function advance() {
    if (!record) return;
    const next = advanceDemoWorkspace(industry, records, record.id, choice);
    if (next === records) return;
    const advanced = next.find((item) => item.id === record.id)!;
    commitRecords(next);
    const stillVisible = filterDemoRecords(next, view.filter, view.search).some((item) => item.id === record.id);
    setAnnouncement(`${record.title} is now ${workflow.stages[advanced.stage]}.${!stillVisible ? " It no longer matches this filter; the list has updated." : ""}`);
    focusRecord();
  }

  function beginAdjustment() {
    if (!record?.owner) return;
    setAdjustment({ owner: record.owner, appointment: record.appointment ?? "" });
  }

  function applyAdjustment() {
    if (!record || !adjustment) return;
    const next = adjustDemoAssignment(industry, records, record.id, adjustment.owner, record.stage === 3 ? adjustment.appointment : null);
    if (next === records) return;
    commitRecords(next);
    setAnnouncement(`${record.title} sample assignment or time updated. Workflow status unchanged.`);
    focusRecord();
  }

  const adjustedSlots = record && adjustment ? getAvailableDemoSlots(industry, records, record.id, adjustment.owner) : [];
  const adjustmentValid = Boolean(record && adjustment && (adjustment.owner !== record.owner || adjustment.appointment !== (record.appointment ?? "")) && (record.stage !== 3 || adjustedSlots.includes(adjustment.appointment)));
  const metricCards = [
    { title: `Total ${workflow.recordLabel.toLowerCase()}s`, value: metrics.total, icon: ClipboardCheck, filter: "all" as const, detail: "All sample records" },
    { title: "Reviewed", value: metrics.reviewed, icon: UserRoundCheck, filter: "reviewed" as const, detail: "Reviewed or beyond" },
    { title: "Scheduled", value: metrics.scheduled, icon: CalendarDays, filter: "scheduled" as const, detail: "Not yet completed" },
    { title: "Completed", value: metrics.resolved, icon: Check, filter: "completed" as const, detail: "Completed workflows" },
  ];

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div>
            <p className={styles.kicker}>ZA / SYSTEMS IN PRACTICE</p>
            <h1>Your business is unique.<br /><em>Your dashboard should be too.</em></h1>
            <p className={styles.heroCopy}>Explore a working sample dashboard designed around the decisions your team makes every day. No signup needed; no real customer data.</p>
            <a className={styles.heroLink} href="#try-demo">Try the workflow <ArrowRight size={18} aria-hidden="true" /></a>
          </div>
          <div className={styles.heroArt} aria-hidden="true">
            <span>ZA.</span>
            <div>01 / Capture<br />02 / Coordinate<br />03 / Complete</div>
          </div>
        </div>
      </section>

      <section className={styles.content} id="try-demo" aria-label="Interactive demonstration">
        <div className={styles.sectionHead}>
          <div>
            <p className={styles.kicker}>01 / CHOOSE A WORKSPACE</p>
            <h2>One system, four contexts.</h2>
          </div>
          <span className={styles.badge}><span className={styles.badgeDot} /> Interactive sample data</span>
        </div>
        <div className={styles.industryGrid} role="group" aria-label="Industry">
          {INDUSTRIES.map((id) => {
            const Icon = industryIcons[id];
            return <button type="button" key={id} aria-pressed={industry === id} className={styles.industryButton} onClick={() => switchIndustry(id)}>
              <Icon size={20} aria-hidden="true" /><span>{WORKFLOWS[id].name}</span><ArrowUpRight size={15} aria-hidden="true" />
            </button>;
          })}
        </div>
        <div className={styles.workspace}>
          <div className={styles.workspaceHead}>
            <div>
              <p className={styles.kicker}>{workflow.name} / Operations workspace</p>
              <h3>{workflow.title}</h3>
              <p>{workflow.description}</p>
              <p className={styles.workspaceHint}>Changes stay with each industry when you switch between them, until you refresh.</p>
            </div>
            <div className={styles.workspaceTools}>
              <button type="button" disabled={!history.length} className={styles.reset} onClick={undo}><Undo2 size={15} aria-hidden="true" /> Undo last change</button>
              <button type="button" ref={resetButton} disabled={!changed || confirmReset} className={styles.reset} onClick={() => { setConfirmReset(true); requestAnimationFrame(() => resetCancel.current?.focus()); }}><RotateCcw size={15} aria-hidden="true" /> Reset sample</button>
            </div>
          </div>
          {confirmReset && <div className={styles.resetConfirm} role="group" aria-label="Confirm workspace reset">
            <p>Restore this industry&rsquo;s initial sample records? Other industry workspaces remain unchanged. You can undo the reset.</p>
            <div><button ref={resetCancel} type="button" onClick={() => { setConfirmReset(false); requestAnimationFrame(() => resetButton.current?.focus()); }}>Keep changes</button><button type="button" onClick={resetIndustry}>Confirm reset</button></div>
          </div>}
          <p aria-live="polite" className={styles.sr}>{announcement}</p>
          <div className={styles.metricIntro}><span>Metrics are calculated from the sample records below.</span><span>Choose any number to inspect its records.</span></div>
          <div className={styles.metricGrid} role="group" aria-label="Filter records by metric">
            {metricCards.map(({ title, value, icon: Icon, filter, detail }) => <button type="button" key={title} className={styles.metric} aria-pressed={view.filter === filter} aria-label={`${title}: ${value}. Show contributing records`} onClick={() => selectFilter(view.filter === filter ? "all" : filter)}>
              <div><span>{title}</span><Icon size={17} aria-hidden="true" /></div>
              <strong>{value.toString().padStart(2, "0")}</strong>
              <small>{detail} <ArrowUpRight size={12} aria-hidden="true" /></small>
            </button>)}
          </div>
          <div className={styles.pipeline}>
            <div className={styles.pipelineHead}><h4>Pipeline overview</h4><p>{metrics.total - metrics.resolved} active · {metrics.total ? Math.round(metrics.resolved / metrics.total * 100) : 0}% completed</p></div>
            <div className={styles.pipelineGrid}>
              {workflow.stages.map((label, index) => <button key={label} type="button" className={styles.stageFilter} aria-pressed={view.filter === stageFilters[index]} onClick={() => selectFilter(view.filter === stageFilters[index] ? "all" : stageFilters[index])}>
                <span className={styles.pipelineNum}>0{index + 1}</span>
                <strong>{metrics.stageCounts[index]}</strong>
                <span className={styles.stageLabel}>{label}</span>
                <span className={styles.progressTrack} aria-hidden="true"><span style={{ width: `${metrics.total ? metrics.stageCounts[index] / metrics.total * 100 : 0}%` }} /></span>
              </button>)}
            </div>
          </div>
          <div className={styles.workGrid}>
            <div className={styles.recordPanel}>
              <div className={styles.panelHeading}><h4 ref={recordsHeading} tabIndex={-1}>{workflow.recordLabel}s</h4><span>{matches.length} of {records.length} shown</span></div>
              <div className={styles.intake}>
                <div><strong>Practice a new intake</strong><small>Add a pre-filled fictional {workflow.recordLabel.toLowerCase()} without sharing details.</small></div>
                <button type="button" disabled={records.length >= DEMO_RECORD_LIMIT} onClick={addIntake}><Plus size={16} aria-hidden="true" /> Add sample</button>
              </div>
              {records.length >= DEMO_RECORD_LIMIT && <p className={styles.lightNote}>Sample workspace limit reached. Undo or reset to add more.</p>}
              <div className={styles.filters}>
                <label className={styles.search}><Search size={17} aria-hidden="true" /><input placeholder="Search sample records…" aria-label="Search sample records" value={view.search} onChange={(event) => { updateView({ search: event.target.value }); clearDraft(); }} /></label>
                <select aria-label="Filter by status" value={view.filter} onChange={(event) => selectFilter(event.target.value as DemoFilter, true)}>
                  <option value="all">All records</option>
                  <option value="reviewed">Reviewed or beyond</option>
                  <option value="scheduled">Scheduled, not completed</option>
                  <option value="completed">Completed</option>
                  {workflow.stages.map((label, index) => <option value={String(index)} key={label}>{label}</option>)}
                </select>
              </div>
              {(view.filter !== "all" || view.search) && <div className={styles.filterLine}><span>{getDemoFilterLabel(industry, view.filter)}{view.search && " · Search active"}</span><button type="button" onClick={() => selectFilter("all")}><X size={13} aria-hidden="true" /> Clear filters</button></div>}
              <div className={styles.recordList}>
                {matches.length === 0 && <p className={styles.empty}>No matching fictional records. Adjust your search or stage filter.</p>}
                {matches.map((item) => <button type="button" className={styles.record} key={item.id} aria-pressed={item.id === record?.id} onClick={() => { updateView({ selectedId: item.id }); clearDraft(); if (window.matchMedia("(max-width: 1000px)").matches) focusRecord(); }}>
                  <span className={styles.recordAvatar}>{item.title.slice(0, 1)}{item.id.split("-").at(-1)}</span>
                  <span className={styles.recordText}><strong>{item.title}</strong><small>{item.detail}</small></span>
                  <span className={styles.statusChip} data-stage={item.stage}>{workflow.stages[item.stage]}</span>
                </button>)}
              </div>
            </div>
            <div className={styles.detailPanel}>
              <button className={styles.backToRecords} type="button" onClick={() => recordsHeading.current?.focus()}>← Back to sample records</button>
              <div className={styles.panelHeading}><h4 ref={detailHeading} tabIndex={-1}>{record?.title ?? "No record selected"}</h4><span>Sample only</span></div>
              {!record ? <div className={styles.emptyDetail}><Search size={25} aria-hidden="true" /><p>There are no records contributing to the current selection. Clear the filters or add a fictional case to explore the workflow.</p><button type="button" onClick={() => selectFilter("all")}>Show all records <ArrowRight size={16} aria-hidden="true" /></button></div> : <>
                <p className={styles.recordDetail}>{record.detail}</p>
                <div className={styles.detailFacts}>
                  <div><span>Assigned team member</span><strong>{record.owner ?? "Unassigned"}</strong></div>
                  <div><span>Sample slot</span><strong>{record.appointment ?? "Not scheduled"}</strong></div>
                </div>
                <ol className={styles.steps} aria-label="Workflow progress">
                  {workflow.stages.map((label, index) => <li key={label} data-state={index < record.stage ? "complete" : index === record.stage ? "current" : "future"} aria-current={index === record.stage ? "step" : undefined}>
                    <span className={styles.stepIcon}>{index < record.stage ? <Check size={12} aria-hidden="true" /> : index + 1}</span><span>{label}</span>
                  </li>)}
                </ol>
                {record.stage < 4 ? <div className={styles.action}>
                  {requiresChoice && <label>{record.stage === 1 ? "Select a demo team member" : "Select a fictional time"}
                    <select value={choice} onChange={(event) => setChoice(event.target.value)}><option value="">Choose an option</option>{choices.map((item) => <option key={item}>{item}</option>)}</select>
                  </label>}
                  {record.stage === 2 && choices.length < workflow.scheduleOptions.length && <p className={styles.lightNote}>Occupied slots for this fictional team member are excluded. You can adjust the assignee below.</p>}
                  <button type="button" disabled={requiresChoice && !choice} onClick={advance}>{workflow.actions[record.stage === 4 ? 3 : record.stage]} <ArrowRight size={16} aria-hidden="true" /></button>
                </div> : <div className={styles.complete}><Check size={17} aria-hidden="true" /> Workflow complete. Choose another sample record to keep exploring.</div>}
                {(record.stage === 2 || record.stage === 3) && <div className={styles.adjustPlan}>
                  {!adjustment ? <button type="button" onClick={beginAdjustment}>Adjust {record.stage === 3 ? "assignment or schedule" : "assignment"} <ArrowUpRight size={14} aria-hidden="true" /></button> : <>
                    <label>Sample team member<select value={adjustment.owner} onChange={(event) => { setAdjustment({ owner: event.target.value, appointment: "" }); }}>{workflow.owners.map((owner) => <option key={owner}>{owner}</option>)}</select></label>
                    {record.stage === 3 && <label>Sample time<select value={adjustment.appointment} onChange={(event) => setAdjustment({ ...adjustment, appointment: event.target.value })}><option value="">Choose an option</option>{adjustedSlots.map((slot) => <option key={slot}>{slot}</option>)}</select></label>}
                    <div><button type="button" onClick={() => setAdjustment(null)}>Cancel</button><button type="button" disabled={!adjustmentValid} onClick={applyAdjustment}>Apply sample plan</button></div>
                  </>}
                </div>}
                <details className={styles.activity}><summary>Workflow activity ({record.timeline.length})</summary><ol>{record.timeline.map((event, index) => <li key={`${index}-${event}`}>{event}</li>)}</ol></details>
              </>}
            </div>
          </div>
          <p className={styles.disclosure}><CircleHelp size={16} aria-hidden="true" /> This sample operates only in your browser. Nothing is saved to a database, sent to an agent, or booked in the real world. Refreshing clears changes.</p>
        </div>
      </section>

      <section className={styles.assistantSection}>
        <div>
          <p className={styles.kicker}>02 / ASSISTED CONVERSATIONS</p>
          <h2>A little help,<br /><em>in your language.</em></h2>
          <p>Try a scripted English or Telugu conversation for the selected industry. This is a text-only illustration of how a future assistant might support intake and handoff; no actual AI, voice calls, microphone or paid service is connected.</p>
          <Link href="/ai-automation" className={styles.textLink}>Explore automation <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        <div className={styles.assistant}>
          <div className={styles.assistantHead}><div><MessagesSquare size={18} aria-hidden="true" /><div><strong>ZA sample assistant</strong><small>{workflow.name} · Scripted demo</small></div></div><div className={styles.language} role="group" aria-label="Conversation language"><button type="button" aria-pressed={language === "en"} onClick={() => { setLanguage("en"); setPrompt(null); }}>English</button><button type="button" aria-pressed={language === "te"} onClick={() => { setLanguage("te"); setPrompt(null); }}>తెలుగు</button></div></div>
          <div className={styles.chat} lang={language}>
            <p className={styles.botMessage}>{assistant.greeting}</p>
            {prompt !== null && <><p className={styles.userMessage}>{assistant.prompts[prompt][0]}</p><p className={styles.botMessage} aria-live="polite">{assistant.prompts[prompt][1]}</p></>}
          </div>
          <div className={styles.prompts} lang={language}>{assistant.prompts.map(([question], index) => <button key={question} type="button" aria-pressed={prompt === index} onClick={() => setPrompt(index)}>{question}<ArrowRight size={13} aria-hidden="true" /></button>)}</div>
        </div>
      </section>

      <section className={styles.cta}>
        <p className={styles.kicker}>03 / MAKE IT YOURS</p>
        <h2>Imagine this workflow<br /><em>built around you.</em></h2>
        <Link href="/contact?service=Custom%20Business%20Dashboards">Discuss your dashboard <ArrowUpRight size={18} aria-hidden="true" /></Link>
      </section>
    </div>
  );
}
