import { strict as assert } from "node:assert";
import { readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";

export async function checkOutput(folder, kind, base = "/", integrated = false) {
  const files = await readdir(folder, { recursive: true });
  assert.ok(files.includes("index.html"));
  const paths = new Set();
  for (const item of files) {
    if (kind === "resources" && !integrated)
      assert.doesNotMatch(item, /^(?:banners[\\/]|manifest\.json$)/);
    assert.doesNotMatch(item, /(^|[\\/])(server|node_modules|\.env)([.\\/]|$)/);
    if (/^data[\\/]library-[a-f0-9]+\.json$/.test(item)) {
      const rows = JSON.parse(await readFile(join(folder, item), "utf8"));
      assert.ok(Array.isArray(rows), "Missing search records");
      for (const row of rows) {
        assert.doesNotMatch(row.id, /^sample-/);
        assert.ok(!("assets" in row || "source" in row || "videoId" in row));
        for (const lang of ["en", "si"]) paths.add(`${base}${lang}/r/${row.id}/`);
      }
    }
    if (!item.endsWith(".html")) continue;
    const html = await readFile(join(folder, item), "utf8");
    if (kind === "resources" && !integrated) {
      assert.doesNotMatch(html, /data-listing=|listings\.sisunena\.lk|Paid advertisement|මුදල් ගෙවූ දැන්වීම/);
    }
    assert.ok(html.includes(`data-catalog="${kind}"`), "Wrong target");
    assert.ok(html.includes("<h1"), "Expected rendered HTML");
    assert.doesNotMatch(html, /EXAMPLE_ONLY_|sample-g5|sample-listing/);
    const manifest = html.match(/data-index="([^"]+)"/);
    if (manifest) {
      const chunks = JSON.parse(manifest[1].replaceAll("&quot;", '"'));
      assert.ok(chunks.length > 0);
      for (const chunk of chunks) paths.add(chunk.url);
    }
    const references = [...html.matchAll(/(?:href|src|action)="(\/[^"]*)"/g)];
    assert.ok(references.length, "Missing page assets");
    for (const [, url] of references) paths.add(url.split(/[?#]/)[0]);
  }
  for (const url of paths) {
    assert.ok(url.startsWith(base), `Wrong base for ${url}`);
    const asset = join(folder, url.slice(base.length), url.endsWith("/") ? "index.html" : "");
    assert.ok((await stat(asset)).isFile(), asset);
  }
  console.log("Verified static output", folder, base);
}
export async function checkDirectory(folder = "directory/dist", snapshot) {
  if (!snapshot) {
    const { publication, loadDirectory } = await import("./directory.mjs");
    const { records, settings } = await loadDirectory();
    snapshot = publication(records, settings);
  }
  await checkOutput(folder, "listings");
  const { today, contact, listings, demo } = snapshot;
  const ids = listings.map((row) => row.id);
  const manifest = JSON.parse(await readFile(join(folder, "manifest.json"), "utf8"));
  assert.deepEqual(manifest, { day: today, ids }, "Stale or incorrect directory manifest");
  const sitemap = await readFile(join(folder, "sitemap.xml"), "utf8");
  const expected = new Map([
    ["/", listings],
    ["/404.html", []],
  ]);
  for (const lang of ["en", "si"]) {
    expected.set(`/${lang}/`, listings);
    for (const section of ["classes", "courses"]) {
      const group = listings.filter(
        (row) => row.kind === (section === "classes" ? "tuition" : "course"),
      );
      expected.set(`/${lang}/${section}/`, group);
      for (const row of group) expected.set(`/${lang}/${section}/${row.id}/`, [row]);
    }
  }
  assert.deepEqual(
    [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).sort(),
    [...expected.keys()].filter((path) => path !== "/404.html").sort(),
  );
  for (const item of await readdir(folder, { recursive: true })) {
    assert.doesNotMatch(item, /(?:^|[\\/])(?:files|data|content|private)(?:[\\/]|$)|\.pdf$/i);
    if (!/\.(html|json|xml|js)$/.test(item)) continue;
    const source = await readFile(join(folder, item), "utf8");
    assert.doesNotMatch(
      source,
      /teacherPhone|teacherEmail|receipt|paymentProof|enquiryId|<form\b|<iframe\b|webContentLink|data-catalog="resources"/i,
    );
    if (!demo) assert.doesNotMatch(source, /example\.invalid|Local demo|demo-listing/);
    if (!item.endsWith(".html")) continue;
    const path = `/${item.replaceAll("\\", "/").replace(/index\.html$/, "")}`;
    const rows = expected.get(path);
    assert.ok(rows, `Unexpected page ${path}`);
    expected.delete(path);
    assert.deepEqual(
      [...source.matchAll(/data-listing="([^"]+)"/g)].map((m) => m[1]),
      rows.map((row) => row.id),
    );
    const label = path.startsWith("/si/") ? "මුදල් ගෙවූ දැන්වීම" : "Paid advertisement";
    assert.equal(source.split(`class="paid">${label}</span>`).length - 1, rows.length, path);
    const contacts = [...source.matchAll(/href="(?:tel|mailto):([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(contacts, /^\/(si|en)\/(classes|courses)\/.+\/$/.test(path) ? [contact] : []);
    assert.doesNotMatch(source, /<a\s[^>]*href="(?!\/(?!\/)|#|mailto:|tel:)/i);
  }
  assert.equal(expected.size, 0, "Missing directory pages");
  console.log("Verified active pages, paid labels, official contacts, manifest and sitemap.");
}
