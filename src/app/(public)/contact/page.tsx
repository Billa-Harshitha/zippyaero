import React from "react";
import Link from "next/link";
import { ContactEnquiryForm } from "@/components/forms/ContactEnquiryForm";
import { ShieldCheck, Clock, MailCheck } from "lucide-react";
import { PublicPageHero } from "@/components/public/PublicPageShell";
import { isSupabaseAdminConfigured } from "@/lib/supabase/server-env";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Contact & Request Quote",
  description:
    "Submit a custom project, industry template, or AI automation enquiry to Zippyaero.",
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; package?: string; industry?: string }>;
}) {
  const turnstileConfigured = Boolean(process.env.TURNSTILE_SECRET_KEY?.trim()) === Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim());
  const intakeAvailable = process.env.NODE_ENV !== "production" || (isSupabaseAdminConfigured() && turnstileConfigured);

  if (!intakeAvailable) {
    return (
      <div className="public-content">
        <PublicPageHero
          variant="editorial"
          eyebrow="Project intake / unavailable"
          title={<>A considered start, when intake is ready.</>}
          description="Live project enquiries are not enabled on this deployment. Please do not send personal, customer or project information here."
          primaryHref="/demos"
          primaryLabel="Explore interactive demos"
          secondaryHref="/services"
          secondaryLabel="See capabilities"
        />
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start gap-5 rounded-2xl border border-[#C8A46A]/60 bg-[#FBF8F1] p-6 sm:flex-row sm:p-10">
            <div className="rounded-xl bg-[#4A1025] p-3 text-[#F8F2E8]"><ShieldCheck className="h-7 w-7" aria-hidden="true" /></div>
            <div>
              <p className="font-mono-tech text-xs font-semibold uppercase tracking-[0.16em] text-[#6F1D3B]">Private by design</p>
              <h2 className="mt-3 font-heading text-2xl font-semibold sm:text-3xl">The enquiry form is currently unavailable.</h2>
              <p className="mt-3 max-w-2xl text-sm leading-7">We are not accepting submissions on this deployment. You can still explore how a ZIPPYAERO dashboard works using fictional sample data. No information is collected in those demos.</p>
              <Link href="/demos" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[#4A1025] px-5 py-2.5 text-sm font-semibold !text-[#F8F2E8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8F7042]">Try a sample dashboard</Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const params = await searchParams;
  const source = params.package ? "custom_quote" : params.service ? "service_enquiry" : "website_contact";

  return (
    <div className="public-content">
      <PublicPageHero
        variant="editorial"
        eyebrow="Project intake"
        title={<>Start with a precise scope, not a sales call script.</>}
        description="Tell us what you are building. Every submission is validated and stored for a structured technical review—never sold or shared with third parties."
        secondaryHref="/pricing"
        secondaryLabel="Review package estimates"
      />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="grid gap-10 lg:grid-cols-12 items-start">
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-4 pt-2">
            <div className="border-t border-[#1B1718] py-5 flex items-start gap-4">
              <Clock className="h-5 w-5 shrink-0 text-[#6F1D3B] mt-0.5" />
              <div>
                <h2 className="font-heading text-sm font-semibold text-[#EAF1FF]">
                  Structured Scope Review
                </h2>
                <p className="text-xs text-[#A1AAB8] mt-1">
                  We map your goals to milestones, timeline, and recommended architecture before
                  any commitment.
                </p>
              </div>
            </div>

            <div className="border-t border-[#1B1718]/15 py-5 flex items-start gap-4">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#C8A46A] mt-0.5" />
              <div>
                <h2 className="font-heading text-sm font-semibold text-[#EAF1FF]">
                  Consent-First Data Handling
                </h2>
                <p className="text-xs text-[#A1AAB8] mt-1">
                  Enquiry forms include anti-spam protection and explicit data-processing consent.
                </p>
              </div>
            </div>

            <div className="border-y border-[#1B1718]/15 py-5 flex items-start gap-4">
              <MailCheck className="h-5 w-5 shrink-0 text-[#6F1D3B] mt-0.5" />
              <div>
                <h2 className="font-heading text-sm font-semibold text-[#EAF1FF]">
                  No Online Payment Required
                </h2>
                <p className="text-xs text-[#A1AAB8] mt-1">
                  No cards, UPI, or checkout steps occur on this website. Commercial agreements are
                  handled independently.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <ContactEnquiryForm
            defaultService={params.service || "Website Design & Development"}
            defaultPackage={params.package || ""}
            defaultIndustry={params.industry || "general"}
            source={source}
          />
        </div>
      </div>
      </div>
    </div>
  );
}
