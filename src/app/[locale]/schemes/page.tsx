"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { Footer, Header } from "@/components";
import { SearchInput } from "@/components/SearchResults";
import { Badge, Button, buttonStyles, Icon, SegmentedControl } from "@/components/ui";
import { usePlaceNames } from "@/hooks/usePlaceNames";
import { useSchemeIndex } from "@/hooks/useSchemes";
import { setUrlParams, useUrlParam } from "@/hooks/useUrlParam";
import { Link } from "@/i18n/navigation";
import { reveal } from "@/lib/motion";
import { SCHEME_CATEGORY_ORDER, SCHEME_STATUS_ORDER } from "@/lib/schemes";
import type { SchemeCategory, SchemeScope, SchemeStatus, SchemeSummary } from "@/types";

const SCOPES = { all: null, central: "central", state: "state", ut: "Union Territories" } as const satisfies Record<string, SchemeScope | null>;
type ScopeKey = keyof typeof SCOPES;
const SCOPE_KEYS = Object.keys(SCOPES) as ScopeKey[];

const isScope = (v: string) => v in SCOPES;
const isCategory = (v: string) => SCHEME_CATEGORY_ORDER.includes(v as SchemeCategory);
const isStatus = (v: string) => SCHEME_STATUS_ORDER.includes(v as SchemeStatus);
const selectCls = buttonStyles({ className: "w-full justify-start pr-8 focus:border-accent-primary focus:outline-none" });

