"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bot, Send, RotateCcw, ArrowUpRight } from "lucide-react";
import { scopeRecommendation } from "@/lib/integrations/scope-assistant";

const samples = [
  "Our sample real estate agency needs a CRM and enquiry portal.",
  "Our sample clinic wants a chatbot for appointment enquiries.",
  "Our sample construction business needs a custom dashboard.",
] as const;

type Turn = { prompt: string; reply: ReturnType<typeof scopeRecommendation> };
const MAX_TURNS = 6;

export function EnquiryAssistantWidget() {
  const [prompt, setPrompt] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const recent = turns.at(-1)?.reply;

  function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    const value = prompt.trim().slice(0, 500);
    if (!value || turns.length >= MAX_TURNS) return;
    setTurns((prev) => [...prev, { prompt: value, reply: scopeRecommendation(value) }].slice(-MAX_TURNS));
    setPrompt("");
  }
  function clear() { setPrompt(""); setTurns([]); }

  return (
    <section id="chatbot-demo" aria-labelledby="chatbot-demo-title" className="rounded-3xl border border-[#C8A46A]/45 bg-[#FBF8F1] p-5 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#C8A46A]/70 bg-[#F3E9DB] text-[#4A1025]"><Bot className="h-6 w-6" aria-hidden="true" /></div>
          <div>
            <p className="font-mono-tech text-[10px] tracking-[0.15em] uppercase">01 / Chatbot studio</p>
            <h2 id="chatbot-demo-title" className="font-heading text-xl font-semibold">Project scope assistant</h2>
          </div>
        </div>
        <span className="rounded-full border border-[#C8A46A]/65 px-3 py-1 text-[11px] font-semibold text-[#4A1025]">Local rule demo · $0 provider cost</span>
      </div>
      <p className="text-sm leading-relaxed">Try an invented business requirement. This guided, rule-based demo uses no external AI, stores nothing outside this page, and does not create a lead. Please do not enter personal, medical, financial, or real customer information.</p>
      <div className="space-y-2">
        <p className="text-xs font-semibold">Try a fictional enquiry</p>
        <div className="flex flex-wrap gap-2" aria-label="Sample prompts">
          {samples.map((sample) => (
            <button key={sample} type="button" onClick={() => setPrompt(sample)} disabled={turns.length >= MAX_TURNS}
              className="rounded-lg border border-[#C8A46A]/50 px-3 py-2 text-left text-xs font-medium text-[#4A1025] hover:bg-[#F3E9DB] disabled:opacity-40">{sample}</button>
          ))}
        </div>
      </div>

      <div aria-live="polite" aria-label="Sample chatbot transcript" role="log" className="min-h-24 max-h-[35rem] overflow-y-auto space-y-4 rounded-2xl border border-[#4A1025]/12 bg-[#F6F1E8] p-4">
        {turns.length === 0 && <p className="text-sm">Choose a sample above or write a fictional scope. The assistant will identify a possible service and the questions a human should review.</p>}
        {turns.map((turn, index) => (
          <div key={index} className="space-y-2">
            <div className="ml-4 rounded-xl border border-[#C8A46A]/50 bg-[#FBF8F1] p-3 sm:ml-12">
              <p className="text-[11px] font-semibold uppercase tracking-wide">Sample customer</p>
              <p className="mt-1 break-words text-sm">{turn.prompt}</p>
            </div>
            <div className="mr-4 rounded-xl border border-[#4A1025]/12 bg-white/70 p-3 sm:mr-12">
              <p className="text-[11px] font-semibold uppercase tracking-wide">ZIPPYAERO · Rule-based guide</p>
              <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                <span className="rounded-md border border-[#C8A46A] bg-[#F3E9DB] px-2 py-1 text-[#4A1025]">{turn.reply.suggestedService}</span>
                <span className="rounded-md border border-[#4A1025]/20 px-2 py-1 capitalize text-[#4A1025]">{turn.reply.suggestedTier} scope</span>
              </div>
              <p className="mt-2 text-sm">{turn.reply.reply}</p>
              <p className="mt-3 text-xs font-semibold">Questions to prepare for human review</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-xs leading-relaxed">{turn.reply.qualificationQuestions.map((question) => <li key={question}>{question}</li>)}</ul>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={handleAsk} className="space-y-2">
        <label htmlFor="fictional-enquiry" className="block text-xs font-semibold">Fictional project description</label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <textarea id="fictional-enquiry" value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={500} rows={3} disabled={turns.length >= MAX_TURNS}
            placeholder="Example: We run a fictional agency and need an enquiry portal…" className="min-w-0 flex-1 resize-y rounded-xl border px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-[#8F7042]" />
          <button type="submit" disabled={!prompt.trim() || turns.length >= MAX_TURNS} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#4A1025] px-4 py-2.5 text-sm font-semibold text-[#F7F3EA] disabled:opacity-40">
            <Send className="h-4 w-4" aria-hidden="true" /> Analyze sample
          </button>
        </div>
        <div className="flex flex-wrap justify-between gap-2 text-xs">
          <span>{prompt.length}/500 characters · {turns.length}/{MAX_TURNS} demo turns</span>
          <button type="button" onClick={clear} className="inline-flex items-center gap-1 font-semibold text-[#4A1025]"><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />Clear demo</button>
        </div>
        {turns.length >= MAX_TURNS && <p role="status" className="text-xs">Demo limit reached. Clear the transcript to start again.</p>}
      </form>
      {recent && (
        <Link href={`/contact?service=${encodeURIComponent(recent.suggestedService)}&package=${encodeURIComponent(recent.suggestedTier)}`} className="inline-flex items-center gap-2 rounded-full border border-[#C8A46A] px-4 py-2 text-sm font-semibold text-[#4A1025]">
          Plan a real enquiry separately <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}
