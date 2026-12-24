import type {
  IndustryKey,
  PortfolioProject,
  PricingPackage,
  ServiceItem,
  WebsiteTemplate,
} from "@/types/domain";

export interface IndustrySolutionItem {
  key: IndustryKey;
  name: string;
  headline: string;
  painPoint: string;
  solutionSummary: string;
  recommendedFeatures: string[];
}

export const INDUSTRY_SOLUTIONS: IndustrySolutionItem[] = [
  {
    key: "fashion",
    name: "Fashion & Clothing",
    headline: "Editorial lookbooks & bespoke consultation funnels",
    painPoint: "Slow, template-cloned storefronts that dilute brand positioning.",
    solutionSummary:
      "Fast-loading visual showcases with collection filtering, size/fit guides, and custom order enquiries.",
    recommendedFeatures: ["Lookbook grid", "Collection filters", "Wholesale/custom quote form"],
  },
  {
    key: "restaurants",
    name: "Restaurants & Cafés",
    headline: "Appetite-first digital menus & catering enquiry portals",
    painPoint: "Unreadable PDF menus on mobile and missed private event bookings.",
    solutionSummary:
      "Mobile-first digital menus, seasonal specials, location hours, and structured reservation/catering enquiries.",
    recommendedFeatures: ["Categorized menu", "Dietary tags", "Table & catering enquiry"],
  },
  {
    key: "salons",
    name: "Salons & Beauty",
    headline: "Treatment catalogs & consultation scheduling flows",
    painPoint: "Fragmented DM enquiries and unclear service tier pricing.",
    solutionSummary:
      "Refined service menus, specialist spotlights, bridal/package enquiries, and automated email confirmations.",
    recommendedFeatures: ["Service & pricing menu", "Specialist cards", "Consultation booking form"],
  },
  {
    key: "real_estate",
    name: "Real Estate",
    headline: "Property showcases & qualified buyer lead capture",
    painPoint: "Low-intent enquiries without budget, timeline, or location filtering.",
    solutionSummary:
      "Project galleries, floorplan downloads, neighborhood highlights, and CRM-routed site-visit requests.",
    recommendedFeatures: ["Property filters", "Amenity matrix", "Qualified viewing CRM form"],
  },
  {
    key: "healthcare",
    name: "Healthcare & Clinics",
    headline: "Accessible, trust-centered clinic portals & intake forms",
    painPoint: "Confusing department navigation and poor mobile accessibility.",
    solutionSummary:
      "WCAG-conscious doctor directories, specialty pages, patient FAQs, and privacy-first enquiry intake.",
    recommendedFeatures: ["Department directory", "Doctor profiles", "Consent-backed enquiry"],
  },
  {
    key: "education",
    name: "Education & Institutes",
    headline: "Course catalogs & structured admission enquiries",
    painPoint: "Outdated brochures and untracked counselor follow-ups.",
    solutionSummary:
      "Program curricula, batch schedules, parent FAQs, and CRM lead pipelines for admissions teams.",
    recommendedFeatures: ["Program syllabus tabs", "Admission timeline", "Counselor CRM routing"],
  },
  {
    key: "fitness",
    name: "Gyms & Fitness",
    headline: "Program schedules, trainer showcases & trial pass capture",
    painPoint: "Static flyers failing to convert local search visitors.",
    solutionSummary:
      "High-energy dark UI, membership tier comparisons (display only), class schedules, and trial pass forms.",
    recommendedFeatures: ["Plan comparison", "Class timetable", "Trial consultation CTA"],
  },
  {
    key: "hotels",
    name: "Hotels & Hospitality",
    headline: "Direct-enquiry room showcases & event venue briefs",
    painPoint: "Over-reliance on third-party aggregators for corporate/event stays.",
    solutionSummary:
      "Atmospheric room galleries, amenity highlights, banquet enquiry forms, and multilingual-ready layout.",
    recommendedFeatures: ["Room categories", "Event venue specs", "Corporate stay enquiry"],
  },
  {
    key: "retail",
    name: "Retail Stores",
    headline: "Digital product showcases & multi-branch store locators",
    painPoint: "Customers unable to browse local inventory categories before visiting.",
    solutionSummary:
      "Fast searchable product catalogs, brand story sections, and bulk/B2B quotation forms.",
    recommendedFeatures: ["Category catalog", "Store locator", "Bulk enquiry capture"],
  },
  {
    key: "professional_services",
    name: "Professional Services",
    headline: "Authority websites for consultants, CAs, legal & B2B teams",
    painPoint: "Generic brochure sites that fail to qualify high-value retainers.",
    solutionSummary:
      "Structured practice areas, case architecture, executive bios, and automated discovery qualification.",
    recommendedFeatures: ["Practice areas", "Case blueprints", "Discovery intake CRM"],
  },
  {
    key: "pharmacies",
    name: "Pharmacies",
    headline: "Clear store visibility, health categories & supply enquiries",
    painPoint: "Customers unsure of operating hours, specialties, or clinic partnerships.",
    solutionSummary:
      "Clean, accessible pharmacy storefront info, wellness category highlights, and B2B/clinic enquiry forms.",
    recommendedFeatures: ["Category overview", "Hours & emergency info", "Partner enquiry form"],
  },
  {
    key: "spa_wellness",
    name: "Spa & Wellness",
    headline: "Treatment menus and thoughtful appointment journeys",
    painPoint: "Wellness businesses lose bookings across scattered calls and messages.",
    solutionSummary:
      "Service discovery, therapist schedules, appointment requests and client follow-up workflows.",
    recommendedFeatures: ["Treatment catalogue", "Therapy schedules", "Booking enquiries", "Customer history"],
  },
  {
    key: "manufacturing",
    name: "Manufacturing",
    headline: "Product capability and qualified industrial enquiries",
    painPoint: "Complex product information is difficult for buyers to evaluate.",
    solutionSummary:
      "Capability-led websites, specification records, product categories and structured sales enquiries.",
    recommendedFeatures: ["Product catalogue", "Specification pages", "Distributor enquiries", "RFQ workflow"],
  },
  {
    key: "distribution",
    name: "Distribution & Wholesale",
    headline: "Account-led ordering and territory visibility",
    painPoint: "Wholesale teams manage stock, accounts and order questions in disconnected channels.",
    solutionSummary:
      "Account portals, product lists, availability updates and structured order enquiries.",
    recommendedFeatures: ["Account catalogue", "Availability status", "Order enquiries", "Territory CRM"],
  },
  {
    key: "travel",
    name: "Travel & Tourism",
    headline: "Itinerary-rich discovery and qualified trip enquiries",
    painPoint: "Generic pages do not capture dates, preferences or trip intent.",
    solutionSummary:
      "Destination content, itinerary packages, preference intake and travel consultant follow-up.",
    recommendedFeatures: ["Trip packages", "Itinerary builder", "Preference intake", "Follow-up CRM"],
  },
  {
    key: "automotive",
    name: "Automotive Services",
    headline: "Service menus and appointment-ready customer journeys",
    painPoint: "Service enquiries arrive without vehicle, timing or requirement context.",
    solutionSummary:
      "Service catalogues, vehicle intake, booking requests and customer follow-up workflows.",
    recommendedFeatures: ["Service menu", "Vehicle intake", "Appointment requests", "Service reminders"],
  },
  {
    key: "other",
    name: "Other Business",
    headline: "A configurable system for an operating model we have not pre-shaped",
    painPoint: "The wrong template forces a business to bend its process around software.",
    solutionSummary:
      "Modular discovery, custom fields and configurable workflows built around the actual organization.",
    recommendedFeatures: ["Discovery workshop", "Custom fields", "Workflow modules", "Integrations"],
  },
];

