"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Footer, Header } from "@/components";
import { BackLink, Badge, buttonStyles, Card, Icon } from "@/components/ui";
import { usePlaceNames } from "@/hooks/usePlaceNames";
import { Link } from "@/i18n/navigation";
import type { Scheme } from "@/types";

interface SchemePageProps {
  scheme: Scheme;
  successors: { id: string; name: string }[];
}

const label = "text-xs font-medium text-text-muted";
const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

export function SchemePage({ scheme, successors }: SchemePageProps) {
  const t = useTranslations("Schemes");
  const td = useTranslations("SchemeDetail");
  const { stateName } = usePlaceNames();

  const place = scheme.stateId ? td("governmentOf", { state: stateName(scheme.stateId) }) : t("centralGovernment");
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

        <Card className="mb-8">
          <Badge variant={scheme.status === "active" ? "accent" : "neutral"} className="mb-3">
            {t(`statuses.${scheme.status}`)}
          </Badge>
          <h1 className="text-display mb-2 break-words text-text-primary">{scheme.name}</h1>
          <p className="text-lg text-text-tertiary">
            {place}
            {scheme.ministry ? `, ${scheme.ministry}` : ""}
          </p>
          {scheme.aliases && scheme.aliases.length > 0 && (
            <p className="mt-1 text-sm text-text-muted">{td("alsoKnownAs", { aliases: scheme.aliases.join(", ") })}</p>
          )}
          {successorStatus && successors.length > 0 && (
            <p className="mt-4 text-sm text-text-secondary">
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
          {scheme.statusNote && <p className="mt-2 text-sm text-text-muted">{scheme.statusNote}</p>}
        </Card>

        <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
          <aside className="space-y-6 lg:sticky lg:top-16 lg:self-start">
            <Card delay={0.04} className="p-5">
              <h2 className="mb-4 text-sm font-semibold text-text-primary">{td("atAGlance")}</h2>
              <dl className="space-y-4">
                {glance.map((g) => (
                  <div key={g.label}>
                    <dt className={label}>{g.label}</dt>
                    <dd className="mt-0.5 text-sm text-text-secondary">{g.value}</dd>
                  </div>
                ))}
              </dl>
              {applyUrl && (
                <a href={applyUrl} {...ext} className={buttonStyles({ variant: "primary", className: "mt-5 w-full" })}>
                  {td("apply")}
                  <Icon name="external" />
                </a>
              )}
            </Card>

            <Card delay={0.08} className="p-5">
              <h2 className="mb-3 text-sm font-semibold text-text-primary">{td("officialLinks")}</h2>
              <div className="space-y-2">
                {scheme.officialUrls.map((link) => (
                  <a key={link} href={link} {...ext} className="block break-all text-sm text-accent-primary hover:underline">
                    {link}
                  </a>
                ))}
              </div>
              <div className="mt-4 border-t border-border-light pt-4">
                <h3 className={`mb-2 ${label}`}>{td("sources")}</h3>
                {scheme.sources.map((source) => (
                  <a key={source.url} href={source.url} {...ext} className="block py-0.5 text-xs text-text-tertiary hover:text-accent-primary">
                    {source.title} · {td("checked", { date: source.accessed })}
                  </a>
                ))}
                {!scheme.verified && <p className="mt-3 text-xs text-text-muted">{td("unverified")}</p>}
              </div>
            </Card>
          </aside>

          <div className="space-y-6">
            <Panel title={td("about")} delay={0.04}>
              <p className="text-base leading-relaxed text-text-secondary">{scheme.objectives}</p>
            </Panel>

            <Panel title={td("benefits")} delay={0.08}>
              <ul className="grid gap-3 sm:grid-cols-2">
                {scheme.benefits.map((benefit, index) => (
                  <li key={index} className="rounded-xl border border-border-light bg-bg-secondary/50 p-4">
                    <p className="font-medium text-text-primary">{benefit.summary}</p>
                    {benefit.details && <p className="mt-1 text-sm text-text-secondary">{benefit.details}</p>}
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title={td("eligibility")} delay={0.12}>
              <ul className="divide-y divide-border-light">
                {scheme.eligibility.map((entry, index) => (
                  <li key={index} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[10rem_1fr] sm:gap-4">
                    <p className="text-sm font-medium text-text-primary">{entry.appliesTo}</p>
                    <p className="text-sm text-text-secondary">{entry.criteria}</p>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title={td("howToApply")} delay={0.16}>
              <ol className="space-y-4">
                {scheme.application.map((step, index) => (
                  <li key={index} className="flex gap-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-primary/10 text-sm font-semibold text-accent-primary">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-primary">{step.channel}</p>
                      <p className="mt-1 text-sm text-text-secondary">{step.steps}</p>
                      {step.url && (
                        <a href={step.url} {...ext} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-accent-primary hover:underline">
                          {td("goToPortal")}
                          <Icon name="external" />
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </Panel>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Panel({ title, delay, children }: { title: string; delay: number; children: ReactNode }) {
  return (
    <Card delay={delay}>
      <h2 className="mb-4 text-xl font-semibold tracking-tight text-text-primary">{title}</h2>
      {children}
    </Card>
  );
}
