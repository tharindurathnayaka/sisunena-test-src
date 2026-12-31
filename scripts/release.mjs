import { createHash } from "node:crypto";
import { readFile, writeFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { loadCatalog } from "@sisunena/catalog/loader";
import { checkOutput } from "./output.mjs";

export const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
export const revision = (hashes) =>
  digest(JSON.stringify(Object.entries(hashes).sort(([a], [b]) => a.localeCompare(b, "en"))));

export async function stamp(root, dir, commit, base = "/") {
  if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error("Expected source commit.");
  await checkOutput(dir, "resources", base);
  const { records } = await loadCatalog("resources", root);
  const expected = new Set();
  const revisions = Object.create(null);
  for (const item of records) {
    const key = `content/resources/${item.kind}/${item.id}.json`;
    const hashes = { [key]: digest(await readFile(join(root, key))) };
    for (const { source } of item.assets)
      if (source.provider === "site") {
        const path = `site/public/${source.path}`;
        hashes[path] = digest(await readFile(join(root, path)));
        if (hashes[path] !== digest(await readFile(join(dir, source.path))))
          throw new Error("Built PDF does not match source.");
        expected.add(source.path);
      }
    revisions[item.id] = revision(hashes);
  }
  for (const file of await readdir(dir, { recursive: true })) {
    const path = file.replaceAll("\\", "/");
    if (
      (/\.pdf$/i.test(path) && !expected.has(path)) ||
      /^(?:private|apps|content|banners|drafts|\.git)(?:\/|$)/.test(path)
    )
      throw new Error(`Unapproved hosting artifact path ${path}`);
  }
  const manifest = { commit, revisions };
  await writeFile(join(dir, "release.json"), JSON.stringify(manifest));
  return manifest;
}

export async function verifyDelivery(url, job, request = fetch, newer) {
  const get = (path) =>
    request(new URL(path, url), {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
  const response = await get("release.json");
  if (response.status === 404) return false;
  if (!response.ok) throw new Error("Release manifest unavailable.");
  const live = await response.json();
  if (live.commit !== job.merge && !(await newer?.(job.merge, live.commit))) return false;
  if (!live.revisions || (live.revisions[job.resource] ?? null) !== (job.after?.revision ?? null))
    throw new Error("The release does not match the proposed revision.");
  for (const lang of ["en", "si"]) {
    const page = await get(`${lang}/r/${job.resource}/`);
    if (!job.after) {
      if (page.status !== 404) throw new Error("The withdrawn address is still available.");
    } else if (!page.ok || !(await page.text()).includes(`/${lang}/r/${job.resource}/`)) {
      throw new Error("Missing or incorrect resource page.");
    }
  }
  for (const [path, hash] of Object.entries(job.after?.hashes ?? {}))
    if (path.startsWith("site/public/files/")) {
      const pdf = await get(path.slice("site/public/".length));
      if (!pdf.ok || digest(Buffer.from(await pdf.arrayBuffer())) !== hash)
        throw new Error("PDF verification failed.");
    }
  for (const path of Object.keys(job.before?.hashes ?? {})) {
    if (path.startsWith("site/public/files/") && !Object.hasOwn(job.after?.hashes ?? {}, path)) {
      const removed = await get(path.slice("site/public/".length));
      if (removed.status !== 404) throw new Error("Removed website PDF is still available.");
    }
  }
  return true;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href)
  await stamp(process.cwd(), resolve(process.argv[2]), process.env.GITHUB_SHA, process.argv[3]);