export const SEED_SERVICES: ServiceItem[] = [
  {
    id: "srv-web-dev",
    slug: "custom-websites",
    name: "Website Design & Development",
    category: "web_development",
    tagline: "Conversion-engineered, dark-cinematic websites built for speed and clarity.",
    description:
      "Responsive Next.js websites tailored to your brand identity, engineered for Core Web Vitals, accessibility, and clean lead capture.",
    deliverables: [
      "Custom UI/UX layout across desktop, tablet & mobile",
      "Technical SEO metadata, semantic HTML & sitemap",
      "Spam-protected enquiry & quote forms",
      "Accessibility & reduced-motion compliance",
    ],
    idealFor: "Businesses upgrading credibility and inbound conversion",
    isActive: true,
    sortOrder: 1,
  },
  {
    id: "srv-web-apps",
    slug: "web-application-development",
    name: "Web Application Development",
    category: "web_apps",
    tagline: "Full-stack portals and multi-role SaaS foundations backed by PostgreSQL.",
    description:
      "Modular full-stack web applications featuring role-based access control, Row Level Security, private file storage, and audit trails.",
    deliverables: [
      "Next.js App Router + TypeScript architecture",
      "PostgreSQL schema & Row Level Security policies",
      "Authentication, session security & RBAC",
      "Automated validation & security tests",
    ],
    idealFor: "Organizations launching customer portals or internal web software",
    isActive: true,
    sortOrder: 2,
  },
  {
    id: "srv-dashboards",
    slug: "custom-business-dashboards",
    name: "Custom Business Dashboards",
    category: "dashboards",
    tagline: "Unified CRM, project tracking, and operational visibility without spreadsheet chaos.",
    description:
      "Role-aware dashboards for leadership, operations staff, and clients—centralizing leads, tasks, milestones, and support.",
    deliverables: [
      "Super Admin, Admin, Staff & Client views",
      "CRM pipeline, notes & conversion workflows",
      "Milestone, task & ticket tracking",
      "Exportable audit & activity logs",
    ],
    idealFor: "Service teams replacing scattered trackers and manual reporting",
    isActive: true,
    sortOrder: 3,
  },
  {
    id: "srv-ai-automation",
    slug: "ai-chatbots-automation",
    name: "AI Chatbots, Agents & Automation",
    category: "ai_automation",
    tagline: "Guardrailed AI assistants and n8n workflows that accelerate response times.",
    description:
      "Modular AI enquiry triage, support drafting, and n8n workflow orchestration with strict credential isolation and human approval gates.",
    deliverables: [
      "Enquiry qualification & FAQ assistant",
      "n8n webhook & notification pipelines",
      "Duplicate-safe idempotent event processing",
      "Zero client-side API key exposure",
    ],
    idealFor: "Teams automating repetitive lead intake and customer updates",
    isActive: true,
    sortOrder: 4,
  },
  {
    id: "srv-templates",
    slug: "industry-website-templates",
    name: "Industry Website Factory",
    category: "templates",
    tagline: "Configurable, versioned industry templates launched rapidly without code duplication.",
    description:
      "Reusable industry foundations across 11 verticals driven by shared design tokens, configurable themes, and clean content schemas.",
    deliverables: [
      "Industry-tailored layout presets",
      "Theme token & typography customization",
      "Versioned template configuration management",
      "Easy upgrade path to custom modules",
    ],
    idealFor: "SMBs wanting premium design quality on predictable timelines",
    isActive: true,
    sortOrder: 5,
  },
  {
    id: "srv-maintenance",
    slug: "website-maintenance-support",
    name: "Website Maintenance & Support",
    category: "maintenance",
    tagline: "Continuous dependency updates, monitoring, and structured ticket support.",
    description:
      "Post-launch operational stewardship covering security patches, performance checks, content updates, and portal support tickets.",
    deliverables: [
      "Scheduled dependency & security reviews",
      "Core Web Vitals & uptime monitoring",
      "Dedicated support ticket portal",
      "Structured change-request handling",
    ],
    idealFor: "Businesses requiring reliable post-launch engineering support",
    isActive: true,
    sortOrder: 6,
  },
];

