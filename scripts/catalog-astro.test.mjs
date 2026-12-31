import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { build } from "astro";
import cases from "../docs/catalog/examples.json" with { type: "json" };
import { catalogBuild } from "./catalog-build.mjs";

test("Astro checks files, separates series and renders one shared source per national asset", async (t) => {
  // Astro renames generated files during the build. Keep output on the workspace drive.
  const scratch = join(process.cwd(), ".astro");
  await mkdir(scratch, { recursive: true });
  const root = await mkdtemp(join(scratch, "test-catalog-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const kind of ["paper", "lesson"]) {
    await mkdir(join(root, "content/resources", kind), { recursive: true });
  }
  const paper = {
    ...cases[4],
    id: "science-test",
    credit: "Test record",
    assets: [
      {
        key: "q",
        role: "questions",
        source: { provider: "site", path: "files/science-test/questions.pdf" },
      },
    ],
  };
  const file = join(root, "content/resources/paper/science-test.json");
  const outDir = join(root, "dist");
  const publicDir = join(root, "site/public");
  await mkdir(join(publicDir, "files/national-test"), { recursive: true });
  const path = "files/national-test/questions.pdf";
  const pdf = "%PDF-1.4\n% test signature only\n%%EOF";
  await writeFile(join(publicDir, path), pdf);
  const url = "https://drive.google.com/file/d/mock456/view?resourcekey=abc";
  const national = {
    ...cases[6],
    id: "national-test",
    credit: "Test record",
    year: 2023,
    heldYear: 2024,
    assets: [
      { key: "q", role: "questions", source: { provider: "site", path } },
      { key: "a", role: "solutions", source: { provider: "drive", url } },
    ],
  };
  await writeFile(join(root, "content/resources/paper/national-test.json"), JSON.stringify(national));
  const grade13 = {
    ...cases[5],
    id: "grade13-test",
    grade: 13,
    credit: "Test record",
    year: 2021,
    assets: [
      {
        key: "q",
        role: "questions",
        source: {
          provider: "drive",
          url: "https://drive.google.com/file/d/mock789/view",
          webContentLink: "https://drive.google.com/uc?id=mock789&export=download",
        },
      },
    ],
  };
  await writeFile(join(root, "content/resources/paper/grade13-test.json"), JSON.stringify(grade13));
  const run = () =>
    build({
      root: join(process.cwd(), "site"),
      configFile: false,
      base: "/test/",
      publicDir,
      outDir,
      logLevel: "silent",
      integrations: [catalogBuild("resources", root)],
    });
  await writeFile(file, JSON.stringify(paper));
  await assert.rejects(run, /science-test\.json:.*Missing PDF/);
  paper.assets[0].source = {
    provider: "drive",
    url: "https://drive.google.com/file/d/mock123/view",
  };
  await writeFile(file, JSON.stringify(paper));
  await run();
  for (const locale of ["", "si", "en"]) {
    const home = await readFile(join(outDir, locale, "index.html"), "utf8");
    assert.match(home, /data-catalog="resources"/);
    assert.ok(home.includes("/r/science-test/"));
    const provincial = await readFile(join(outDir, locale || "en", "r/science-test/index.html"), "utf8");
    assert.ok(provincial.includes(paper.assets[0].source.url));
    assert.ok(home.includes(`data-year="${paper.year}"`));
    assert.ok(home.includes("Test record"));
    assert.ok(!home.includes("files/science-test/"));
    assert.ok(home.includes("/r/national-test/"));
    assert.ok(!home.includes(url));
  }
  for (const locale of ["en", "si"]) {
    const detail = await readFile(join(outDir, locale, "r/national-test/index.html"), "utf8");
    assert.equal(detail.split(`href="/test/${path}"`).length, 4);
    assert.match(detail, /\sdownload(?:=|\s|>)/);
    assert.equal(detail.split(`href="${url}"`).length, 3);
    assert.ok(detail.includes(`${pdf.length} B`));
    assert.ok(detail.includes(locale === "en" ? "Worked solutions" : "විසඳුම්"));
    const archive = await readFile(join(outDir, locale, "papers/year/2023/index.html"), "utf8");
    assert.match(archive, /2023 · [^<]+ 2024/);
    assert.ok(!archive.includes("science-test"));
    const gradePage = await readFile(join(outDir, locale, "provinces/grade/13/index.html"), "utf8");
    assert.ok(gradePage.includes('data-paper="grade13-test"'));
    assert.ok(!gradePage.includes('data-paper="science-test"'));
    const gradeDetail = await readFile(join(outDir, locale, "r/grade13-test/index.html"), "utf8");
    assert.match(gradeDetail, /\/uc\?id=mock789&(?:amp;)?export=download/);
    assert.ok(!gradeDetail.includes("/files/grade13-test/"));
    await assert.rejects(readFile(join(outDir, locale, "papers/year/2024/index.html")), {
      code: "ENOENT",
    });
  }
  assert.equal(await readFile(join(outDir, path), "utf8"), pdf);
});
