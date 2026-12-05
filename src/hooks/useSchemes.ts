"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import type { SchemeSummary } from "@/types";

async function fetchSchemeIndex(locale: string): Promise<SchemeSummary[]> {
  const res = await fetch(`/data/schemes/${locale === "en" ? "index" : `index.${locale}`}.json`);
  if (!res.ok) throw new Error(`Failed to fetch schemes: HTTP ${res.status}`);
  return res.json();
}

export function useSchemeIndex(enabled = true) {
  const locale = useLocale();
  return useQuery({
    queryKey: ["schemes", "index", locale],
    queryFn: () => fetchSchemeIndex(locale),
    enabled,
    staleTime: 30 * 60 * 1000,
  });
}