export const SEED_PRICING_PACKAGES: PricingPackage[] = [
  {
    id: "pkg-basic",
    slug: "basic-launch",
    tierCode: "basic",
    name: "Basic",
    tagline: "Clean, high-speed launch built on an industry-ready foundation.",
    startingPriceInr: 18000,
    startingPriceUsd: 299,
    billingLabel: "Starting Estimate (One-Time)",
    features: [
      "Up to 5 responsive pages (Desktop, Tablet, Mobile)",
      "Industry template customization & brand tokens",
      "Spam-protected contact & quote enquiry form",
      "On-page SEO metadata & accessibility baseline",
      "Email notification routing on new leads",
    ],
    isHighlighted: false,
    isActive: true,
    sortOrder: 1,
    updatedAt: "2026-12-13T00:00:00.000Z",
  },
  {
    id: "pkg-standard",
    slug: "standard-growth",
    tierCode: "standard",
    name: "Standard",
    tagline: "Custom agency website with CRM lead pipeline and editable catalog.",
    startingPriceInr: 45000,
    startingPriceUsd: 799,
    billingLabel: "Starting Estimate (One-Time)",
    features: [
      "Custom UI/UX architecture & original SVG visuals",
      "Up to 12 pages + portfolio case studies",
      "Integrated CRM lead lifecycle & admin view",
      "n8n lead alert & follow-up reminder setup",
      "Performance, Lighthouse & mobile QA",
    ],
    isHighlighted: true,
    isActive: true,
    sortOrder: 2,
    updatedAt: "2026-12-13T00:00:00.000Z",
  },
  {
    id: "pkg-premium",
    slug: "premium-platform",
    tierCode: "premium",
    name: "Premium",
    tagline: "Full-stack web app, role-based customer portal, and AI automation.",
    startingPriceInr: 95000,
    startingPriceUsd: 1800,
    billingLabel: "Starting Estimate (One-Time)",
    features: [
      "Custom web application & private Customer Portal",
      "Super Admin, Admin, Staff & Customer RBAC",
      "PostgreSQL + Row Level Security isolation",
      "AI enquiry assistant & modular n8n workflows",
      "Milestone tracking, private files & support tickets",
    ],
    isHighlighted: false,
    isActive: true,
    sortOrder: 3,
    updatedAt: "2026-12-13T00:00:00.000Z",
  },
  {
    id: "pkg-custom",
    slug: "custom-enterprise",
    tierCode: "custom",
    name: "Custom",
    tagline: "Tailored digital transformation, multi-system APIs & ongoing retainers.",
    startingPriceInr: null,
    startingPriceUsd: null,
    billingLabel: "Custom Scope Quotation",
    features: [
      "Custom software, dashboards & internal tools",
      "API integrations & guardrailed AI agents",
      "Monthly maintenance & support retainer options",
      "Architecture discovery & security threat review",
      "Commercial terms arranged independently",
    ],
    isHighlighted: false,
    isActive: true,
    sortOrder: 4,
    updatedAt: "2026-12-13T00:00:00.000Z",
  },
];

