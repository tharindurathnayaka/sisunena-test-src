import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { workspace } from "./workspace.mjs";
import { asset, blank, blankSource } from "./model.mjs";
import { renderPreview } from "./preview.mjs";

async function local() {
  await mkdir(".astro", { recursive: true });
  const dir = await mkdtemp(resolve(".astro/editor-test-"));
  for (const path of ["content/resources/paper", "content/resources/lesson", "content/listings"])
    await mkdir(join(dir, path), { recursive: true });
  return workspace(join(dir, "private"), dir);
}
function example(type = "national") {
  const draft = blank(type, "2026-12-30");
  Object.assign(draft.data, {
    id: "math-2024",
    subject: "mathematics",
    year: "2024",
    heldYear: "2025",
    medium: "en",
    title: { en: "Mathematics", si: "ගණිතය" },
    credit: "Local author",
    province: "central",
    topic: "algebra",
  });
  draft.review = true;
  if (draft.assets.length)
    Object.assign(draft.assets[0].source, {
      url: "https://drive.google.com/file/d/review42/view",
      checked: true,
    });
  return draft;
}
async function pdf(store) {
  const doc = await PDFDocument.create();
  doc.addPage().drawText("Local sample");
  return store.upload(Buffer.from(await doc.save()), "pdf");
}

