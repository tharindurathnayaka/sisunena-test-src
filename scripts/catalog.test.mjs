import assert from "node:assert/strict";
import { test } from "node:test";
import { provinces, subjectsFor, provincialLevel, yearCounts } from "@sisunena/catalog";
import { validateRecords } from "@sisunena/catalog/validation";
import resources from "../docs/catalog/examples.json" with { type: "json" };
import listing from "../docs/catalog/listing.example.json" with { type: "json" };

const entry = (data) => ({ file: `${data.id}.json`, data });
const check = (...items) => validateRecords("resources", items.map(entry));
const [ol, al, g5, lesson, g6, g12, national] = resources;
const site = g6.assets[0].source;
const drive = ol.assets[0].source;
const video = lesson.assets[0].source;

test("Drive browser downloads must identify the same public file and resource key", () => {
  const item = structuredClone(national);
  const source = item.assets[0].source;
  source.url = "https://drive.google.com/file/d/example/view?resourcekey=abc";
  const good = "https://drive.google.com/uc?id=example&export=download&resourcekey=abc";
  for (const link of [
    good,
    good.replace("drive.google.com/uc", "drive.usercontent.google.com/download"),
  ]) {
    source.webContentLink = link;
    assert.deepEqual(check(item).issues, []);
  }
  for (const link of [
    good.replace("example", "different"),
    good.replace("abc", "def"),
    good.replace("drive.google.com", "example.org"),
    `${good}&id=duplicate`,
    `${good}&token=private`,
  ]) {
    source.webContentLink = link;
    assert.ok(check(item).issues.length);
  }
});

test("all example records validate and official years count distinct papers only", () => {
  assert.deepEqual(check(...resources).issues, []);
  assert.deepEqual(yearCounts([...resources, g5], "national"), [
    { year: 2024, count: 1 },
    { year: 2023, count: 2 },
  ]);
  assert.deepEqual(yearCounts(resources, "provincial"), [
    { year: 2025, count: 2 },
    { year: 2022, count: 1 },
  ]);
  for (const item of resources.filter((r) => r.kind === "paper")) {
    const copy = { ...item };
    delete copy.year;
    assert.ok(check(copy).issues.some((e) => e.field === "/year"));
  }
});

test("all 432 province, grade, medium and term combinations", () => {
  assert.equal(provinces.size, 9);
  let count = 0;
  for (const province of provinces.keys()) {
    for (let grade = 6; grade <= 13; grade++) {
      const level = provincialLevel(grade);
      assert.equal(level, grade <= 11 ? "ol" : "al");
      for (const medium of ["si", "en"]) {
        for (const term of [1, 2, 3]) {
          const record = {
            ...ol,
            province,
            grade,
            level,
            medium,
            term,
            subject: grade <= 11 ? "mathematics" : "physics",
            title: { en: "Check", si: "පරීක්ෂණය" },
          };
          assert.deepEqual(check(record).issues, []);
          count++;
        }
      }
    }
  }
  assert.equal(count, 432);
  for (const grade of [5, 11.5, 14]) assert.throws(() => provincialLevel(grade));
  assert.ok(subjectsFor(6).every((s) => s.id !== "physics"));
  assert.ok(subjectsFor(12).some((s) => s.id === "physics"));
});

// Mirror the independent Python cases, varying one field on an otherwise valid catalog.
const invalid = [
  [ol, "year"],
  [ol, "province"],
  [ol, "province", "unknown"],
  [ol, "grade"],
  [ol, "grade", 12],
  [ol, "subject"],
  [ol, "term"],
  [ol, "term", 0],
  [ol, "term", 4],
  [ol, "medium", "ta"],
  [g6, "grade", 5],
  [g12, "grade", 11],
  [g12, "grade", 14],
  [g12, "medium", "ta"],
  [g12, "term"],
  [g6, "assets.0.source.path", "files/../secret.pdf"],
  [ol, "assets.0.source.url", "https://drive.google.com.invalid/file/d/a/view"],
  [ol, "assets.0.source"],
  [ol, "assets.0.source", [site, drive]],
  [ol, "assets.0.source", { ...drive, path: site.path }],
  [ol, "assets.0.sources", [site, drive]],
  [ol, "assets.0.role", "scheme"],
  [ol, "version", 1],
  [al, "province", "central"],
  [al, "term", 1],
  [al, "updated", "2026-02-31"],
  [national, "grade", 6],
  [g5, "grade", 11],
  [g5, "title.si"],
  [lesson, "topic"],
  [lesson, "assets.0.source.videoId", "bad"],
  [lesson, "assets.0.source", drive],
  [lesson, "assets.1.source", video],
  [lesson, "privateNote", "private"],
  [ol, "assets.1.key", "paper"],
  [ol, "related", [ol.id]],
  [ol, "related", ["missing-id"]],
  [g6, "subject", "physics"],
  [g12, "subject", "unknown"],
  [g6, "assets.0.source.path", "files/other-id/file.pdf"],
  [ol, "assets.1.source.url", `${drive.url}?usp=sharing`],
];
test("reject malformed records, invalid subjects, references and repeated sources", () => {
  for (const [item, path, value] of invalid) {
    const copy = structuredClone(item);
    if (copy.series === "provincial") copy.title.ta = "மாதிரி";
    const parts = path.split(".");
    const key = parts.pop();
    const parent = parts.reduce((obj, part) => obj[part], copy);
    if (value === undefined) delete parent[key];
    else parent[key] = value;
    const { issues } = check(...resources.map((r) => (r === item ? copy : r)));
    assert.ok(
      issues.some((i) => i.file === entry(item).file && i.field && i.message),
      `${item.id} ${path} = ${JSON.stringify(value)}`,
    );
  }
});

test("reject duplicate IDs and warn when different IDs describe the same paper", () => {
  assert.ok(check(ol, ol).issues.some((i) => i.field === "/id"));
  const other = { ...ol, id: "alternate", assets: [al.assets[0]] };
  const result = check(ol, other);
  assert.deepEqual(result.issues, []);
  assert.equal(result.warnings.length, 1);
});

test("listings reject private fields, invalid audiences, contacts and reversed dates", () => {
  const errors = (changes) => validateRecords("listings", [entry({ ...listing, ...changes })]).issues;
  assert.deepEqual(errors({}), []);
  assert.deepEqual(errors({ kind: "course", audience: "general" }), []);
  for (const change of [
    { teacherPhone: "private" },
    { receipt: "private" },
    { poster: "image.jpg" },
    { banner:undefined },
    { banner:"../poster.jpg" },
    { banner:"poster.svg" },
    { feePeriod:undefined },
    { title: { ...listing.title, en: "Email me@example.org" } },
    { summary: { ...listing.summary, en: "Call 1234567890" } },
    { summary: { ...listing.summary, en: "Visit https://example.org" } },
    { audience: "general" },
    { mode: "hybrid" },
    { endsOn: "2026-12-30" },
    { subject: "unknown" },
    { startsOn: "2026-02-30" },
  ])
    assert.ok(errors(change).length, JSON.stringify(change));
});