export const SEED_PORTFOLIO: PortfolioProject[] = [
  {
    id: "demo-aurora-clinic",
    slug: "demo-aurora-clinic-portal",
    title: "Aurora Care — Clinic Enquiry & Patient Portal (Demonstration Build)",
    industry: "Healthcare",
    isDemonstration: true,
    summary:
      "Demonstration architecture illustrating how medical clinics replace scattered phone/DM enquiries with role-isolated intake and support portals.",
    problemMd:
      "Clinics frequently lose patient enquiries across phone logs and messaging apps with zero auditability or status visibility.",
    architectureMd:
      "Built on Next.js App Router + PostgreSQL RLS separating public department info from private client ticket threads and signed document exchange.",
    outcomeMd:
      "Demonstration reference blueprint showcasing accessible forms, keyboard navigation, and zero public exposure of private files.",
    techStack: ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL", "RLS"],
    isPublished: true,
  },
  {
    id: "demo-velvet-atelier",
    slug: "demo-velvet-atelier-lookbook",
    title: "Velvet Atelier — Fashion Showcase & Quote Intake (Demonstration Build)",
    industry: "Fashion & Clothing",
    isDemonstration: true,
    summary:
      "Demonstration lookbook template built on the Website Factory engine for boutique fashion houses handling custom styling enquiries.",
    problemMd:
      "Editorial fashion sites often ship heavy unoptimized assets that stutter on mid-range mobile devices.",
    architectureMd:
      "Configured via Website Factory theme tokens, responsive CSS grid layouts, reduced-motion transitions, and structured consultation capture.",
    outcomeMd:
      "Demonstration build proving rapid vertical theming from a single shared component foundation.",
    techStack: ["Next.js", "Framer Motion", "Website Factory", "Zod"],
    isPublished: true,
  },
  {
    id: "demo-nexus-ops",
    slug: "demo-nexus-ops-automation",
    title: "Nexus Ops — AI Enquiry Triage & CRM Sync (Demonstration Build)",
    industry: "Professional Services",
    isDemonstration: true,
    summary:
      "Demonstration automation blueprint showing how inbound agency enquiries are validated, deduplicated, and routed via n8n webhooks.",
    problemMd:
      "Service teams waste hours sorting incomplete enquiries and manually logging follow-up reminders.",
    architectureMd:
      "Zod-validated server endpoints emit signed, idempotent webhook payloads into n8n while keeping human approval mandatory for conversions.",
    outcomeMd:
      "Demonstration architecture validating zero secret exposure and reliable retryable event tracking.",
    techStack: ["n8n", "Webhooks", "TypeScript", "Supabase"],
    isPublished: true,
  },
];