export default function SchemesPage() {
  const t = useTranslations("Schemes");
  const locale = useLocale();
  const reduceMotion = useReducedMotion();
  const { stateName } = usePlaceNames();
  const { data: all = [], isLoading, error } = useSchemeIndex();
  const [search, setSearch] = useUrlParam<string>("q", "");
  const [scopeKey] = useUrlParam<ScopeKey>("level", "all", isScope);
  const [stateId, setStateId] = useUrlParam<string>("state", "all");
  const [category, setCategory] = useUrlParam<"all" | SchemeCategory>("category", "all", isCategory);
  const [status, setStatus] = useUrlParam<"all" | SchemeStatus>("status", "all", isStatus);
  const scope = SCOPES[scopeKey];
  const [searchOpen, setSearchOpen] = useState(false);

  const stateOptions = useMemo(() => {
    const ids = new Set(all.flatMap((s) => (s.stateId && (!scope || s.scope === scope) ? [s.stateId] : [])));
    return [...ids].map((id) => ({ id, name: stateName(id) })).sort((a, b) => a.name.localeCompare(b.name, locale));
  }, [all, scope, stateName, locale]);

  const matchingByOtherFilters = useMemo(() => {
    const term = search.trim().toLowerCase();
    return all.filter((s) => {
      if (scope && s.scope !== scope) return false;
      if (stateId !== "all" && s.stateId !== stateId) return false;
      if (status !== "all" && s.status !== status) return false;
      if (!term) return true;
      const place = s.stateId ? stateName(s.stateId) : "";
      return [s.name, ...(s.aliases ?? []), s.ministry ?? "", s.government, place].join(" ").toLowerCase().includes(term);
    });
  }, [all, search, scope, stateId, status, stateName]);

  const filtered = useMemo(
    () => (category === "all" ? matchingByOtherFilters : matchingByOtherFilters.filter((s) => s.categories.includes(category))),
    [matchingByOtherFilters, category],
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<SchemeCategory, number>();
    matchingByOtherFilters.forEach((s) => s.categories.forEach((c) => counts.set(c, (counts.get(c) ?? 0) + 1)));
    return counts;
  }, [matchingByOtherFilters]);

  const hasFilters = search || scope || stateId !== "all" || category !== "all" || status !== "all";
  const reset = () => setUrlParams({ q: null, level: null, state: null, category: null, status: null });

  const filters = (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-sm font-semibold text-text-primary">{t("levelOfGovernment")}</p>
        <SegmentedControl
          label={t("levelOfGovernment")}
          size="sm"
          value={scopeKey}
          onChange={(key) => setUrlParams({ level: key === "all" ? null : key, state: null })}
          scrollable
          options={SCOPE_KEYS.map((key) => ({ value: key, label: t(`scope.${key}`) }))}
        />
      </div>
      {scope !== "central" && stateOptions.length > 0 && (
        <div>
          <label htmlFor="state-filter" className="mb-2 block text-sm font-semibold text-text-primary">
            {t("stateOrUt")}
          </label>
          <select id="state-filter" value={stateId} onChange={(e) => setStateId(e.target.value)} className={selectCls}>
            <option value="all">{t("everywhere")}</option>
            {stateOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div>
        <p className="mb-2 text-sm font-semibold text-text-primary">{t("category")}</p>
        <div className="flex flex-wrap gap-1.5">
          {SCHEME_CATEGORY_ORDER.map((c) => {
            const active = category === c;
            const count = categoryCounts.get(c) ?? 0;
            return (
              <Button key={c} size="sm" pressed={active} disabled={!active && count === 0} onClick={() => setCategory(active ? "all" : c)}>
                {t(`categories.${c}`)}
                <span className="opacity-70">{count}</span>
              </Button>
            );
          })}
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold text-text-primary">{t("status")}</p>
        <div className="flex flex-wrap gap-1.5">
          {SCHEME_STATUS_ORDER.map((s) => (
            <Button key={s} size="sm" pressed={status === s} onClick={() => setStatus(status === s ? "all" : s)}>
              {t(`statuses.${s}`)}
            </Button>
          ))}
        </div>
      </div>
      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={reset}>
          <Icon name="reset" />
          {t("clearFilters")}
        </Button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-bg-primary">
      <Header breadcrumbs={[{ label: t("breadcrumb"), href: "/schemes" }]} />
      <main id="main" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <motion.section {...reveal(reduceMotion)} className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-display mb-3 text-text-primary">{t("title")}</h1>
            <p className="max-w-xl text-lg text-text-tertiary">
              {t.rich("intro", {
                link: (chunks) => (
                  <a href="https://www.myscheme.gov.in" target="_blank" rel="noopener noreferrer" className="text-accent-primary hover:underline">
                    {chunks}
                  </a>
                ),
              })}
            </p>
          </div>
          <div className="flex lg:w-96 lg:shrink-0 lg:justify-end">
            {searchOpen || search ? (
              <SearchInput
                value={search}
                onValueChange={setSearch}
                onClear={() => (setSearch(""), setSearchOpen(false))}
                onBlur={() => !search && setSearchOpen(false)}
                onKeyDown={(e) => e.key === "Escape" && (setSearch(""), setSearchOpen(false))}
                placeholder={t("searchPlaceholder")}
                autoFocus={searchOpen}
                className="w-full rounded-full border border-border-light bg-bg-card shadow-sm transition-colors focus-within:border-accent-primary focus-within:ring-2 focus-within:ring-accent-primary/20"
              />
            ) : (
              <Button iconOnly onClick={() => setSearchOpen(true)} aria-label={t("searchPlaceholder")} title={t("searchPlaceholder")}>
                <Icon name="search" size={18} />
              </Button>
            )}
          </div>
        </motion.section>
        <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
          <motion.aside {...reveal(reduceMotion, 0.08)} className="lg:sticky lg:top-16 lg:self-start">
            <details className="card p-4 lg:hidden">
              <summary className="cursor-pointer text-sm font-semibold text-text-primary">{t("filters")}</summary>
              <div className="mt-4">{filters}</div>
            </details>
            <div className="hidden lg:block">{filters}</div>
          </motion.aside>
          <section aria-live="polite">
            {isLoading ? (
              <div className="space-y-3" aria-busy="true">
                <span className="sr-only">{t("loading")}</span>
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="card h-24 animate-pulse" />
                ))}
              </div>
            ) : error ? (
              <div className="card p-6">
                <p className="font-medium text-text-primary">{t("loadError")}</p>
                <p className="mt-1 text-sm text-text-muted">{t("loadErrorHint")}</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="card p-6">
                <p className="font-medium text-text-primary">{t("noResults")}</p>
                <Button variant="ghost" size="sm" onClick={reset} className="mt-2 -ml-3">
                  {t("clearFilters")}
                </Button>
              </div>
            ) : (
              <motion.div {...reveal(reduceMotion, 0.12)}>
                <p className="mb-3 text-sm text-text-muted">{t("showing", { shown: filtered.length, total: all.length })}</p>
                <ul className="space-y-3">
                  {filtered.map((scheme) => (
                    <SchemeRow key={scheme.id} scheme={scheme} />
                  ))}
                </ul>
              </motion.div>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function SchemeRow({ scheme }: { scheme: SchemeSummary }) {
  const t = useTranslations("Schemes");
  const { stateName } = usePlaceNames();
  const place = scheme.stateId ? stateName(scheme.stateId) : t("centralGovernment");
  return (
    <li>
      <Link
        href={`/schemes/${scheme.id}`}
        className="card card-interactive flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-text-primary">{scheme.name}</h2>
          <p className="mt-0.5 text-sm text-text-tertiary">
            {place}
            {scheme.ministry ? `, ${scheme.ministry}` : ""}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {scheme.categories.map((c) => (
              <Badge key={c}>{t(`categories.${c}`)}</Badge>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end sm:gap-1.5">
          <Badge variant={scheme.status === "active" ? "soft" : "neutral"}>{t(`statuses.${scheme.status}`)}</Badge>
          {scheme.launchYear && <span className="text-xs text-text-muted">{t("since", { year: scheme.launchYear })}</span>}
        </div>
      </Link>
    </li>
  );
}
