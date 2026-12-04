"use client";

import { useMemo, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { Footer, Header, SourcesInfo } from "@/components";
import { SearchInput } from "@/components/SearchResults";
import { Badge, Button, Icon } from "@/components/ui";
import { getStateById } from "@/data/india";
import { usePlaceNames } from "@/hooks/usePlaceNames";
import { useSchemeIndex } from "@/hooks/useSchemes";
import { setUrlParams, useUrlParam } from "@/hooks/useUrlParam";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { reveal } from "@/lib/motion";
import { SCHEME_CATEGORY_ORDER, SCHEME_STATUS_ORDER } from "@/lib/schemes";
import type { SchemeCategory, SchemeScope, SchemeStatus, SchemeSummary } from "@/types";

const SCOPES = { all: null, central: "central", state: "state", ut: "Union Territories" } as const satisfies Record<string, SchemeScope | null>;
type ScopeKey = keyof typeof SCOPES;
const SCOPE_KEYS = Object.keys(SCOPES) as ScopeKey[];

const isScope = (v: string) => v in SCOPES;
const isCategory = (v: string) => SCHEME_CATEGORY_ORDER.includes(v as SchemeCategory);
const isStatus = (v: string) => SCHEME_STATUS_ORDER.includes(v as SchemeStatus);

export default function SchemesPage() {
  const t = useTranslations("Schemes");
  const tCommon = useTranslations("Common");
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
  const [filtersOpen, setFiltersOpen] = useState(false);
  const searching = searchOpen || Boolean(search);
  const closeSearch = () => (setSearch(""), setSearchOpen(false));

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

  const hasFilters = Boolean(scope || stateId !== "all" || category !== "all" || status !== "all");
  const reset = () => setUrlParams({ level: null, state: null, category: null, status: null });

  const scopeCount = (key: ScopeKey) => (SCOPES[key] ? all.filter((s) => s.scope === SCOPES[key]).length : all.length);
  const visibleCategories = SCHEME_CATEGORY_ORDER.filter((c) => c === category || categoryCounts.has(c));

  return (
    <div className="min-h-screen bg-bg-primary">
      <Header breadcrumbs={[{ label: t("breadcrumb"), href: "/schemes" }]} />
      <main id="main" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <motion.section {...reveal(reduceMotion)} className="mb-6 flex flex-col gap-4 sm:mb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-display mb-2 text-text-primary sm:mb-3">{t("title")}</h1>
            <p className="max-w-xl text-base text-text-tertiary sm:text-lg">{t("intro")}</p>
          </div>
          <div className="flex items-center justify-end gap-1 lg:shrink-0">
            {!isLoading && !error && (
              <p aria-live="polite" className={cn("mr-auto truncate pr-3 text-sm text-text-muted", searching && "max-sm:sr-only")}>
                {t("showing", { shown: filtered.length, total: all.length })}
              </p>
            )}
            {searching ? (
              <SearchInput
                value={search}
                onValueChange={setSearch}
                onClear={closeSearch}
                onBlur={() => !search && setSearchOpen(false)}
                onKeyDown={(e) => e.key === "Escape" && closeSearch()}
                placeholder={t("searchPlaceholder")}
                autoFocus={searchOpen}
                className="h-9 min-w-0 flex-1 rounded-full border border-border-light bg-bg-card py-0! shadow-sm transition-colors focus-within:border-accent-primary focus-within:ring-2 focus-within:ring-accent-primary/20 sm:w-80 sm:flex-none"
              />
            ) : (
              <Button variant="ghost" iconOnly onClick={() => setSearchOpen(true)} aria-label={t("searchPlaceholder")} title={t("searchPlaceholder")}>
                <Icon name="search" size={18} />
              </Button>
            )}
            <Button
              variant="ghost"
              iconOnly
              onClick={() => setFiltersOpen((o) => !o)}
              aria-expanded={filtersOpen}
              aria-controls="scheme-filters"
              aria-label={t("filters")}
              title={t("filters")}
              className={cn("relative", filtersOpen && "text-text-primary")}
            >
              <Icon name="filter" size={18} />
              {hasFilters && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent-primary" aria-hidden="true" />}
            </Button>
            <SourcesInfo>
              {t.rich("sources", {
                link: (chunks) => (
                  <a href="https://www.myscheme.gov.in" target="_blank" rel="noopener noreferrer" className="text-text-primary underline-offset-2 hover:underline">
                    {chunks}
                  </a>
                ),
              })}
            </SourcesInfo>
          </div>
        </motion.section>
        {filtersOpen && (
          <motion.div {...reveal(reduceMotion)} id="scheme-filters" className="card mb-6 p-5 sm:p-6">
            <div className="mb-4 flex h-8 items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-text-primary">{t("filters")}</h2>
              {hasFilters && (
                <button type="button" onClick={reset} className="text-sm text-text-muted transition-colors hover:text-text-primary">
                  {t("clearFilters")}
                </button>
              )}
            </div>
            <div className="grid gap-y-6 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-4">
              <FilterGroup title={t("levelOfGovernment")}>
                {SCOPE_KEYS.map((key) => (
                  <FilterRow
                    key={key}
                    label={t(`scope.${key}`)}
                    count={scopeCount(key)}
                    active={scopeKey === key}
                    onClick={() => setUrlParams({ level: key === "all" ? null : key, state: null })}
                  />
                ))}
              </FilterGroup>
              <div className="space-y-6">
                {scope !== "central" && stateOptions.length > 0 && (
                  <FilterSelect id="state-filter" label={t("stateOrUt")} value={stateId} onChange={setStateId}>
                    <option value="all">{tCommon("india")}</option>
                    {stateOptions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </FilterSelect>
                )}
                <FilterSelect id="status-filter" label={t("status")} value={status} onChange={(v) => setStatus(v as SchemeStatus)}>
                  <option value="all">{t("anyStatus")}</option>
                  {SCHEME_STATUS_ORDER.map((s) => (
                    <option key={s} value={s}>
                      {t(`statuses.${s}`)}
                    </option>
                  ))}
                </FilterSelect>
              </div>
              <FilterGroup title={t("category")} className="sm:col-span-2" columns>
                {visibleCategories.map((c) => (
                  <FilterRow
                    key={c}
                    label={t(`categories.${c}`)}
                    count={categoryCounts.get(c) ?? 0}
                    active={category === c}
                    onClick={() => setCategory(category === c ? "all" : c)}
                  />
                ))}
              </FilterGroup>
            </div>
          </motion.div>
        )}
        <section>
          {isLoading ? (
            <div className="space-y-3" aria-busy="true">
              <span className="sr-only">{t("loading")}</span>
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="card h-28 animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <div className="card px-5 py-4">
              <p className="font-medium text-text-primary">{t("loadError")}</p>
              <p className="mt-1 text-sm text-text-muted">{t("loadErrorHint")}</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="card px-5 py-4">
              <p className="font-medium text-text-primary">{t("noResults")}</p>
              {hasFilters && (
                <Button variant="ghost" size="sm" onClick={reset} className="mt-2 -ml-3">
                  {t("clearFilters")}
                </Button>
              )}
            </div>
          ) : (
            <motion.ul {...reveal(reduceMotion, 0.12)} className="space-y-3">
              {filtered.map((scheme) => (
                <SchemeRow key={scheme.id} scheme={scheme} />
              ))}
            </motion.ul>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}

function SchemeRow({ scheme }: { scheme: SchemeSummary }) {
  const t = useTranslations("Schemes");
  const { stateName } = usePlaceNames();
  const stateEn = scheme.stateId ? getStateById(scheme.stateId)?.name : undefined;
  const place = scheme.stateId ? stateName(scheme.stateId) : t("centralGovernment");
  const subline = stateEn && scheme.ministry?.includes(stateEn) ? scheme.ministry : [place, scheme.ministry].filter(Boolean).join(", ");
  return (
    <li>
      <Link
        href={`/schemes/${scheme.id}`}
        className="card card-interactive flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
      >
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-text-primary sm:text-lg">{scheme.name}</h2>
          <p className="mt-1 text-sm text-text-tertiary">
            {subline}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {scheme.categories.map((c) => (
              <Badge key={c}>{t(`categories.${c}`)}</Badge>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border-light pt-3 sm:flex-col sm:items-end sm:gap-2 sm:border-0 sm:pt-0">
          <Badge variant={scheme.status === "active" ? "accent" : "neutral"}>{t(`statuses.${scheme.status}`)}</Badge>
          {scheme.launchYear && <span className="text-xs text-text-muted">{t("since", { year: scheme.launchYear })}</span>}
        </div>
      </Link>
    </li>
  );
}

function FilterGroup({ title, className, columns, children }: { title: string; className?: string; columns?: boolean; children: ReactNode }) {
  return (
    <div role="group" aria-label={title} className={className}>
      <h3 className="mb-2 text-sm font-medium text-text-primary">{title}</h3>
      <div className={cn("-mx-3 grid gap-1", columns && "sm:grid-cols-2 sm:gap-x-2")}>{children}</div>
    </div>
  );
}

function FilterRow({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex h-8 w-full items-center justify-between gap-3 rounded-full px-3 text-left text-sm transition-colors",
        active ? "bg-accent-primary font-medium text-white shadow-sm" : "text-text-secondary hover:bg-bg-secondary hover:text-text-primary",
      )}
    >
      <span className="truncate">{label}</span>
      <span className={cn("text-xs tabular-nums", active ? "text-white/80" : "text-text-muted")}>{count}</span>
    </button>
  );
}

function FilterSelect({ id, label, value, onChange, children }: { id: string; label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-text-primary">
        {label}
      </label>
      <div className="relative -mx-3">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-full appearance-none rounded-full border border-border-light bg-bg-card pl-3 pr-9 text-sm text-text-primary transition-colors hover:bg-bg-secondary focus:border-accent-primary focus:outline-none focus:ring-2 focus:ring-accent-primary/20"
        >
          {children}
        </select>
        <Icon name="chevron-down" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted" />
      </div>
    </div>
  );
}