export const SEED_TEMPLATES: WebsiteTemplate[] = [
  {
    id: "tpl-fashion-1",
    slug: "atelier-fashion-v1",
    name: "Atelier Editorial",
    industry: "fashion",
    version: "1.0.0",
    description:
      "High-contrast editorial lookbook for fashion labels, boutiques, and bespoke tailoring studios.",
    defaultTheme: {
      primary: "#D946EF",
      accent: "#43E8F5",
      surface: "#0B0F1A",
      headingFont: "Space Grotesk",
    },
    defaultSections: ["Hero Showcase", "Seasonal Collections", "Craftsmanship Story", "Custom Quote CTA", "FAQ"],
    status: "ready",
  },
  {
    id: "tpl-restaurants-1",
    slug: "bistro-hospitality-v1",
    name: "Bistro & Café Reserve",
    industry: "restaurants",
    version: "1.0.0",
    description:
      "Atmospheric dark hospitality layout featuring mobile-first menus, chef notes, and private catering enquiries.",
    defaultTheme: {
      primary: "#F59E0B",
      accent: "#38BDF8",
      surface: "#0F1118",
      headingFont: "Space Grotesk",
    },
    defaultSections: ["Hero Ambience", "Signature Menu", "Private Events", "Hours & Location", "Enquiry Form"],
    status: "ready",
  },
  {
    id: "tpl-salons-1",
    slug: "lumiere-salon-v1",
    name: "Lumière Beauty Studio",
    industry: "salons",
    version: "1.0.0",
    description:
      "Refined treatment menu, bridal package highlights, and specialist consultation booking template.",
    defaultTheme: {
      primary: "#EC4899",
      accent: "#A78BFA",
      surface: "#0D0B16",
      headingFont: "Space Grotesk",
    },
    defaultSections: ["Hero Glow", "Treatment Catalog", "Bridal Packages", "Specialists", "Consultation CTA"],
    status: "ready",
  },
  {
    id: "tpl-realestate-1",
    slug: "horizon-realty-v1",
    name: "Horizon Realty",
    industry: "real_estate",
    version: "1.0.0",
    description:
      "Architectural property showcase with specification cards, neighborhood highlights, and site-visit qualification.",
    defaultTheme: {
      primary: "#8B5CF6",
      accent: "#43E8F5",
      surface: "#070910",
      headingFont: "Space Grotesk",
    },
    defaultSections: ["Hero Property", "Featured Listings", "Amenities Grid", "Viewing Intake", "FAQ"],
    status: "ready",
  },
  {
    id: "tpl-healthcare-1",
    slug: "medcore-clinic-v1",
    name: "MedCore Clinic",
    industry: "healthcare",
    version: "1.0.0",
    description:
      "Accessible healthcare and pharmacy foundation built for patient trust, clear departments, and appointment requests.",
    defaultTheme: {
      primary: "#14B8A6",
      accent: "#60A5FA",
      surface: "#08121A",
      headingFont: "Space Grotesk",
    },
    defaultSections: ["Hero Care", "Specialties", "Practitioners", "Patient Info & Hours", "Enquiry Intake"],
    status: "ready",
  },
  {
    id: "tpl-services-1",
    slug: "apex-advisory-v1",
    name: "Apex Advisory",
    industry: "professional_services",
    version: "1.0.0",
    description:
      "Executive B2B layout for consulting, legal, accounting, education, fitness, retail, and hospitality teams.",
    defaultTheme: {
      primary: "#6366F1",
      accent: "#22D3EE",
      surface: "#090D18",
      headingFont: "Space Grotesk",
    },
    defaultSections: ["Executive Hero", "Core Capabilities", "Engagement Process", "Case Blueprints", "Quote CTA"],
    status: "ready",
  },
  {
    id: "tpl-ai-saas-1",
    slug: "nimbus-ai-v1",
    name: "Nimbus AI",
    industry: "ai_saas",
    version: "1.0.0",
    description:
      "A product-led SaaS launch system with a live workflow demo, feature narrative, use cases, trust signals, and plan comparison.",
    defaultTheme: { primary: "#7C3AED", accent: "#22D3EE", surface: "#090A12", headingFont: "Manrope" },
    defaultSections: ["Product Demo Hero", "Workflow Visualization", "Feature Narrative", "Use Cases", "Plan Comparison", "FAQ"],
    status: "ready",
  },
  {
    id: "tpl-agency-1",
    slug: "noir-creative-v1",
    name: "NOIR / Creative",
    industry: "creative_agency",
    version: "1.0.0",
    description:
      "An editorial agency system built around large statements, selected work, disciplines, and a highly memorable contact close.",
    defaultTheme: { primary: "#F8FAFC", accent: "#A78BFA", surface: "#111116", headingFont: "Instrument Serif" },
    defaultSections: ["Manifesto Hero", "Selected Work", "Disciplines", "Studio Notes", "Project Enquiry"],
    status: "ready",
  },
  {
    id: "tpl-portfolio-1",
    slug: "folio-direction-v1",
    name: "Folio / Direction",
    industry: "portfolio",
    version: "1.0.0",
    description:
      "A disciplined personal portfolio for designers and developers with editorial case studies, process notes, and availability.",
    defaultTheme: { primary: "#C4B5FD", accent: "#67E8F9", surface: "#0C0D10", headingFont: "Instrument Serif" },
    defaultSections: ["Identity Hero", "Selected Projects", "Process", "About", "Availability"],
    status: "ready",
  },
  {
    id: "tpl-ecommerce-1",
    slug: "maison-commerce-v1",
    name: "Maison Commerce",
    industry: "ecommerce",
    version: "1.0.0",
    description:
      "A premium collection storefront with editorial campaigns, category discovery, product detail modules, and enquiry-ready commerce.",
    defaultTheme: { primary: "#E11D48", accent: "#F59E0B", surface: "#100E0D", headingFont: "Manrope" },
    defaultSections: ["Campaign Hero", "Collections", "Product Grid", "Brand Story", "Store Enquiry"],
    status: "ready",
  },
  {
    id: "tpl-education-1",
    slug: "lumen-learning-v1",
    name: "Lumen Learning",
    industry: "education",
    version: "1.0.0",
    description:
      "A warm, structured learning portal with course discovery, instructor profiles, curriculum, outcomes, and admissions intake.",
    defaultTheme: { primary: "#2563EB", accent: "#FBBF24", surface: "#0B1324", headingFont: "Manrope" },
    defaultSections: ["Course Discovery Hero", "Programme Cards", "Learning Outcomes", "Instructors", "Admissions"],
    status: "ready",
  },
  {
    id: "tpl-construction-1",
    slug: "axis-architecture-v1",
    name: "AXIS / Architecture",
    industry: "construction",
    version: "1.0.0",
    description:
      "A restrained architectural and construction portfolio with project indexes, technical capability, process, and tender enquiries.",
    defaultTheme: { primary: "#CBD5E1", accent: "#38BDF8", surface: "#111318", headingFont: "Manrope" },
    defaultSections: ["Project Index Hero", "Featured Builds", "Services", "Technical Process", "Tender Enquiry"],
    status: "ready",
  },
];

