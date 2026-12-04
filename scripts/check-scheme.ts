import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { states } from "../src/data/india";
import { SCHEME_CATEGORY_ORDER, SCHEME_STATUS_ORDER } from "../src/lib/schemes";
import type { Scheme, SchemeCategory, SchemeStatus, SchemeSummary } from "../src/types/index";

const SCHEMES_DIR = path.join(process.cwd(), "public", "data", "schemes");
const INDEX_FILE = path.join(SCHEMES_DIR, "index.json");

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
  const dataFiles = (await readdir(SCHEMES_DIR)).filter((f) => f.endsWith(".json") && f !== "index.json").sort();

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
  const index = JSON.stringify(summaries, null, 2) + "\n";

  if (checkOnly && (await readFile(INDEX_FILE, "utf8").catch(() => "")) !== index) {
    issues.push(`${path.relative(process.cwd(), INDEX_FILE)} is out of date, run "bun run check:schemes"`);
  }

  if (issues.length > 0) {
    console.error(`Found ${issues.length} scheme issue(s):`);
    for (const issue of issues) console.error(`  ${issue}`);
    process.exit(1);
  }

  console.log(`OK: ${summaries.length} scheme(s) across ${dataFiles.length} file(s).`);
  if (checkOnly) return;
  await writeFile(INDEX_FILE, index);
  console.log(`Wrote ${path.relative(process.cwd(), INDEX_FILE)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
