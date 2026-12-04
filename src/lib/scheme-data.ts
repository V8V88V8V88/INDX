import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Scheme, SchemeSummary } from "@/types";

const dir = path.join(process.cwd(), "public", "data", "schemes");
const files = new Map<string, Promise<unknown>>();

function readJson<T>(name: string): Promise<T> {
  if (!files.has(name)) files.set(name, readFile(path.join(dir, `${name}.json`), "utf8").then(JSON.parse));
  return files.get(name) as Promise<T>;
}

export const readSchemeIndex = () => readJson<SchemeSummary[]>("index");

export async function readScheme(id: string): Promise<Scheme | null> {
  const summary = (await readSchemeIndex()).find((s) => s.id === id);
  if (!summary) return null;
  return (await readJson<Scheme[]>(summary.file)).find((s) => s.id === id) ?? null;
}
