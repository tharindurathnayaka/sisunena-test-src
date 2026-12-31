import taxonomy from "../../../content/taxonomy/catalog.json" with { type: "json" };
import type { Level, Resource, Series } from "./types.ts";

type Label = { id: string; en: string; si: string };

export function provincialLevel(grade: number): "ol" | "al" {
  if (!Number.isInteger(grade) || grade < 6 || grade > 13) {
    throw new RangeError("Choose a provincial grade from 6 to 13.");
  }
  return grade <= 11 ? "ol" : "al";
}

function check(condition: unknown, field: string, message: string): asserts condition {
  if (!condition) throw new Error(`content/taxonomy/catalog.json:${field} — ${message}`);
}

function lookup(entries: Label[], field: string) {
  const result = new Map<string, Label>();
  check(Array.isArray(entries), field, "Supply a list of bilingual labels.");
  for (const [index, entry] of entries.entries()) {
    check(
      typeof entry?.id === "string" && /^[a-z][a-z0-9-]*$/.test(entry.id) && !result.has(entry.id),
      `${field}/${index}/id`,
      "Use a unique lowercase code.",
    );
    for (const lang of ["en", "si"] as const) {
      check(
        typeof entry[lang] === "string" && entry[lang].trim(),
        `${field}/${index}/${lang}`,
        "Add the missing translation.",
      );
    }
    result.set(entry.id, entry);
  }
  return result;
}

export const reviewStatus = taxonomy.reviewStatus;
export const provinces = lookup(taxonomy.provinces, "provinces");
export const subjects = lookup(taxonomy.subjects, "subjects");

function resolveGroups(groups: Record<string, string[]>, keys: string[], field: string) {
  const result = new Map<string, Label[]>();
  check(
    groups && Object.keys(groups).length === keys.length,
    field,
    `Define exactly these groups: ${keys.join(", ")}.`,
  );
  for (const key of keys) {
    const ids = groups[key];
    check(
      Array.isArray(ids) && ids.length && new Set(ids).size === ids.length,
      `${field}/${key}`,
      "Supply a non-empty list of distinct subject codes.",
    );
    result.set(
      key,
      ids.map((id) => {
        const label = subjects.get(id);
        check(label, `${field}/${key}`, `Define subject "${id}" before referencing it.`);
        return label;
      }),
    );
  }
  return result;
}

const national = resolveGroups(taxonomy.levels, ["grade5", "ol", "al"], "levels");
const provincial = resolveGroups(
  taxonomy.provincial,
  ["6", "7", "8", "9", "10", "11", "12", "13"],
  "provincial",
);

export function subjectsFor(group: Level | number): readonly Label[] {
  if (typeof group === "number") provincialLevel(group);
  return (typeof group === "number" ? provincial : national).get(String(group)) ?? [];
}

// A translated title, answer or later sitting never adds a second paper.
export function paperYears<S extends Series>(resources: readonly Resource[], series: S) {
  type Match = Extract<Resource, { series: S }>;
  const groups = new Map<number, Map<string, Match>>();
  for (const item of resources) {
    if (item.kind !== "paper" || item.series !== series) continue;
    const papers = groups.get(item.year) ?? new Map<string, Match>();
    papers.set(item.id, item as Match);
    groups.set(item.year, papers);
  }
  return [...groups]
    .sort(([a], [b]) => b - a)
    .map(([year, papers]) => ({
      year,
      count: papers.size,
      papers: [...papers.values()],
    }));
}

export function yearCounts(resources: readonly Resource[], series: Series) {
  return paperYears(resources, series).map(({ year, count }) => ({ year, count }));
}
