"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Footer, Header } from "@/components";
import { BackLink, Badge, buttonStyles, Icon } from "@/components/ui";
import { getStateById } from "@/data/india";
import { usePlaceNames } from "@/hooks/usePlaceNames";
import { Link } from "@/i18n/navigation";
import { reveal } from "@/lib/motion";
import type { Scheme } from "@/types";

interface SchemePageProps {
  scheme: Scheme;
  successors: { id: string; name: string }[];
}

const label = "text-xs font-medium text-text-muted";
const aside = "p-4 sm:px-5";
const row = "p-4 sm:p-5";
const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

export function SchemePage({ scheme, successors }: SchemePageProps) {
  const t = useTranslations("Schemes");
  const td = useTranslations("SchemeDetail");
  const { stateName } = usePlaceNames();
  const reduceMotion = useReducedMotion();

  const place = scheme.stateId ? td("governmentOf", { state: stateName(scheme.stateId) }) : t("centralGovernment");
  const stateEn = scheme.stateId ? getStateById(scheme.stateId)?.name : undefined;
  const subline = [stateEn, scheme.stateId && stateName(scheme.stateId)].some((n) => n && scheme.ministry?.includes(n)) ? scheme.ministry : [place, scheme.ministry].filter(Boolean).join(", ");
  const applyUrl = scheme.application.find((a) => a.url)?.url;
  const launched = scheme.launchDate || scheme.launchYear;
  const glance = [
    { label: td("level"), value: place },
    { label: td("implementedBy"), value: scheme.ministry || scheme.government },
    ...(launched ? [{ label: td("launched"), value: String(launched) }] : []),
  ];
  const successorStatus = scheme.status === "merged" || scheme.status === "replaced" || scheme.status === "renamed" ? scheme.status : null;

  return (
    <div className="min-h-screen bg-bg-primary">
      <Header breadcrumbs={[{ label: t("breadcrumb"), href: "/schemes" }, { label: scheme.name, href: `/schemes/${scheme.id}` }]} />
      <main id="main" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6">
          <BackLink href="/schemes" label={td("allSchemes")} />
        </div>
        <motion.section {...reveal(reduceMotion)} className="mb-6 flex flex-col gap-4 sm:mb-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <h1 className="text-display mb-2 break-words text-text-primary sm:mb-3">{scheme.name}</h1>
            <p className="text-base text-text-tertiary sm:text-lg">
              <Badge variant={scheme.status === "active" ? "accent" : "neutral"} className="mr-2 align-middle">
                {t(`statuses.${scheme.status}`)}
              </Badge>
              {subline}
            </p>
            {scheme.aliases && scheme.aliases.length > 0 && (
              <p className="mt-2 text-sm text-text-muted">{td("alsoKnownAs", { aliases: scheme.aliases.join(", ") })}</p>
            )}
            {successorStatus && successors.length > 0 && (
              <p className="mt-2 text-sm text-text-secondary">
                {td(`successor.${successorStatus}`)}{" "}
                {successors.map((s, i) => (
                  <span key={s.id}>
                    {i > 0 && ", "}
                    <Link href={`/schemes/${s.id}`} className="font-medium text-accent-primary hover:underline">
                      {s.name}
                    </Link>
                  </span>
                ))}
              </p>
            )}
            {scheme.statusNote && <p className="mt-1 text-sm text-text-muted">{scheme.statusNote}</p>}
          </div>
          {applyUrl && (
            <div className="flex shrink-0 items-center gap-1">
              <a href={applyUrl} {...ext} className={buttonStyles({ variant: "primary", className: "w-full sm:w-auto" })}>
                {td("apply")}
                <Icon name="external" size={14} />
              </a>
            </div>
          )}
        </motion.section>

        <div className="mb-12 grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
          <motion.aside {...reveal(reduceMotion, 0.04)} className="order-2 space-y-4 lg:order-none">
            <dl className="card divide-y divide-border-light">
              {glance.map((g) => (
                <div key={g.label} className={aside}>
                  <dt className={label}>{g.label}</dt>
                  <dd className="mt-1 text-sm text-text-primary">{g.value}</dd>
                </div>
              ))}
            </dl>

            <div className="card divide-y divide-border-light">
              <div className={aside}>
                <h2 className={label}>{td("officialLinks")}</h2>
                <ul className="mt-2 space-y-1.5">
                  {scheme.officialUrls.map((link, i) => (
                    <li key={link}>
                      <a href={link} {...ext} className="inline-flex items-center gap-1 text-sm font-medium text-accent-primary hover:underline">
                        {td("officialWebsite")}
                        {i > 0 && ` ${i + 1}`}
                        <Icon name="external" size={14} />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <div className={aside}>
                <h2 className={label}>{td("sources")}</h2>
                <ul className="mt-2 space-y-2">
                  {scheme.sources.map((source) => (
                    <li key={source.url}>
                      <a href={source.url} {...ext} className="text-sm text-text-secondary hover:text-accent-primary">
                        {source.title}
                      </a>
                      <p className="text-xs text-text-muted">{td("checked", { date: source.accessed })}</p>
                    </li>
                  ))}
                </ul>
                {!scheme.verified && <p className="mt-3 text-xs text-text-muted">{td("unverified")}</p>}
              </div>
            </div>
          </motion.aside>

          <motion.div {...reveal(reduceMotion, 0.08)} className="order-1 min-w-0 space-y-8 sm:space-y-10 lg:order-none lg:col-span-2">
            <Section title={td("about")}>
              <p className="text-base leading-relaxed text-text-secondary sm:text-lg">{scheme.objectives}</p>
            </Section>

            <Section title={td("benefits")}>
              <ul className="card divide-y divide-border-light">
                {scheme.benefits.map((benefit, index) => (
                  <li key={index} className={row}>
                    <p className="font-medium text-text-primary">{benefit.summary}</p>
                    {benefit.details && <p className="mt-1 text-sm text-text-secondary">{benefit.details}</p>}
                  </li>
                ))}
              </ul>
            </Section>

            <Section title={td("eligibility")}>
              <ul className="card divide-y divide-border-light">
                {scheme.eligibility.map((entry, index) => (
                  <li key={index} className={`grid gap-1 sm:grid-cols-[10rem_1fr] sm:gap-4 ${row}`}>
                    <p className="text-sm font-medium text-text-primary">{entry.appliesTo}</p>
                    <p className="text-sm text-text-secondary">{entry.criteria}</p>
                  </li>
                ))}
              </ul>
            </Section>

            <Section title={td("howToApply")}>
              <ol className="card divide-y divide-border-light">
                {scheme.application.map((step, index) => (
                  <li key={index} className={`flex gap-3 sm:gap-4 ${row}`}>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-primary/10 text-sm font-semibold text-accent-primary">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-primary">{step.channel}</p>
                      <p className="mt-1 text-sm text-text-secondary">{step.steps}</p>
                      {step.url && (
                        <a href={step.url} {...ext} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-accent-primary hover:underline">
                          {td("goToPortal")}
                          <Icon name="external" size={14} />
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </Section>
          </motion.div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold tracking-tight text-text-primary sm:mb-4 sm:text-2xl">{title}</h2>
      {children}
    </section>
  );
}
