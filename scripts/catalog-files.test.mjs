import { strict as assert } from "node:assert";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { loadCatalog } from "@sisunena/catalog/loader";
import { catalogBuild } from "./catalog-build.mjs";
import examples from "../docs/catalog/examples.json" with { type: "json" };
import ad from "../docs/catalog/listing.example.json" with { type: "json" };

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "sisunena-catalog-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const dir of ["content/resources/paper", "content/resources/lesson", "content/listings"]) {
    await mkdir(join(root, dir), { recursive: true });
  }
  return root;
}

const paper = {
  ...examples[0],
  id: "central-maths",
  credit: "Temporary test",
  assets: [
    {
      key: "q",
      role: "questions",
      source: {
        provider: "drive",
        url: "https://drive.google.com/file/d/mock123/view",
      },
    },
  ],
};
const local = {
  ...paper,
  assets: [
    {
      key: "q",
      role: "questions",
      source: { provider: "site", path: "files/central-maths/questions.pdf" },
    },
  ],
};
const path = "content/resources/paper/central-maths.json";
const save = (root, name, data) => writeFile(join(root, name), JSON.stringify(data));

test("Drive requires no local copy and a missing site PDF stops the build hook", async (t) => {
  const root = await fixture(t);
  const beforeBuild = catalogBuild("resources", root).hooks["astro:build:start"];
  await save(root, path, paper);
  await beforeBuild();
  assert.deepEqual((await loadCatalog("resources", root)).records, [paper]);
  await save(root, path, local);
  await assert.rejects(beforeBuild, /central-maths\.json:\/assets\/0\/source\/path.*Missing PDF/);
  const folder = join(root, "site/public/files/central-maths");
  await mkdir(folder, { recursive: true });
  const pdf = join(folder, "questions.pdf");
  await writeFile(pdf, "this is not a PDF");
  await assert.rejects(beforeBuild, /Replace the file/);
  await writeFile(pdf, "%PDF-1.7\n%%EOF");
  await beforeBuild();
  await writeFile(join(folder, "extra.pdf"), "%PDF-1.7\n%%EOF");
  await assert.rejects(beforeBuild, /unreferenced/);
  const extra = {
    key: "answers",
    role: "solutions",
    source: { provider: "site", path: "files/central-maths/extra.pdf" },
  };
  await save(root, path, { ...local, assets: [...local.assets, extra] });
  await assert.rejects(beforeBuild, /Duplicate of/);
});

test("records must use one matching file and must exclude fixtures", async (t) => {
  const root = await fixture(t);
  const load = () => loadCatalog("resources", root);
  await save(root, path, examples[0]);
  await assert.rejects(load, /Remove sample data/);
  await save(root, path, { ...paper, id: "another-id" });
  await assert.rejects(load, /Match the permanent ID/);
  await save(root, path, [paper]);
  await assert.rejects(load, /must be object/);
  await writeFile(join(root, path), '{"bad":');
  await assert.rejects(load, /central-maths.json.*Correct the JSON/);
  const raw = JSON.stringify(paper).replace('"provider":', '"provider":"site","provider":');
  await writeFile(join(root, path), raw);
  await assert.rejects(load, /keep only one "provider"/);
  await save(root, path, { ...paper, year: undefined });
  await assert.rejects(load, /central-maths.json:\/year.*required/);
  await save(root, path, paper);
  await save(root, "content/resources/lesson/central-maths.json", paper);
  await assert.rejects(load, /Move the file/);
});

test("only records for the current site can block its build", async (t) => {
  const root = await fixture(t);
  const dir = catalogBuild("listings", root).hooks["astro:build:start"];
  const file = "content/listings/tuition-ad.json";
  await save(root, file, { ...ad, id: "tuition-ad", receipt: "sensitive" });
  await assert.rejects(dir, /tuition-ad.json:\/receipt.*Remove/);
  assert.deepEqual((await loadCatalog("resources", root)).records, []);
  await save(root, file, { ...ad, id: "tuition-ad" });
  await assert.rejects(dir, /poster.jpg/);
  await mkdir(join(root, "content/banners/tuition-ad"), { recursive: true });
  const poster = join(root, "content/banners/tuition-ad/poster.jpg");
  await writeFile(poster, "invalid image");
  await assert.rejects(dir, /poster.jpg/);
  await sharp({ create: { width: 120, height: 150, channels: 3, background: "blue" } })
    .jpeg()
    .toFile(poster);
  await save(root, path, local);
  await dir();
  assert.equal((await loadCatalog("listings", root)).records.length, 1);
});
