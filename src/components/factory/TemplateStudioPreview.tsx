"use client";

import React, { useState } from "react";
import { Monitor, Smartphone, Tablet, Palette, Check, Image as ImageIcon } from "lucide-react";
import type { WebsiteTemplate } from "@/types/domain";

export function TemplateStudioPreview({
  templates,
  canSaveConfig = false,
}: {
  templates: WebsiteTemplate[];
  canSaveConfig?: boolean;
}) {
  const [selectedId, setSelectedId] = useState(templates[0]?.id ?? "");
  const selected = templates.find((t) => t.id === selectedId) ?? templates[0];

  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [category, setCategory] = useState("all");
  const [brandName, setBrandName] = useState("Verve Studio");
  const [headline, setHeadline] = useState("Elevated digital presence built to convert enquiries.");
  const [ctaLabel, setCtaLabel] = useState("Book a Consultation");
  const [city, setCity] = useState("");
  const [subheadline, setSubheadline] = useState("A confident digital presence built around your brand.");
  const [primaryColor, setPrimaryColor] = useState(selected?.defaultTheme.primary ?? "#8B5CF6");
  const [accentColor, setAccentColor] = useState(selected?.defaultTheme.accent ?? "#43E8F5");
  const [fontChoice, setFontChoice] = useState("Manrope");
  const [imageUrl, setImageUrl] = useState("");
  const [enabledSections, setEnabledSections] = useState<string[]>(selected?.defaultSections ?? []);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  function selectTemplate(tpl: WebsiteTemplate) {
    setSelectedId(tpl.id);
    setPrimaryColor(tpl.defaultTheme.primary);
    setAccentColor(tpl.defaultTheme.accent);
    setFontChoice(tpl.defaultTheme.headingFont);
    setEnabledSections(tpl.defaultSections);
    setImageUrl("");
    setSaveMessage(null);
  }

  const categories = ["all", ...Array.from(new Set(templates.map((tpl) => tpl.industry)))];
  const visibleTemplates = templates.filter((tpl) => category === "all" || tpl.industry === category);

  async function handleConfigAction(action: "save" | "generate" | "publish") {
    if (!selected) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await fetch("/api/templates/configs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            action,
          templateId: selected.id,
          configName: `${brandName} (${selected.name})`,
          brandName,
          headline,
            subheadline,
          ctaLabel,
            city,
            headingFont: fontChoice,
            imageUrl,
            enabledSections,
          primaryColor,
          accentColor,
        }),
      });
      const json = await res.json();
      setSaveMessage(
        res.ok
          ? `${json.status === "publish_requested" ? "Publish requested — hosting integration is required" : json.status === "generated" ? "Generated usable configuration" : "Saved draft configuration"} (${json.config?.id ?? "ok"})`
          : json.error ?? "Could not save configuration."
      );
    } finally {
      setSaving(false);
    }
  }

  if (!selected) return null;

  return (
    <div className="grid min-w-0 max-w-full gap-6 lg:grid-cols-12">
      <div className="glass-panel min-w-0 max-w-full rounded-2xl p-6 space-y-5 lg:col-span-5">
        <div>
          <p className="font-mono-tech text-xs uppercase tracking-wider text-[#43E8F5]">
            Website Factory Foundation
          </p>
          <h3 className="mt-1 font-heading text-xl font-bold text-[#EAF1FF]">
            Select & Configure Industry Theme
          </h3>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Template categories">
          {categories.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setCategory(value)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold capitalize ${
                category === value
                  ? "border-[#43E8F5]/50 bg-[#43E8F5]/10 text-[#43E8F5]"
                  : "border-white/10 text-[#A1AAB8]"
              }`}
            >
              {value === "all" ? "All templates" : value.replace("_", " ")}
            </button>
          ))}
        </div>

        <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {visibleTemplates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => selectTemplate(tpl)}
              className={`rounded-xl border p-3 text-left transition-all ${
                tpl.id === selected.id
                  ? "border-[#43E8F5] bg-[#43E8F5]/10 text-[#EAF1FF]"
                  : "border-white/10 bg-[#070910]/60 text-[#A1AAB8] hover:border-white/25"
              }`}
            >
              <div className="text-xs font-semibold text-[#EAF1FF]">{tpl.name}</div>
              <div className="font-mono-tech text-[10px] uppercase text-[#A1AAB8] mt-0.5">
                {tpl.industry.replace("_", " ")} • v{tpl.version}
              </div>
            </button>
          ))}
        </div>

        <div className="space-y-3 border-t border-white/10 pt-4">
          <div>
            <label className="block text-xs text-[#A1AAB8] mb-1">Client Brand Name</label>
            <input
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#070910] px-3 py-2 text-sm text-[#EAF1FF]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A1AAB8] mb-1">Hero Headline</label>
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#070910] px-3 py-2 text-sm text-[#EAF1FF]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#A1AAB8] mb-1">Heading Style</label>
              <select
                value={fontChoice}
                onChange={(e) => setFontChoice(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#070910] px-3 py-2 text-sm text-[#EAF1FF]"
              >
                <option>Manrope</option>
                <option>DM Sans</option>
                <option>Instrument Serif</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#A1AAB8] mb-1">Preview Image URL</label>
              <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#070910] px-2">
                <ImageIcon className="h-4 w-4 text-[#A1AAB8]" />
                <input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#EAF1FF]"
                />
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#A1AAB8] mb-1">Supporting Copy</label>
            <input
              value={subheadline}
              onChange={(e) => setSubheadline(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#070910] px-3 py-2 text-sm text-[#EAF1FF]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#A1AAB8] mb-1">Primary Accent</label>
              <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#070910] px-2.5 py-1.5">
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="h-6 w-8 cursor-pointer bg-transparent"
                  aria-label="Primary Accent Color"
                />
                <span className="font-mono-tech text-xs text-[#EAF1FF]">{primaryColor}</span>
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#A1AAB8] mb-1">Secondary Glow</label>
              <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#070910] px-2.5 py-1.5">
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="h-6 w-8 cursor-pointer bg-transparent"
                  aria-label="Secondary Glow Color"
                />
                <span className="font-mono-tech text-xs text-[#EAF1FF]">{accentColor}</span>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#A1AAB8] mb-1">Primary CTA Label</label>
            <input
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#070910] px-3 py-2 text-sm text-[#EAF1FF]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A1AAB8] mb-1">City / Market (Optional)</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Mumbai"
              className="w-full rounded-lg border border-white/10 bg-[#070910] px-3 py-2 text-sm text-[#EAF1FF]"
            />
          </div>
          <div className="border-t border-white/10 pt-3">
            <p className="mb-2 text-xs text-[#A1AAB8]">Visible Sections</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {selected.defaultSections.map((section) => (
                <label key={section} className="flex items-center gap-2 text-xs text-[#EAF1FF]/90">
                  <input
                    type="checkbox"
                    checked={enabledSections.includes(section)}
                    onChange={(event) =>
                      setEnabledSections((previous) =>
                        event.target.checked
                          ? [...previous, section]
                          : previous.filter((item) => item !== section)
                      )
                    }
                    className="accent-[#43E8F5]"
                  />
                  {section}
                </label>
              ))}
            </div>
          </div>
        </div>

        {canSaveConfig && (
          <div className="space-y-2">
            <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              <button
                type="button"
                onClick={() => handleConfigAction("save")}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-[#EAF1FF]"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => handleConfigAction("generate")}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 px-3 py-2.5 text-xs font-semibold text-[#C4B5FD]"
              >
                <Palette className="h-4 w-4" />
                Generate
              </button>
              <button
                type="button"
                onClick={() => handleConfigAction("publish")}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#43E8F5] px-3 py-2.5 text-xs font-semibold text-[#070910]"
              >
                Request Publish
              </button>
            </div>
            {saveMessage && (
              <p className="text-xs text-[#43E8F5]">{saveMessage}</p>
            )}
          </div>
        )}
      </div>

      <div className="glass-panel min-w-0 max-w-full rounded-2xl p-6 lg:col-span-7 flex flex-col">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <span className="font-mono-tech text-xs text-[#A1AAB8]">
            LIVE TOKEN PREVIEW • {selected.slug}
          </span>
          <div className="flex items-center gap-1 rounded-lg border border-white/10 p-1">
            <button
              type="button"
              onClick={() => setViewport("desktop")}
              className={`rounded-md p-1.5 ${
                viewport === "desktop" ? "bg-white/10 text-[#43E8F5]" : "text-[#A1AAB8]"
              }`}
              aria-label="Desktop Preview"
            >
              <Monitor className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewport("mobile")}
              className={`rounded-md p-1.5 ${
                viewport === "mobile" ? "bg-white/10 text-[#43E8F5]" : "text-[#A1AAB8]"
              }`}
              aria-label="Mobile Preview"
            >
              <Smartphone className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewport("tablet")}
              className={`rounded-md p-1.5 ${
                viewport === "tablet" ? "bg-white/10 text-[#43E8F5]" : "text-[#A1AAB8]"
              }`}
              aria-label="Tablet Preview"
            >
              <Tablet className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-5 flex-1 flex items-center justify-center">
          <div
            style={{ backgroundColor: selected.defaultTheme.surface }}
            className={`rounded-2xl border border-white/15 p-6 transition-all ${
              viewport === "mobile"
                ? "w-full max-w-[340px]"
                : viewport === "tablet"
                  ? "w-full max-w-[620px]"
                  : "w-full"
            }`}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="font-heading font-bold text-[#EAF1FF]">{brandName}</span>
              <span
                style={{ backgroundColor: primaryColor }}
                className="rounded-md px-2.5 py-1 text-[11px] font-semibold text-white"
              >
                {ctaLabel}
              </span>
            </div>

            <div className="py-8 space-y-4">
              <span
                style={{ color: accentColor, borderColor: `${accentColor}55` }}
                className="font-mono-tech inline-block rounded-full border px-2.5 py-0.5 text-[10px] uppercase"
              >
                {selected.industry.replace("_", " ")} template v{selected.version}
              </span>
              {imageUrl && (
                <div className="overflow-hidden rounded-xl border border-white/10">
                  {/* Remote preview source is explicitly supplied by an authorized studio user. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt=""
                    className="h-36 w-full object-cover opacity-90"
                  />
                </div>
              )}
              <h4
                className="text-2xl font-bold text-[#EAF1FF] leading-tight"
                style={{ fontFamily: fontChoice === "Instrument Serif" ? "var(--font-editorial)" : fontChoice === "DM Sans" ? "var(--font-sans)" : "var(--font-heading)" }}
              >
                {headline}
              </h4>
              <p className="text-xs leading-relaxed text-[#A1AAB8]">{subheadline}</p>
              {city && (
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.14em]" style={{ color: accentColor }}>
                  Serving {city}
                </p>
              )}
              <div className="flex flex-wrap gap-2 pt-2">
                {enabledSections.map((sec) => (
                  <span
                    key={sec}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-[#EAF1FF]"
                  >
                    <Check className="h-3 w-3" style={{ color: accentColor }} />
                    {sec}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
