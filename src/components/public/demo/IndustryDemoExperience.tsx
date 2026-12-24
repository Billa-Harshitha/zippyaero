"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, ArrowRight, Building2, CalendarDays, Check, CircleHelp, ClipboardCheck, HardHat, HeartPulse, MessagesSquare, RotateCcw, Search, ShoppingBag, UserRoundCheck } from "lucide-react";
import {
  advanceRecord, createSampleRecords, getDemoMetrics, INDUSTRIES, WORKFLOWS,
  type DemoRecord, type IndustryId, type Language,
} from "@/lib/demo/industry-workflows";
import styles from "./industry-demo.module.css";

const industryIcons = { "real-estate": Building2, healthcare: HeartPulse, construction: HardHat, ecommerce: ShoppingBag };

export function IndustryDemoExperience() {
  const [industry, setIndustry] = useState<IndustryId>("real-estate");
  const [recordsByIndustry, setRecordsByIndustry] = useState(() => Object.fromEntries(INDUSTRIES.map((id) => [id, createSampleRecords(id)])) as Record<IndustryId, DemoRecord[]>);
  const [selectedId, setSelectedId] = useState("real-estate-1");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [choice, setChoice] = useState("");
  const [language, setLanguage] = useState<Language>("en");
  const [prompt, setPrompt] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const workflow = WORKFLOWS[industry];
  const records = recordsByIndustry[industry];
  const record = records.find((item) => item.id === selectedId) ?? records[0];
  const metrics = getDemoMetrics(records);
  const matches = records.filter((item) => (filter === "all" || String(item.stage) === filter) && `${item.title} ${item.detail} ${item.owner ?? ""}`.toLocaleLowerCase().includes(search.toLocaleLowerCase().trim()));
  const requiresChoice = record.stage === 1 || record.stage === 2;
  const choices = record.stage === 1 ? workflow.owners : workflow.scheduleOptions;
  const assistant = workflow.assistant[language];

  function switchIndustry(id: IndustryId) {
    setIndustry(id);
    setSelectedId(recordsByIndustry[id][0].id);
    setChoice("");
    setSearch("");
    setFilter("all");
    setPrompt(null);
    setAnnouncement(`${WORKFLOWS[id].name} sample dashboard selected.`);
  }

  function resetIndustry() {
    const reset = createSampleRecords(industry);
    setRecordsByIndustry((current) => ({ ...current, [industry]: reset }));
    setSelectedId(reset[0].id);
    setChoice("");
    setSearch("");
    setFilter("all");
    setPrompt(null);
    setAnnouncement("Fictional dashboard reset.");
  }

  function advance() {
    const next = advanceRecord(industry, record, choice);
    if (next === record) return;
    setRecordsByIndustry((current) => ({ ...current, [industry]: current[industry].map((item) => item.id === next.id ? next : item) }));
    setChoice("");
    if (filter !== "all") setFilter("all");
    setAnnouncement(`${record.title} is now ${workflow.stages[next.stage]}.`);
  }

  const metricCards = [
    { title: `Total ${workflow.recordLabel.toLowerCase()}s`, value: metrics.total, icon: ClipboardCheck },
    { title: "Reviewed", value: metrics.reviewed, icon: UserRoundCheck },
    { title: "Scheduled", value: metrics.scheduled, icon: CalendarDays },
    { title: "Completed", value: metrics.resolved, icon: Check },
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
            </div>
            <button type="button" className={styles.reset} onClick={resetIndustry}><RotateCcw size={15} aria-hidden="true" /> Reset sample</button>
          </div>
          <p aria-live="polite" className={styles.sr}>{announcement}</p>
          <div className={styles.metricGrid}>
            {metricCards.map(({ title, value, icon: Icon }) => <div key={title} className={styles.metric}>
              <div><span>{title}</span><Icon size={17} aria-hidden="true" /></div>
              <strong>{value.toString().padStart(2, "0")}</strong>
              <small>Sample records only</small>
            </div>)}
          </div>
          <div className={styles.pipeline}>
            <h4>Pipeline overview</h4>
            <div className={styles.pipelineGrid}>
              {workflow.stages.map((label, index) => <button key={label} type="button" className={styles.stageFilter} aria-pressed={filter === String(index)} onClick={() => setFilter((previous) => previous === String(index) ? "all" : String(index))}>
                <span className={styles.pipelineNum}>0{index + 1}</span>
                <strong>{metrics.stageCounts[index]}</strong>
                <span className={styles.stageLabel}>{label}</span>
                <span className={styles.progressTrack} aria-hidden="true"><span style={{ width: `${metrics.total ? metrics.stageCounts[index] / metrics.total * 100 : 0}%` }} /></span>
              </button>)}
            </div>
          </div>
          <div className={styles.workGrid}>
            <div className={styles.recordPanel}>
              <div className={styles.panelHeading}><h4>{workflow.recordLabel}s</h4><span>{matches.length} shown</span></div>
              <div className={styles.filters}>
                <label className={styles.search}><Search size={17} aria-hidden="true" /><input placeholder="Search sample records…" aria-label="Search sample records" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
                <select aria-label="Filter by status" value={filter} onChange={(event) => setFilter(event.target.value)}>
                  <option value="all">All stages</option>
                  {workflow.stages.map((label, index) => <option value={String(index)} key={label}>{label}</option>)}
                </select>
              </div>
              <div className={styles.recordList}>
                {matches.length === 0 && <p className={styles.empty}>No matching fictional records. Adjust your search or stage filter.</p>}
                {matches.map((item) => <button type="button" className={styles.record} key={item.id} aria-pressed={item.id === record.id} onClick={() => { setSelectedId(item.id); setChoice(""); }}>
                  <span className={styles.recordAvatar}>{item.title.slice(0, 1)}{item.id.slice(-1)}</span>
                  <span className={styles.recordText}><strong>{item.title}</strong><small>{item.detail}</small></span>
                  <span className={styles.statusChip} data-stage={item.stage}>{workflow.stages[item.stage]}</span>
                </button>)}
              </div>
            </div>
            <div className={styles.detailPanel}>
              <div className={styles.panelHeading}><h4>{record.title}</h4><span>Sample only</span></div>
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
                <button type="button" disabled={requiresChoice && !choice} onClick={advance}>{workflow.actions[record.stage === 4 ? 3 : record.stage]} <ArrowRight size={16} aria-hidden="true" /></button>
              </div> : <div className={styles.complete}><Check size={17} aria-hidden="true" /> Workflow complete. Choose another sample record to keep exploring.</div>}
              <details className={styles.activity}><summary>Workflow activity ({record.timeline.length})</summary><ol>{record.timeline.map((event, index) => <li key={`${index}-${event}`}>{event}</li>)}</ol></details>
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