test("national and provincial archives require official year even when the sitting year exists", async () => {
  const store = await local();
  for (const type of ["national", "provincial"]) {
    const draft = example(type);
    const plan = await store.prepare(draft);
    assert.equal(plan.archive, `${type === "national" ? "papers" : "provinces"}/year/2024/`);
    assert.equal(plan.pdfBytes, 0);
    assert.deepEqual(await readdir(plan.folder), ["content"]);
    draft.data.year = "";
    await assert.rejects(store.prepare(draft), /official exam year/);
  }
});
test("a restored national draft renders the same bilingual official-year archive", async () => {
  const store = await local();
  const draft = example();
  await store.save(draft);
  const restored = await store.restore(draft.key);
  const proposal = await store.prepare(restored);
  const preview = await renderPreview(store, proposal);
  try {
    for (const lang of ["en", "si"]) {
      const archive = await fetch(`${preview.root}${lang}/papers/year/2024/`);
      assert.equal(archive.status, 200);
      const html = await archive.text();
      assert.ok(html.includes(`/${lang}/r/math-2024/`));
      assert.ok(html.includes(draft.data.title[lang]));
      assert.equal((await fetch(`${preview.root}${lang}/papers/year/2025/`)).status, 404);
    }
  } finally {
    preview.server.close();
  }
});
test("all provincial grades derive their group and restrict teaching medium", async () => {
  const store = await local(),
    draft = example("provincial");
  for (let grade = 6; grade <= 13; grade++) {
    draft.data.grade = String(grade);
    draft.data.subject = grade > 11 ? "physics" : "mathematics";
    const { report } = await store.inspect(draft);
    assert.deepEqual(report.errors, []);
    assert.equal(report.record.level, grade > 11 ? "al" : "ol");
  }
  draft.data.medium = "ta";
  await assert.rejects(store.prepare(draft), /medium/);
});
test("website, mixed and Drive-only proposals are independent and survive reopening", async () => {
  const store = await local(),
    draft = example();
  const file = await pdf(store);
  const drive = draft.assets[0].source;
  draft.assets[0].source = { provider: "site", file };
  const a = await store.prepare(draft);
  assert.equal(a.pdfBytes, file.size);
  assert.equal(a.paths.length, 2);
  assert.doesNotMatch(JSON.stringify(a.record), /drive|token/);
  draft.assets[0].source = drive;
  const b = await store.prepare(draft);
  assert.equal(b.pdfBytes, 0);
  assert.deepEqual(b.paths, [a.metadata]);
  const solution = asset("solutions", "site");
  solution.source.file = file;
  draft.assets.push(solution);
  await store.save(draft);
  const again = await store.restore(draft.key);
  assert.deepEqual((await store.inspect(again)).report, (await store.inspect(draft)).report);
  const mixed = await store.prepare(again);
  assert.equal(mixed.pdfBytes, file.size);
  assert.deepEqual(mixed.paths, [a.metadata, "site/public/files/math-2024/solutions.pdf"]);
  const data = JSON.parse(await readFile(join(mixed.folder, a.metadata)));
  assert.deepEqual(
    data.assets.map((item) => item.source.provider),
    ["drive", "site"],
  );
  assert.deepEqual(await readdir(join(store.root, "content/resources/paper")), []);
  draft.assets[0].source = solution.source;
  await assert.rejects(store.prepare(draft), /already in/);
  await assert.rejects(store.restore("../draft"), /Invalid draft/);
});
test("invalid, oversized, duplicate and unverified sources cannot be prepared", async () => {
  const store = await local(),
    draft = example();
  await assert.rejects(store.upload(Buffer.from("%PDF-1.4\n%%EOF"), "pdf"), /PDF/);
  await assert.rejects(store.upload(Buffer.alloc(5000001), "pdf"), /5 MB/);
  const src = draft.assets[0].source;
  src.checked = false;
  await assert.rejects(store.prepare(draft), /Verify public/);
  src.checked = true;
  src.download = "https://drive.google.com/uc?id=different&export=download";
  await assert.rejects(store.prepare(draft), /webContentLink/);
  src.download = "https://drive.google.com/uc?id=review42&export=download";
  assert.equal((await store.prepare(draft)).record.assets[0].source.webContentLink, src.download);
  draft.assets.push({ ...asset("solutions"), source: src });
  await assert.rejects(store.prepare(draft), /already used/);
  draft.assets.pop();
  src.url = "https://example.invalid/x";
  await assert.rejects(store.prepare(draft), /source/);
});
test("lessons use YouTube IDs only and videos cannot use a document provider", async () => {
  const store = await local(),
    draft = example("lesson");
  draft.assets[0].role = "video";
  await assert.rejects(store.prepare(draft), /source/);
  const s = blankSource("youtube");
  draft.assets[0].source = s;
  s.checked = true;
  s.video = "https://youtube.com.evil.example/watch?v=abcdefghijkl";
  await assert.rejects(store.prepare(draft), /YouTube/);
  s.video = "https://youtu.be/abcdefghijk?t=7";
  const plan = await store.prepare(draft);
  assert.equal(plan.record.assets[0].source.videoId, "abcdefghijk");
  assert.equal(plan.archive, null);
  assert.equal(plan.pdfBytes, 0);
});
test("poster stays in a future commercial proposal with an isolated bilingual preview", async () => {
  const store = await local(),
    draft = example("course");
  Object.assign(draft.data, {
    startsOn: "2028-01-01",
    endsOn: "2028-01-31",
    schedule: { si: "සති අන්තයේ", en: "Weekends" },
    summary: { en: "Guided classes", si: "ගණිත පන්ති" },
    feeLkr: "1500",
  });
  await assert.rejects(store.prepare(draft), /poster/);
  draft.banner = await store.upload(
    await sharp({ create: { width: 280, height: 310, channels: 3, background: "navy" } })
      .png()
      .toBuffer(),
    "poster",
  );
  const plan = await store.prepare(draft);
  assert.deepEqual(plan.paths, [
    "content/listings/math-2024.json",
    "content/banners/math-2024/poster.png",
  ]);
  const preview = await renderPreview(store, plan);
  try {
    for (const lang of ["en", "si"]) {
      const res = await fetch(`${preview.root + lang}/${plan.path}`);
      assert.equal(res.status, 200);
      const html = await res.text();
      assert.ok(
        html.includes("1,500") && html.includes("contact@example.invalid") && html.includes("/banners/"),
      );
    }
  } finally {
    preview.server.close();
  }
});
