import type { Metadata } from "next";
import { IndustryDemoExperience } from "@/components/public/demo/IndustryDemoExperience";
import { isDemoIndustry } from "@/lib/demo/industry-workflows";

export const metadata: Metadata = {
  title: "Interactive Industry Demos",
  description: "Try fictional, interactive real estate, healthcare, construction and e-commerce dashboards. Explore a complete workflow without signing in.",
};

export default async function DemosPage({ searchParams }: { searchParams: Promise<{ industry?: string | string[] }> }) {
  const { industry } = await searchParams;
  return <IndustryDemoExperience initialIndustry={isDemoIndustry(industry) ? industry : "real-estate"} />;
}
