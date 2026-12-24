"use client";

import React, { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { CheckCircle2, AlertCircle, Send } from "lucide-react";
import { INDUSTRY_SOLUTIONS } from "@/lib/data/seed-data";

const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
          theme?: "light" | "dark" | "auto";
        }
      ) => string;
      remove: (widgetId: string) => void;
      reset: (widgetId?: string) => void;
    };
  }
}

export function ContactEnquiryForm({
  defaultService = "Website Design & Development",
  defaultPackage = "",
  defaultIndustry = "general",
  source = "website_contact",
}: {
  defaultService?: string;
  defaultPackage?: string;
  defaultIndustry?: string;
  source?: "website_contact" | "service_enquiry" | "custom_quote";
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [industry, setIndustry] = useState(defaultIndustry);
  const [requiredService, setRequiredService] = useState(defaultService);
  const [packageInterest, setPackageInterest] = useState(defaultPackage);
  const [budgetRange, setBudgetRange] = useState("$500 – $1,200");
  const [expectedTimeline, setExpectedTimeline] = useState("3 – 6 weeks");
  const [businessSize, setBusinessSize] = useState("1 – 10 people");
  const [desiredOutcome, setDesiredOutcome] = useState("");
  const [automationRequirements, setAutomationRequirements] = useState("");
  const [industryRequirements, setIndustryRequirements] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [websiteTrap, setWebsiteTrap] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReady, setTurnstileReady] = useState(false);
  const turnstileContainer = useRef<HTMLDivElement>(null);
  const turnstileWidgetId = useRef<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<{
    leadId: string;
    duplicateDetected: boolean;
  } | null>(null);

  useEffect(() => {
    if (submittedInfo || !turnstileSiteKey || !turnstileReady || !window.turnstile || !turnstileContainer.current) return;

    turnstileWidgetId.current = window.turnstile.render(turnstileContainer.current, {
      sitekey: turnstileSiteKey,
      theme: "light",
      callback: (token) => {
        setTurnstileToken(token);
        setErrorMsg(null);
      },
      "expired-callback": () => setTurnstileToken(""),
      "error-callback": () => {
        setTurnstileToken("");
        setErrorMsg("Anti-spam verification could not load. Please refresh and try again.");
      },
    });

    return () => {
      if (turnstileWidgetId.current && window.turnstile) {
        window.turnstile.remove(turnstileWidgetId.current);
      }
      turnstileWidgetId.current = null;
    };
  }, [turnstileReady, submittedInfo]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (turnstileSiteKey && !turnstileToken) {
      setErrorMsg("Please complete the anti-spam verification before submitting.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          businessName,
          industry,
          requiredService,
          packageInterest,
          budgetRange,
          expectedTimeline,
          businessSize,
          desiredOutcome,
          automationRequirements,
          industryRequirements,
          projectDescription,
          enquirySource: source,
          consentGiven,
          websiteTrap,
          ...(turnstileToken ? { turnstileToken } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? "Could not submit your enquiry.");
        if (turnstileSiteKey) {
          setTurnstileToken("");
          if (turnstileWidgetId.current && window.turnstile) {
            window.turnstile.reset(turnstileWidgetId.current);
          }
        }
      } else {
        setSubmittedInfo({
          leadId: json.leadId,
          duplicateDetected: Boolean(json.duplicateDetected),
        });
      }
    } catch {
      setErrorMsg("Network error submitting enquiry. Please retry.");
      if (turnstileSiteKey) {
        setTurnstileToken("");
        if (turnstileWidgetId.current && window.turnstile) {
          window.turnstile.reset(turnstileWidgetId.current);
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedInfo) {
    return (
      <div className="border border-[#1B1718]/15 bg-[#FBF8F1] p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-[#6F1D3B]" />
        <h3 className="mt-4 font-heading text-2xl font-bold text-[#1B1718]">
          Enquiry Received
        </h3>
        <p className="mt-2 text-sm text-[#A1AAB8]">
          Your project brief has been recorded in our CRM queue. Reference ID:{" "}
          <span className="font-mono-tech text-[#6F1D3B]">{submittedInfo.leadId}</span>
        </p>
        {submittedInfo.duplicateDetected && (
          <p className="mt-2 text-xs text-amber-300">
            Note: We linked this note alongside an earlier enquiry matching your email.
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            setSubmittedInfo(null);
            setProjectDescription("");
            setTurnstileToken("");
          }}
          className="mt-6 rounded-full border border-[#1B1718]/20 px-4 py-2 text-sm font-medium text-[#1B1718] hover:bg-[#F7F3EA]"
        >
          Submit Another Enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="border border-[#1B1718]/15 bg-[#FBF8F1] p-5 sm:p-8 space-y-5">
      <div className="hidden" aria-hidden="true">
        <label htmlFor="websiteTrap">Website</label>
        <input
          id="websiteTrap"
          name="websiteTrap"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={websiteTrap}
          onChange={(e) => setWebsiteTrap(e.target.value)}
        />
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="lead-name" className="block text-xs font-medium text-[#70666A] mb-1.5">
            Full Name *
          </label>
          <input
            id="lead-name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className="w-full rounded-xl border border-[#1B1718]/15 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#1B1718] placeholder:text-[#70666A]/60 focus:border-[#6F1D3B] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="lead-email" className="block text-xs font-medium text-[#70666A] mb-1.5">
            Work / Contact Email *
          </label>
          <input
            id="lead-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            className="w-full rounded-xl border border-[#1B1718]/15 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#1B1718] placeholder:text-[#70666A]/60 focus:border-[#6F1D3B] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="lead-phone" className="block text-xs font-medium text-[#70666A] mb-1.5">
            Phone / WhatsApp (Optional)
          </label>
          <input
            id="lead-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 ..."
            className="w-full rounded-xl border border-[#1B1718]/15 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#1B1718] placeholder:text-[#70666A]/60 focus:border-[#6F1D3B] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="lead-business" className="block text-xs font-medium text-[#70666A] mb-1.5">
            Business / Brand Name
          </label>
          <input
            id="lead-business"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Company or studio name"
            className="w-full rounded-xl border border-[#1B1718]/15 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#1B1718] placeholder:text-[#70666A]/60 focus:border-[#6F1D3B] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="lead-industry" className="block text-xs font-medium text-[#70666A] mb-1.5">
            Industry
          </label>
          <select
            id="lead-industry"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            className="w-full rounded-xl border border-[#1B1718]/15 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#1B1718] focus:border-[#6F1D3B] focus:outline-none"
          >
            <option value="general">General Business / Startup</option>
            {INDUSTRY_SOLUTIONS.map((ind) => (
              <option key={ind.key} value={ind.key}>
                {ind.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="lead-service" className="block text-xs font-medium text-[#70666A] mb-1.5">
            Required Service *
          </label>
          <select
            id="lead-service"
            value={requiredService}
            onChange={(e) => setRequiredService(e.target.value)}
            className="w-full rounded-xl border border-[#1B1718]/15 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#1B1718] focus:border-[#6F1D3B] focus:outline-none"
          >
            <option value="Website Design & Development">Website Design & Development</option>
            <option value="Web Application Development">Web Application Development</option>
            <option value="Custom Business Dashboards">Custom Business Dashboards</option>
            <option value="AI Chatbots, Agents & Automation">AI Chatbots, Agents & Automation</option>
            <option value="Industry Website Factory">Industry Website Template</option>
            <option value="Website Maintenance & Support">Website Maintenance & Support</option>
            <option value="Digital Transformation">Digital Transformation</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="lead-business-size" className="block text-xs font-medium text-[#69675f] mb-1.5">
            Business Size
          </label>
          <select
            id="lead-business-size"
            value={businessSize}
            onChange={(e) => setBusinessSize(e.target.value)}
            className="w-full rounded-xl border border-[#171713]/15 bg-[#faf7ef] px-3.5 py-2.5 text-sm text-[#171713]"
          >
            <option>1 – 10 people</option>
            <option>11 – 50 people</option>
            <option>51 – 250 people</option>
            <option>Enterprise team</option>
          </select>
        </div>
        <div>
          <label htmlFor="lead-outcome" className="block text-xs font-medium text-[#69675f] mb-1.5">
            Desired Outcome
          </label>
          <input
            id="lead-outcome"
            value={desiredOutcome}
            onChange={(e) => setDesiredOutcome(e.target.value)}
            placeholder="Faster lead response, clearer reporting..."
            className="w-full rounded-xl border border-[#171713]/15 bg-[#faf7ef] px-3.5 py-2.5 text-sm text-[#171713]"
          />
        </div>
      </div>

      {industry === "real_estate" && (
        <div>
          <label htmlFor="lead-industry-details" className="block text-xs font-medium text-[#69675f] mb-1.5">
            Real Estate Requirements
          </label>
          <textarea
            id="lead-industry-details"
            rows={3}
            value={industryRequirements}
            onChange={(e) => setIndustryRequirements(e.target.value)}
            placeholder="Listings, agents, projects, lead qualification, property matching, site visits..."
            className="w-full rounded-xl border border-[#171713]/15 bg-[#faf7ef] px-3.5 py-2.5 text-sm text-[#171713]"
          />
        </div>
      )}
      {industry === "salons" && (
        <div>
          <label htmlFor="lead-industry-details" className="block text-xs font-medium text-[#69675f] mb-1.5">
            Salon Requirements
          </label>
          <textarea
            id="lead-industry-details"
            rows={3}
            value={industryRequirements}
            onChange={(e) => setIndustryRequirements(e.target.value)}
            placeholder="Service catalogue, stylists, schedules, appointments, customer history..."
            className="w-full rounded-xl border border-[#171713]/15 bg-[#faf7ef] px-3.5 py-2.5 text-sm text-[#171713]"
          />
        </div>
      )}
      {industry === "restaurants" && (
        <div>
          <label htmlFor="lead-industry-details" className="block text-xs font-medium text-[#69675f] mb-1.5">
            Restaurant Requirements
          </label>
          <textarea
            id="lead-industry-details"
            rows={3}
            value={industryRequirements}
            onChange={(e) => setIndustryRequirements(e.target.value)}
            placeholder="Digital menu, reservations, table availability, catering or order enquiries..."
            className="w-full rounded-xl border border-[#171713]/15 bg-[#faf7ef] px-3.5 py-2.5 text-sm text-[#171713]"
          />
        </div>
      )}

      {(industry === "healthcare" || industry === "education" || industry === "retail" || industry === "manufacturing" || industry === "other") && (
        <div>
          <label htmlFor="lead-industry-details" className="block text-xs font-medium text-[#69675f] mb-1.5">
            Industry Requirements
          </label>
          <textarea
            id="lead-industry-details"
            rows={3}
            value={industryRequirements}
            onChange={(e) => setIndustryRequirements(e.target.value)}
            placeholder={
              industry === "healthcare"
                ? "Clinics, doctors, patient communication, appointment reminders..."
                : industry === "education"
                  ? "Courses, admissions, student or parent enquiries, learning programmes..."
                  : industry === "retail"
                    ? "Product catalogue, inventory, orders, customer profiles..."
                    : industry === "manufacturing"
                      ? "Products, specifications, distributor enquiries, order or RFQ workflow..."
                      : "Team, customers, products or services, operational workflow..."
            }
            className="w-full rounded-xl border border-[#171713]/15 bg-[#faf7ef] px-3.5 py-2.5 text-sm text-[#171713]"
          />
        </div>
      )}

      <div>
        <label htmlFor="lead-automation" className="block text-xs font-medium text-[#69675f] mb-1.5">
          Automation Requirements
        </label>
        <textarea
          id="lead-automation"
          rows={3}
          value={automationRequirements}
          onChange={(e) => setAutomationRequirements(e.target.value)}
          placeholder="AI assistance, CRM routing, notifications, scheduling, integrations..."
          className="w-full rounded-xl border border-[#171713]/15 bg-[#faf7ef] px-3.5 py-2.5 text-sm text-[#171713]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="lead-pkg" className="block text-xs font-medium text-[#70666A] mb-1.5">
            Package Interest
          </label>
          <select
            id="lead-pkg"
            value={packageInterest}
            onChange={(e) => setPackageInterest(e.target.value)}
            className="w-full rounded-xl border border-[#1B1718]/15 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#1B1718] focus:border-[#6F1D3B] focus:outline-none"
          >
            <option value="">Not decided yet</option>
            <option value="basic">Basic</option>
            <option value="standard">Standard</option>
            <option value="premium">Premium</option>
            <option value="custom">Custom Quotation</option>
          </select>
        </div>
        <div>
          <label htmlFor="lead-budget" className="block text-xs font-medium text-[#70666A] mb-1.5">
            Estimated Budget Range
          </label>
          <select
            id="lead-budget"
            value={budgetRange}
            onChange={(e) => setBudgetRange(e.target.value)}
            className="w-full rounded-xl border border-[#1B1718]/15 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#1B1718] focus:border-[#6F1D3B] focus:outline-none"
          >
            <option value="$300 – $500">$300 – $500</option>
            <option value="$500 – $1,200">$500 – $1,200</option>
            <option value="$1,200 – $3,000">$1,200 – $3,000</option>
            <option value="Custom Enterprise Scope">Custom Enterprise Scope</option>
          </select>
        </div>
        <div>
          <label htmlFor="lead-timeline" className="block text-xs font-medium text-[#70666A] mb-1.5">
            Expected Timeline
          </label>
          <select
            id="lead-timeline"
            value={expectedTimeline}
            onChange={(e) => setExpectedTimeline(e.target.value)}
            className="w-full rounded-xl border border-[#1B1718]/15 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#1B1718] focus:border-[#6F1D3B] focus:outline-none"
          >
            <option value="2 – 3 weeks">2 – 3 weeks</option>
            <option value="3 – 6 weeks">3 – 6 weeks</option>
            <option value="1 – 3 months">1 – 3 months</option>
            <option value="Flexible / Discovery first">Flexible / Discovery first</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="lead-desc" className="block text-xs font-medium text-[#70666A] mb-1.5">
          Project Description & Goals *
        </label>
        <textarea
          id="lead-desc"
          rows={4}
          required
          minLength={15}
          value={projectDescription}
          onChange={(e) => setProjectDescription(e.target.value)}
          placeholder="Tell us about your business goals, pages or dashboard workflows needed, and any integrations."
          className="w-full rounded-xl border border-[#1B1718]/15 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#1B1718] placeholder:text-[#70666A]/60 focus:border-[#6F1D3B] focus:outline-none"
        />
      </div>

      {turnstileSiteKey && (
        <div className="space-y-2">
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
            strategy="afterInteractive"
            onReady={() => setTurnstileReady(true)}
          />
          <div ref={turnstileContainer} aria-label="Anti-spam verification" />
          {!turnstileToken && (
            <p className="text-xs text-[#70666A]">Complete the verification to submit your enquiry.</p>
          )}
        </div>
      )}

      <label className="flex items-start gap-2.5 text-xs text-[#70666A] cursor-pointer">
        <input
          type="checkbox"
          required
          checked={consentGiven}
          onChange={(e) => setConsentGiven(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-[#1B1718]/20 bg-[#FBF8F1] accent-[#6F1D3B]"
        />
        <span>
          I consent to Zippyaero storing my enquiry details solely to evaluate and respond to my
          request in accordance with the Privacy Policy. No payment is processed on this site.
        </span>
      </label>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#4A1025] px-6 py-3 text-sm font-semibold text-[#F7F3EA] transition-colors hover:bg-[#6F1D3B] disabled:opacity-60"
      >
        <Send className="h-4 w-4" />
        {submitting ? "Submitting Enquiry..." : "Submit Project Enquiry"}
      </button>
    </form>
  );
}
