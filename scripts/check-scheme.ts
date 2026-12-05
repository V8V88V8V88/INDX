import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { states } from "../src/data/india";
import { SCHEME_CATEGORY_ORDER, SCHEME_STATUS_ORDER } from "../src/lib/schemes";
import type { Scheme, SchemeCategory, SchemeStatus, SchemeSummary, SchemeText } from "../src/types/index";

const SCHEMES_DIR = path.join(process.cwd(), "public", "data", "schemes");
const I18N_DIR = path.join(SCHEMES_DIR, "i18n");
const MESSAGES_DIR = path.join(process.cwd(), "messages");
const TEXT_KEYS = ["name", "government", "ministry", "objectives", "statusNote", "targetBeneficiaries", "eligibility", "benefits", "application"] as const;

const SCOPES = ["central", "state", "Union Territories"] as const;
const VALID_STATE_IDS = new Set(states.map((s) => s.id));
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CURRENT_YEAR = new Date().getFullYear();

const isNonEmptyString = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

function validateScheme(raw: unknown, note: (message: string) => void) {
  if (typeof raw !== "object" || raw === null) return note("entry is not an object");
  const s = raw as Record<string, unknown>;

  if (!isNonEmptyString(s.id) || !SLUG.test(s.id)) note(`invalid or missing id "${String(s.id)}" (must be a lowercase slug)`);

  for (const key of ["name", "government", "objectives", "lastUpdated"] as const) {
    if (!isNonEmptyString(s[key])) note(`missing required text field "${key}"`);
  }

  if (!SCOPES.includes(s.scope as (typeof SCOPES)[number])) {
    note(`invalid scope "${String(s.scope)}"`);
  } else if (s.scope !== "central") {
    if (!isNonEmptyString(s.stateId) || !VALID_STATE_IDS.has(s.stateId)) {
      note(`scope "${s.scope}" requires a valid stateId (got "${String(s.stateId)}")`);
    }
  } else if (isNonEmptyString(s.stateId)) {
    note(`scope "central" must not set stateId`);
  }

  if (!SCHEME_STATUS_ORDER.includes(s.status as SchemeStatus)) {
    note(`invalid status "${String(s.status)}"`);
  } else if (s.status === "renamed" && !isNonEmptyString(s.renamedTo)) {
    note(`status "renamed" requires renamedTo`);
  } else if ((s.status === "merged" || s.status === "replaced") && !(Array.isArray(s.supersededBy) && s.supersededBy.length > 0)) {
    note(`status "${s.status}" requires a non-empty supersededBy`);
  }

  if (s.launchYear !== undefined && (typeof s.launchYear !== "number" || s.launchYear < 1900 || s.launchYear > CURRENT_YEAR + 1)) {
    note(`launchYear must be a number between 1900 and ${CURRENT_YEAR + 1}`);
  }

  if (typeof s.verified !== "boolean") note(`"verified" must be true or false`);

  if (!Array.isArray(s.categories) || s.categories.length === 0) {
    note(`at least one category is required`);
  } else {
    for (const c of s.categories) {
      if (!SCHEME_CATEGORY_ORDER.includes(c as SchemeCategory)) note(`unknown category "${String(c)}"`);
    }
  }

  for (const key of ["targetBeneficiaries", "eligibility", "benefits", "application", "officialUrls", "sources"] as const) {
    if (!Array.isArray(s[key]) || s[key].length === 0) note(`"${key}" must be a non-empty array`);
  }

  if (Array.isArray(s.sources) && !s.sources.some((src) => /^https?:\/\//.test(String(src?.url)))) {
    note(`at least one source with an http(s) URL is required`);
  }
}

function sameShape(want: unknown, got: unknown): boolean {
  if (want === undefined) return got === undefined;
  if (typeof want === "string") return isNonEmptyString(got);
  if (Array.isArray(want)) return Array.isArray(got) && got.length === want.length && want.every((w, i) => sameShape(w, got[i]));
  if (typeof want === "object" && want !== null) {
    if (typeof got !== "object" || got === null) return false;
    const w = Object.fromEntries(Object.entries(want).filter(([k]) => k !== "url"));
    return Object.keys(got).length === Object.keys(w).length && Object.entries(w).every(([k, v]) => sameShape(v, (got as Record<string, unknown>)[k]));
  }
  return false;
}

function toSummary(s: Scheme, file: string): SchemeSummary {
  return {
    id: s.id,
    name: s.name,
    aliases: s.aliases,
    scope: s.scope,
    stateId: s.stateId,
    government: s.government,
    ministry: s.ministry,
    categories: s.categories,
    launchYear: s.launchYear,
    status: s.status,
    officialUrl: s.officialUrls[0],
    file,
  };
}

async function main() {
  const checkOnly = process.argv.includes("--check");
  const dataFiles = (await readdir(SCHEMES_DIR)).filter((f) => f.endsWith(".json") && !f.startsWith("index")).sort();

  const issues: string[] = [];
  const files = new Map<string, string>();
  const schemes: Scheme[] = [];
  const summaries: SchemeSummary[] = [];

  for (const file of dataFiles) {
    const raw: unknown = JSON.parse(await readFile(path.join(SCHEMES_DIR, file), "utf8"));
    if (!Array.isArray(raw)) {
      issues.push(`${file}: must contain a JSON array of schemes`);
      continue;
    }
    raw.forEach((entry, i) => {
      const before = issues.length;
      validateScheme(entry, (message) => issues.push(`${file}[${i}]: ${message}`));
      if (issues.length > before) return;
      const scheme = entry as Scheme;
      const duplicate = files.get(scheme.id);
      if (duplicate) return issues.push(`${file}[${i}]: duplicate id "${scheme.id}" (also in ${duplicate})`);
      files.set(scheme.id, file);
      schemes.push(scheme);
      summaries.push(toSummary(scheme, file.replace(/\.json$/, "")));
    });
  }

  for (const s of schemes) {
    for (const target of [s.renamedTo, ...(s.supersededBy ?? []), ...(s.supersedes ?? [])]) {
      if (target !== undefined && !files.has(target)) issues.push(`[${s.id}] links to unknown scheme "${target}"`);
    }
  }

  summaries.sort((a, b) => {
    if (a.scope !== b.scope) return a.scope === "central" ? -1 : 1;
    if (a.stateId !== b.stateId) return (a.stateId || "").localeCompare(b.stateId || "");
    return a.name.localeCompare(b.name);
  });
  const indexes = new Map([["index.json", summaries]]);
  const locales = (await readdir(MESSAGES_DIR)).map((f) => f.replace(/\.json$/, "")).filter((l) => l !== "en");
  const byId = new Map(schemes.map((s) => [s.id, s]));

  for (const locale of locales) {
    const file = `i18n/${locale}.json`;
    const raw = await readFile(path.join(I18N_DIR, `${locale}.json`), "utf8").catch(() => null);
    const texts: Record<string, SchemeText> = raw ? JSON.parse(raw) : {};
    if (raw) for (const id of byId.keys()) if (!texts[id]) issues.push(`${file}: missing scheme "${id}"`);
    for (const [id, text] of Object.entries(texts)) {
      const base = byId.get(id);
      if (!base) {
        issues.push(`${file}: unknown scheme "${id}"`);
        continue;
      }
      for (const key of TEXT_KEYS) {
        const want = base[key];
        const got = text[key];
        if (!sameShape(want, got)) issues.push(`${file} [${id}]: "${key}" does not match the English record`);
      }
    }
    indexes.set(
      `index.${locale}.json`,
      summaries.map((s) => {
        const text = texts[s.id];
        if (!text) return s;
        return { ...s, name: text.name, aliases: [...(s.aliases ?? []), s.name], government: text.government, ministry: text.ministry };
      }),
    );
  }

  const outputs = [...indexes].map(([name, list]) => [path.join(SCHEMES_DIR, name), JSON.stringify(list, null, 2) + "\n"] as const);
  if (checkOnly) {
    for (const [file, content] of outputs) {
      if ((await readFile(file, "utf8").catch(() => "")) !== content) {
        issues.push(`${path.relative(process.cwd(), file)} is out of date, run "bun run check:schemes"`);
      }
    }
  }

  if (issues.length > 0) {
    console.error(`Found ${issues.length} scheme issue(s):`);
    for (const issue of issues) console.error(`  ${issue}`);
    process.exit(1);
  }

  console.log(`OK: ${summaries.length} scheme(s) across ${dataFiles.length} file(s).`);
  if (checkOnly) return;
  for (const [file, content] of outputs) await writeFile(file, content);
  console.log(`Wrote ${outputs.length} index file(s)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