export const FAQS = [
  {
    q: "How are payments handled for Zippyaero projects?",
    a: "All project fees, proposals, and maintenance retainers are arranged independently outside this website. This platform displays transparent starting package estimates and lets you request a custom quote without online checkout or card collection.",
  },
  {
    q: "Can I track my project progress after onboarding?",
    a: "Yes. Every onboarded client receives private Customer Portal access to view project milestones, task progress, shared deliverables, and support ticket threads.",
  },
  {
    q: "Are the portfolio case studies real client projects?",
    a: "All current portfolio entries are clearly labelled Demonstration Builds created to illustrate our architecture and security engineering standards. Real client case studies are published only after explicit written client approval.",
  },
  {
    q: "How does the Industry Website Factory work?",
    a: "Instead of rebuilding basic components from scratch for each SMB, we maintain versioned, configurable template foundations across 11 industries—allowing custom branding, colors, typography, and layouts while keeping maintenance clean.",
  },
  {
    q: "Are AI features mandatory or always running?",
    a: "No. AI integrations are modular and disabled by default unless explicitly configured with authorized server-side credentials. A safe deterministic rule-based assistant handles basic enquiry guidance locally with zero paid API dependency.",
  },
];

export const HELP_ARTICLES = [
  {
    slug: "getting-started-client-portal",
    category: "Customer Portal",
    title: "Getting Started with Your Private Customer Portal",
    summary: "How to register, verify your business workspace, and track active project milestones.",
    steps: [
      "Create an account via /register or sign in with credentials issued during onboarding.",
      "Open /portal to view active projects assigned to your business.",
      "Review milestones marked Ready for Review and submit approval or revision feedback.",
      "Download shared files safely via short-lived authorized links.",
    ],
  },
  {
    slug: "submitting-project-enquiry",
    category: "Enquiries & Quotes",
    title: "How to Submit a Custom Project or Template Quote",
    summary: "What details help our team prepare an accurate technical scope and timeline.",
    steps: [
      "Visit /contact or click Request Quote on any Pricing package.",
      "Provide your industry, desired service, approximate timeline, and key goals.",
      "Review and accept the data processing consent checkbox.",
      "Receive a confirmation reference while our team reviews your brief in the CRM.",
    ],
  },
  {
    slug: "support-tickets-and-revisions",
    category: "Support & Maintenance",
    title: "Raising Support Tickets & Maintenance Requests",
    summary: "Using structured support threads for bugs, updates, and ongoing care.",
    steps: [
      "Navigate to /portal and open the Support Tickets tab.",
      "Select the relevant project, priority, and category (Bug, Change Request, Maintenance).",
      "Track responses from assigned engineers directly inside the ticket thread.",
    ],
  },
  {
    slug: "security-and-data-privacy",
    category: "Security & Privacy",
    title: "How Zippyaero Protects Project Files & Business Data",
    summary: "Overview of Row Level Security, private storage, and role isolation.",
    steps: [
      "Every customer business is isolated via PostgreSQL Row Level Security policies.",
      "Project files live in private object storage and are never exposed via permanent public URLs.",
      "Role elevations to Admin or Staff can only be granted by a Super Admin and are recorded in audit logs.",
    ],
  },
];
