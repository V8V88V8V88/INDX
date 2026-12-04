"use client";

import { useQuery } from "@tanstack/react-query";
import type { SchemeSummary } from "@/types";

async function fetchSchemeIndex(): Promise<SchemeSummary[]> {
  const res = await fetch("/data/schemes/index.json");
  if (!res.ok) throw new Error(`Failed to fetch schemes: HTTP ${res.status}`);
  return res.json();
}

export function useSchemeIndex(enabled = true) {
  return useQuery({ queryKey: ["schemes", "index"], queryFn: fetchSchemeIndex, enabled, staleTime: 30 * 60 * 1000 });
}
