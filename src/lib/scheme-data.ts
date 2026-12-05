import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Scheme, SchemeSummary, SchemeText } from "@/types";

const dir = path.join(process.cwd(), "public", "data", "schemes");
const files = new Map<string, Promise<unknown>>();

function readJson<T>(name: string): Promise<T> {
  if (!files.has(name)) files.set(name, readFile(path.join(dir, `${name}.json`), "utf8").then(JSON.parse));
  return files.get(name) as Promise<T>;
}

export const schemeIndexName = (locale = "en") => (locale === "en" ? "index" : `index.${locale}`);

export const readSchemeIndex = (locale?: string) => readJson<SchemeSummary[]>(schemeIndexName(locale));

export async function readScheme(id: string, locale = "en"): Promise<Scheme | null> {
  const summary = (await readSchemeIndex()).find((s) => s.id === id);
  if (!summary) return null;
  const scheme = (await readJson<Scheme[]>(summary.file)).find((s) => s.id === id);
  if (!scheme || locale === "en") return scheme ?? null;
  const text = (await readJson<Record<string, SchemeText>>(`i18n/${locale}`).catch(() => ({}) as Record<string, SchemeText>))[id];
  if (!text) return scheme;
  return { ...scheme, ...text, application: scheme.application.map((step, i) => ({ ...step, ...text.application[i] })) };
}
