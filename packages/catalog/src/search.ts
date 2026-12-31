import type { Resource } from "./types.ts";
import { subjects, provinces } from "./taxonomy.ts";
import synonyms from "../../../content/taxonomy/search-aliases.json" with { type: "json" };

export function normalize(text: string) {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/\b([ao])\s*[./-]?\s*l\b/gu, "$1l")
    .replace(/(සා|උ)\s*[./-]\s*පෙ/gu, "$1පෙ")
    .replace(/[\u200c\u200d]/gu, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

export function searchRecord(r: Resource) {
  const regional = r.kind === "paper" && r.series === "provincial" ? r : null;
  const answers = r.assets
    .filter((a) => a.role === "scheme" || a.role === "solutions")
    .map((a) => a.role);
  return {
    id: r.id,
    kind: r.kind,
    level: r.level,
    subject: r.subject,
    title: r.title,
    aliases: r.aliases,
    medium: r.medium,
    updated: r.updated,
    syllabus: r.syllabus,
    grade: r.grade,
    series: r.kind === "paper" ? r.series : undefined,
    year: r.kind === "paper" ? r.year : undefined,
    heldYear: r.kind === "paper" ? r.heldYear : undefined,
    province: regional?.province,
    term: regional?.term,
    answer: r.kind === "paper" ? [...new Set(answers.length ? ["yes", ...answers] : ["no"])] : undefined,
    topic: r.kind === "lesson" ? r.topic : undefined,
    format:
      r.kind === "lesson"
        ? [...new Set(r.assets.map((a) => (a.role === "video" ? "video" : "document")))]
        : undefined,
  };
}
export type RecordItem = ReturnType<typeof searchRecord>;
export const fields = [
  "kind",
  "series",
  "level",
  "grade",
  "subject",
  "medium",
  "province",
  "term",
  "year",
  "syllabus",
  "answer",
  "topic",
  "format",
] as const;
export type Field = (typeof fields)[number];
export type Filters = Partial<Record<Field, string[]>>;

const aliases: Record<string, string[]> = synonyms.subjects;
export function prepare(item: RecordItem) {
  const names = [
    ...Object.values(item.title),
    ...(item.aliases ?? []),
    ...Object.values(subjects.get(item.subject) ?? {}),
    ...(aliases[item.subject] ?? []),
  ].map(normalize);
  const words = [
    ...names,
    item.level,
    ...synonyms.levels[item.level],
    ...synonyms.medium[item.medium],
    ...Object.values(provinces.get(item.province ?? "") ?? {}),
    item.topic,
    item.syllabus,
    item.series,
    item.kind,
    item.term && `term වාරය தவணை ${item.term}`,
    item.grade && `grade ශ්‍රේණිය தரம் ${item.grade}`,
    item.kind === "lesson" ? "lessons පාඩම් பாடம்" : "past papers ප්‍රශ්න පත්‍ර வினாத்தாள்",
    ...(item.format ?? []),
  ]
    .filter(Boolean)
    .join(" ");
  return { item, names, tokens: new Set(normalize(words).split(" ")) };
}
export type Prepared = ReturnType<typeof prepare>;
export function rank(index: Prepared[], text: string, sort = "relevance") {
  const query = normalize(text);
  const parts = query.split(" ").filter(Boolean);
  const hits = [];
  for (const { item, names, tokens } of index) {
    let score =
      query && names.includes(query) ? 1000 : query && names.some((n) => n.startsWith(query)) ? 500 : 0;
    let year = 0;
    let hit = true;
    for (const term of parts) {
      if (/^\d{4}$/.test(term)) {
        if (String(item.year) === term) year = 2;
        else if (String(item.heldYear) === term) year = 1;
        else {
          hit = false;
          break;
        }
      } else if (tokens.has(term)) score += 5;
      else if (!/^\d+$/.test(term) && [...tokens].some((word) => word.startsWith(term))) score += 1;
      else {
        hit = false;
        break;
      }
    }
    if (hit) hits.push({ item, score, year });
  }
  hits.sort((a, b) => {
    const updated = b.item.updated.localeCompare(a.item.updated);
    const recent = (b.item.year ?? 0) - (a.item.year ?? 0);
    const relevance = b.score - a.score || b.year - a.year;
    return (
      (sort === "updated" ? updated : sort === "newest" ? recent : relevance) ||
      recent ||
      updated ||
      a.item.id.localeCompare(b.item.id)
    );
  });
  return hits.map((h) => h.item);
}
export function matches(item: RecordItem, filters: Filters, except?: Field) {
  return fields.every((key) => {
    const values = filters[key];
    if (!values?.length || key === except) return true;
    const actual = item[key];
    return Array.isArray(actual)
      ? actual.some((value) => values.includes(value))
      : values.includes(String(actual));
  });
}
