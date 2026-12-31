import assert from "node:assert/strict";
import { test } from "node:test";
import { matches, normalize, prepare, rank, searchRecord } from "@sisunena/catalog/search";
import { validateRecords } from "@sisunena/catalog/validation";
import examples from "../docs/catalog/examples.json" with { type: "json" };
import aliases from "../content/taxonomy/search-aliases.json" with { type: "json" };
import { subjects } from "@sisunena/catalog";

const records = examples.map(searchRecord);
const index = records.map(prepare);
const ids = (q, filters = {}) =>
  rank(index, q)
    .filter((r) => matches(r, filters))
    .map((r) => r.id);

test("mixed scripts, NFC, multilingual aliases and abbreviations", () => {
  assert.equal(normalize("  O. L.  கணிதம் ".normalize("NFD")), "ol கணிதம்");
  assert.deepEqual(ids("O/L maths 2022 Central"), ["sample-ol"]);
  assert.deepEqual(ids("සා/පෙ கணிதம்", { medium: ["ta"] }), ["sample-national-ol"]);
  assert.deepEqual(ids("A.L. பௌதிகவியல் இயக்கம்"), ["sample-lesson"]);
  assert.deepEqual(ids("grade 5 scholarship"), ["sample-g5"]);
  assert.deepEqual(ids("ශිෂ්‍යත්ව"), ["sample-g5"]);
  assert.deepEqual(ids("Grade 6 විද්‍යාව"), ["sample-g6"]);
  assert.deepEqual(ids("Motion"), ["sample-lesson"]);
  for (const id of subjects.keys()) assert.ok(aliases.subjects[id]?.length, id);
});
test("official year takes precedence over sitting year, which is text searchable only", () => {
  assert.deepEqual(ids("2023"), ["sample-al", "sample-national-ol", "sample-ol"]);
  assert.deepEqual(ids("2023", { year: ["2023"] }), ["sample-al", "sample-national-ol"]);
  assert.deepEqual(ids("2023", { year: ["2022"], province: ["central"], term: ["3"] }), ["sample-ol"]);
  assert.deepEqual(ids("", { syllabus: ["current-at-exam"], answer: ["scheme"] }), ["sample-al"]);
  assert.equal(rank(index, "", "newest")[0].year, 2025);
  assert.deepEqual(ids("physics", { medium: ["si", "ta"], format: ["document", "video"] }), [
    "sample-lesson",
  ]);
  assert.deepEqual(ids("", { format: ["document"] }), ids("", { format: ["video"] }));
  assert.deepEqual(ids("", { series: ["provincial"], medium: ["ta"] }), []);
});
test("search omits URLs, provider IDs and asset details, lesson text is optional and validated", () => {
  assert.doesNotMatch(JSON.stringify(records), /https:|EXAMPLE|\.pdf|assets|credit|source|videoId/);
  const check = (data) => validateRecords("resources", [{ file: "fixture.json", data }]).issues.length;
  assert.equal(
    check({
      ...examples[3],
      summary: { ta: "பாடம்" },
      goals: { en: ["Recognise motion."] },
      related: undefined,
    }),
    0,
  );
  assert.ok(check({ ...examples[3], goals: { si: [] }, related: undefined }));
  assert.ok(check({ ...examples[2], summary: { en: "Paper" } }));
});
