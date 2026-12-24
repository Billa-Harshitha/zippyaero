import type { Metadata } from "next";
import { DM_Sans, Instrument_Serif, Manrope, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { MotionRoot } from "@/components/ui/MotionPrimitives";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-heading",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-editorial",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  icons: {
    icon: "/zippyaero-mark-light.svg",
  },
  title: {
    default: "Zippyaero 2.0 — AI-Assisted Digital Solutions & Web Engineering Agency",
    template: "%s | Zippyaero 2.0",
  },
  description:
    "Zippyaero builds high-performance websites, custom dashboards, CRM portals, reusable industry templates, and guardrailed AI workflow automations for Indian and global businesses.",
  keywords: [
    "digital solutions agency",
    "custom web applications",
    "business dashboards",
    "AI automation",
    "industry website templates",
    "Next.js agency India",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${manrope.variable} ${dmSans.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#f3efe6] text-[#171713] antialiased selection:bg-[#C8A46A]/35 selection:text-[#171713]">
        <MotionRoot>{children}</MotionRoot>
      </body>
    </html>
  );
}
