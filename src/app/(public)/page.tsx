import React from "react";
import Link from "next/link";
import { ArrowUpRight, Monitor, Bot, Workflow, BarChart3 } from "lucide-react";
import { ScrollReveal } from "@/components/ui/MotionPrimitives";
import { HomeProblemExperience } from "@/components/public/HomeProblemExperience";
import {
  getPublicPortfolio,
  getPublicPricingPackages,
  getPublicServices,
} from "@/lib/data/repository";

export const dynamic = "force-dynamic";

function SystemBlueprint() {
  const steps = [
    { number: "01", title: "Capture", detail: "Website · calls · social", tag: "ENQUIRY" },
    { number: "02", title: "Understand", detail: "Context · intent · priority", tag: "INTELLIGENCE" },
    { number: "03", title: "Move work forward", detail: "People · systems · follow-up", tag: "ACTION" },
  ];

  return (
    <div className="za-system-visual" aria-label="A connected business workflow from enquiry to action">
      <div className="za-system-visual-topline">
        <span>ZA / SYSTEM BLUEPRINT</span>
        <span>FLOW 001—003</span>
      </div>
      <div className="za-system-flow">
        {steps.map((step, index) => (
          <div className={`za-system-node${index === 1 ? " is-featured" : ""}`} key={step.number}>
            <span className="za-system-node-number">{step.number}</span>
            <div className="za-system-node-copy">
              <strong>{step.title}</strong>
              <span>{step.detail}</span>
            </div>
            <span className="za-system-node-tag">{step.tag}</span>
          </div>
        ))}
      </div>
      <div className="za-system-visual-footer">
        <span><i /> HUMAN-APPROVED SYSTEMS</span>
        <span>DESIGNED TO FIT YOUR BUSINESS</span>
      </div>
      <span className="za-system-watermark" aria-hidden="true">ZA</span>
    </div>
  );
}

