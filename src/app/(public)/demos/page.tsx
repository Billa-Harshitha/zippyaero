import type { Metadata } from "next";
import { IndustryDemoExperience } from "@/components/public/demo/IndustryDemoExperience";

export const metadata: Metadata = {
  title: "Interactive Industry Demos",
  description: "Try fictional, interactive real estate, healthcare, construction and e-commerce dashboards. Explore a complete workflow without signing in.",
};

export default function DemosPage() {
  return <IndustryDemoExperience />;
}
