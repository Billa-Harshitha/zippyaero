"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bot, Sparkles, Send } from "lucide-react";

export function EnquiryAssistantWidget() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    reply: string;
    suggestedService: string;
    suggestedTier: string;
    qualificationQuestions: string[];
    mode: string;
  } | null>(null);

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/ai/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: prompt, context: "public_enquiry" }),
      });
      if (res.ok) {
        setResult(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass-panel rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8B5CF6]/20 text-[#43E8F5]">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-heading text-base font-semibold text-[#EAF1FF]">
              Project Scope & AI Triage Assistant
            </h3>
            <p className="text-xs text-[#A1AAB8]">
              Safe deterministic intake guide (no paid LLM credentials active)
            </p>
          </div>
        </div>
        <span className="font-mono-tech rounded-full border border-[#43E8F5]/30 bg-[#43E8F5]/10 px-2.5 py-1 text-[10px] text-[#43E8F5]">
          GUARDRAILED
        </span>
      </div>

      <form onSubmit={handleAsk} className="flex gap-2">
        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. We run a dental clinic and need a website + client enquiry portal..."
          className="flex-1 rounded-xl border border-white/10 bg-[#070910] px-3.5 py-2.5 text-sm text-[#EAF1FF] placeholder:text-[#A1AAB8]/50 focus:border-[#43E8F5] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#8B5CF6] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#7C3AED] disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          {loading ? "Analyzing..." : "Analyze"}
        </button>
      </form>

      {result && (
        <div className="rounded-xl border border-white/10 bg-[#070910]/80 p-4 space-y-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#43E8F5]" />
            <span className="font-semibold text-[#EAF1FF]">Recommended:</span>
            <span className="rounded-md bg-[#8B5CF6]/20 px-2 py-0.5 text-xs text-[#C4B5FD]">
              {result.suggestedService}
            </span>
            <span className="rounded-md bg-[#43E8F5]/15 px-2 py-0.5 text-xs uppercase text-[#43E8F5]">
              Tier: {result.suggestedTier}
            </span>
          </div>
          <p className="text-[#A1AAB8] leading-relaxed">{result.reply}</p>
          <div>
            <p className="text-xs font-medium text-[#EAF1FF] mb-1">
              Helpful details to prepare for your quote:
            </p>
            <ul className="list-disc pl-5 text-xs text-[#A1AAB8] space-y-1">
              {result.qualificationQuestions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </div>
          <Link
            href={`/contact?service=${encodeURIComponent(result.suggestedService)}&package=${encodeURIComponent(result.suggestedTier)}`}
            className="inline-flex items-center text-xs font-semibold text-[#43E8F5] hover:underline"
          >
            Continue to Pre-Filled Quote Form →
          </Link>
        </div>
      )}
    </div>
  );
}