export default async function HomePage() {
  const [services, packages, portfolio] = await Promise.all([
    getPublicServices(),
    getPublicPricingPackages(),
    getPublicPortfolio(),
  ]);

  const capabilities = [
    { icon: Monitor, title: "Website Development", text: "Distinctive, fast and conversion-led digital experiences." },
    { icon: Bot, title: "AI Solutions", text: "Guardrailed assistants and practical enquiry automation." },
    { icon: Workflow, title: "Business Automation", text: "Connected workflows that remove repetitive operations." },
    { icon: BarChart3, title: "Digital Growth", text: "CRM, reporting and systems built around measurable activity." },
  ];

  return (
    <div className="za-home">
      <section className="za-hero">
        <div className="za-hero-grid">
          <ScrollReveal className="za-hero-copy">
            <p className="za-eyebrow">WEBSITES / AI / BUSINESS AUTOMATION</p>
            <h1>
              <span>Every business</span>
              <em>has friction.</em>
            </h1>
            <p className="za-hero-lede">
              We engineer the websites, AI systems and connected workflows that turn operational friction into forward motion.
            </p>
            <div className="za-hero-actions">
              <Link href="/contact" className="za-primary-action">
                Map the problem
                <ArrowUpRight />
              </Link>
              <Link href="/demos" className="za-secondary-action">
                Try interactive demos
              </Link>
            </div>
          </ScrollReveal>
          <SystemBlueprint />
        </div>

        <div className="za-capability-rail">
          {capabilities.map((item) => {
            const Icon = item.icon;
            return (
              <Link href="/services" key={item.title}>
                <Icon />
                <div>
                  <h2>{item.title}</h2>
                  <p>{item.text}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="za-problem">
        <div className="za-section-heading">
          <p>01 / Operational friction</p>
          <h2>
            Make complex work
            <em>human-readable.</em>
          </h2>
        </div>

        <HomeProblemExperience />
      </section>

      <section className="za-industry">
        <div className="za-industry-intro">
          <p>02 / Industry context</p>
          <h2>Designed around<br /><em>how you operate.</em></h2>
        </div>
        <div className="za-industry-list">
          {[
            ["Real Estate", "Listings, leads and site visits", "/demos?industry=real-estate#try-demo"],
            ["Healthcare", "Private intake and appointment administration", "/demos?industry=healthcare#try-demo"],
            ["Construction", "Scope, estimator and proposal workflows", "/demos?industry=construction#try-demo"],
            ["Retail & E-commerce", "Order requests and support follow-ups", "/demos?industry=ecommerce#try-demo"],
            ["Salon & Wellness", "Appointments, staff and retention", "/solutions"],
            ["Hospitality", "Menus, reservations and guest services", "/solutions"],
            ["Custom Business", "A system designed from your exact process", "/solutions"],
          ].map(([title, text, href], index) => (
            <Link href={href} key={title}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <h3>{title}</h3>
              <p>{text}</p>
              <ArrowUpRight />
            </Link>
          ))}
        </div>
      </section>

      <section className="za-services">
        <div className="za-section-heading">
          <p>03 / What we build</p>
          <h2>
            Digital experiences.
            <em>Intelligent systems.</em>
          </h2>
        </div>
        <div className="za-service-list">
          {services.length === 0 && <div className="border-y border-[#1B1718]/15 p-6 text-sm text-[#70666A]">Service catalog is not available right now. Explore the capability overview or try a sample dashboard.</div>}
          {services.map((service, index) => (
            <Link
              href={`/contact?service=${encodeURIComponent(service.name)}`}
              key={service.id}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              <h3>{service.name}</h3>
              <p>{service.tagline}</p>
              <ArrowUpRight />
            </Link>
          ))}
        </div>
      </section>

      <section className="za-process">
        <div className="za-process-heading">
          <p>04 / How we work</p>
          <h2>Five decisions.<br /><em>One clear system.</em></h2>
        </div>
        <div className="za-process-list">
          {[
            ["01", "Discover", "Understand the business, audience and operational pressure."],
            ["02", "Design", "Shape a memorable identity and logical customer journey."],
            ["03", "Build", "Engineer the platform in visible, usable milestones."],
            ["04", "Automate", "Connect CRM, scheduling, notifications and workflows."],
            ["05", "Improve", "Measure, refine and extend the system as the business grows."],
          ].map(([number, title, text]) => (
            <div key={number}>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="za-work">
        <div className="za-work-heading">
          <p>05 / Demonstrations</p>
          <h2>Work to examine.<br /><em>Not claims to admire.</em></h2>
          <Link href="/demos">Try industry dashboards <ArrowUpRight /></Link>
        </div>
        <div className="za-work-grid">
          {portfolio.length === 0 && <p className="col-span-full border-y border-[#1B1718]/15 p-6 text-sm text-[#70666A]">No published portfolio examples are available. The interactive sample dashboards are still available to explore.</p>}
          {portfolio.map((item, index) => (
            <article key={item.id}>
              <div className={`za-work-preview za-work-preview-${index + 1}`}>
                <div className="za-preview-topline">
                  <span>{item.industry}</span>
                  <span>Demonstration</span>
                </div>
                {index === 0 ? (
                  <div className="za-preview-clinic">
                    <aside>
                      <strong>Aurora</strong>
                      <span>Overview</span>
                      <span>Appointments</span>
                      <span>Enquiries</span>
                    </aside>
                    <div>
                      <p>Patient enquiries</p>
                      <div><b>24</b><b>18</b><b>6</b></div>
                    </div>
                  </div>
                ) : index === 1 ? (
                  <div className="za-preview-fashion">
                    <p>Velvet<br /><em>Atelier</em></p>
                    <div />
                  </div>
                ) : (
                  <div className="za-preview-automation">
                    <p>Nexus Operations</p>
                    <div><b>18</b><b>11</b><b>7</b></div>
                  </div>
                )}
              </div>
              <div className="za-work-caption">
                <p>{item.industry}</p>
                <h3>{item.title.replace(" (Demonstration Build)", "")}</h3>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="za-pricing">
        <div className="za-pricing-heading">
          <p>06 / Starting points</p>
          <h2>Scope first.<br /><em>Price clearly.</em></h2>
        </div>
        <div className="za-pricing-list">
          {packages.length === 0 && <Link href="/contact">
            <h3>Custom quote</h3><p>Scope-specific pricing; no public package estimates are currently available.</p><strong>On request</strong><ArrowUpRight />
          </Link>}
          {packages.map((pkg) => (
            <Link
              href={`/contact?package=${encodeURIComponent(pkg.tierCode)}&service=${encodeURIComponent(pkg.name + " Package")}`}
              key={pkg.id}
            >
              <h3>{pkg.name}</h3>
              <p>{pkg.tagline}</p>
              <strong>{pkg.startingPriceUsd === null ? "Custom" : `$${pkg.startingPriceUsd.toLocaleString("en-US")}`}</strong>
              <ArrowUpRight />
            </Link>
          ))}
        </div>
      </section>

      <section className="za-contact">
        <p>07 / Begin</p>
        <h2>What friction should<br /><em>move out of your way?</em></h2>
        <Link href="/contact">
          Start a conversation
          <ArrowUpRight />
        </Link>
      </section>
    </div>
  );
}
