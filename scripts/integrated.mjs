import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { resolve, join } from "node:path";
import { build } from "astro";
import { catalogBuild } from "./catalog-build.mjs";
import { directoryBuild, loadDirectory, publication } from "./directory.mjs";
import { checkOutput } from "./output.mjs";

// Opt-in host build only. The Pages configuration never loads this integration.
export async function buildIntegrated(options = {}) {
  const { root, now, demo = false } = options;
  const outDir = demo ? options.outDir : resolve("site/dist-integrated");
  await build({
    root: resolve("site"),
    configFile: false,
    outDir,
    base: "/",
    site: demo ? "https://example.invalid" : "https://www.sisunena.lk",
    integrations: [catalogBuild("resources"), directoryBuild({ root, now, demo, integrated: true })],
    logLevel: "silent",
  });
  await checkOutput(outDir, "resources", "/", true);
  const checked = await loadDirectory(root);
  const { listings, today, contact } = publication(checked.records, checked.settings, now, demo);
  const manifest = JSON.parse(await readFile(join(outDir, "manifest.json"), "utf8"));
  assert.deepEqual(manifest, { day: today, ids: listings.map((row) => row.id) });
  const expected = [];
  for (const row of listings) {
    const key = `${row.id}-${row.bannerHash.slice(0, 16)}`;
    expected.push(`${key}.webp`, `${key}-card.webp`);
  }
  const files = await readdir(outDir);
  assert.deepEqual(
    files.includes("banners") ? (await readdir(join(outDir, "banners"))).sort() : [],
    expected.sort(),
  );
  const sitemap = await readFile(join(outDir, "sitemap.xml"), "utf8");
  for (const lang of ["en", "si"]) {
    for (const [section, kind] of [
      ["classes", "tuition"],
      ["courses", "course"],
    ]) {
      const dir = join(outDir, lang, section);
      const group = listings.filter((row) => row.kind === kind);
      assert.deepEqual(
        (await readdir(dir)).sort(),
        ["index.html", ...group.map((row) => row.id)].sort(),
      );
      const index = await readFile(join(dir, "index.html"), "utf8");
      assert.deepEqual(
        [...index.matchAll(/data-listing="([^"]+)"/g)].map((m) => m[1]),
        group.map((row) => row.id),
      );
      for (const row of group) {
        const path = `/${lang}/${section}/${row.id}/`;
        assert.ok(index.includes(`href="${path}"`) && sitemap.includes(path), path);
        const detail = await readFile(join(dir, row.id, "index.html"), "utf8");
        assert.ok(detail.includes(`data-listing="${row.id}"`));
        assert.deepEqual(
          [...detail.matchAll(/href="(?:tel|mailto):([^"]+)"/g)].map((m) => m[1]),
          [contact],
        );
        assert.doesNotMatch(
          detail,
          /teacherPhone|teacherEmail|receipt|paymentProof|enquiryId|<iframe\b/i,
        );
      }
    }
  }
  console.log("Verified integrated galleries, banners, detail pages, contact and expiry manifest.");
}
