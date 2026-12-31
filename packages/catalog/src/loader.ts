import { createHash } from "node:crypto";
import { lstat, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { visit } from "jsonc-parser";
import type { CatalogKind } from "./index.ts";
import { type Entry, type Issue, validateRecords } from "./validation.ts";
import type { Asset, Resource } from "./types.ts";

export function formatIssue({ file, field, message }: Issue) {
  return `${file}:${field} — ${message}`;
}

function parseItem(text: string) {
  // JSON.parse alone silently replaces an earlier property with the last value.
  const objects: Set<string>[] = [];
  visit(text, {
    onObjectBegin() {
      objects.push(new Set());
    },
    onObjectEnd() {
      objects.pop();
    },
    onObjectProperty(name, _offset, _length, line) {
      const fields = objects.at(-1);
      if (fields?.has(name)) throw new Error(`line ${line + 1}: keep only one "${name}" property.`);
      fields?.add(name);
    },
  });
  return JSON.parse(text);
}

async function filesIn(root: string, dir: string, issues: Issue[], optional = false) {
  const stats = await lstat(join(root, dir)).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT" && optional) return;
    issues.push({ file: dir, field: "/", message: "Create a readable catalog folder." });
  });
  if (!stats) return [];
  if (!stats.isDirectory()) {
    issues.push({ file: dir, field: "/", message: "Use a real folder without symlinks." });
    return [];
  }
  const entries = await readdir(join(root, dir), { withFileTypes: true });
  return entries.filter((entry) => !(entry.isFile() && entry.name === ".gitkeep"));
}

async function checkFiles(root: string, records: Entry<Resource>[], issues: Issue[]) {
  const files = new Map<string, { asset: Asset; file: string; field: string }>();
  for (const { data, file } of records) {
    data.assets.forEach((asset, i) => {
      if (asset.source.provider === "site") {
        files.set(asset.source.path, { asset, file, field: `/assets/${i}/source/path` });
      }
    });
  }
  // Inspect files as well as references because Astro copies the entire public directory.
  const base = "site/public/files";
  const hashes = new Map<string, string>();
  let total = 0;
  for (const folder of await filesIn(root, base, issues, true)) {
    const dir = `${base}/${folder.name}`;
    if (!folder.isDirectory()) {
      issues.push({ file: dir, field: "/", message: "Keep only real resource ID folders here." });
      continue;
    }
    for (const item of await filesIn(root, dir, issues)) {
      const path = `files/${folder.name}/${item.name}`;
      const diskPath = `site/public/${path}`;
      const reference = files.get(path);
      if (!item.isFile() || !reference) {
        issues.push({
          file: diskPath,
          field: "/",
          message: "Remove unreferenced files and links or add an exact site PDF reference.",
        });
        continue;
      }
      files.delete(path);
      const { file, field, asset } = reference;
      const stats = await lstat(join(root, diskPath));
      total += stats.size;
      if (!stats.isFile() || stats.nlink !== 1 || stats.size > 5_000_000) {
        issues.push({ file, field, message: "Choose a regular PDF up to 5 MB or use Drive." });
        continue;
      }
      const bytes = await readFile(join(root, diskPath));
      if (bytes.subarray(0, 5).toString() !== "%PDF-") {
        issues.push({ file, field, message: "Replace the file with a PDF." });
      }
      if (asset.bytes !== undefined && asset.bytes !== bytes.length) {
        issues.push({
          file,
          field: field.replace("/source/path", "/bytes"),
          message: `Set size to ${bytes.length} bytes.`,
        });
      }
      // Expose the measured size to the page without rewriting the catalog file.
      asset.bytes ??= bytes.length;
      const hash = createHash("sha256").update(bytes).digest("hex");
      if (hashes.has(hash))
        issues.push({ file, field, message: `Duplicate of ${hashes.get(hash)}. Keep one file.` });
      hashes.set(hash, path);
    }
  }
  if (total > 200_000_000)
    issues.push({ file: base, field: "/", message: "Move PDFs to Drive to stay within 200 MB." });
  for (const { file, field, asset } of files.values()) {
    if (asset.source.provider === "site")
      issues.push({
        file,
        field,
        message: `Missing PDF. Add site/public/${asset.source.path} or choose Drive.`,
      });
  }
}

export async function loadCatalog<K extends CatalogKind>(kind: K, root: string) {
  const issues: Issue[] = [];
  const inputs: Entry[] = [];
  const folders =
    kind === "resources"
      ? ["content/resources/paper", "content/resources/lesson"]
      : ["content/listings"];
  for (const dir of folders) {
    for (const entry of await filesIn(root, dir, issues)) {
      const file = `${dir}/${entry.name}`;
      if (!entry.isFile() || !entry.name.endsWith(".json")) {
        issues.push({ file, field: "/", message: "Use one regular <id>.json file per item." });
        continue;
      }
      try {
        const text = await readFile(join(root, file), "utf8");
        inputs.push({ file, data: parseItem(text.replace(/^\uFEFF/, "")) });
      } catch (err) {
        issues.push({
          file,
          field: "/",
          message: `Correct the JSON file. ${err instanceof Error ? err.message : "Unable to read."}`,
        });
      }
    }
  }
  const checked = validateRecords(kind, inputs);
  issues.push(...checked.issues);
  const resources: Entry<Resource>[] = [];
  for (const { file, data } of checked.entries) {
    if (!file.endsWith(`/${data.id}.json`)) {
      issues.push({
        file,
        field: "/id",
        message: `Match the permanent ID and filename ${data.id}.json.`,
      });
    }
    if (
      data.id.startsWith("sample-") ||
      /EXAMPLE_ONLY_|EXAMPLE0001|Illustration only/.test(JSON.stringify(data))
    ) {
      issues.push({
        file,
        field: "/",
        message: "Remove sample data. Keep fixtures outside published content.",
      });
    }
    if ("assets" in data) {
      if (!file.startsWith(`content/resources/${data.kind}/`)) {
        issues.push({
          file,
          field: "/kind",
          message: `Move the file to content/resources/${data.kind}/.`,
        });
      }
      resources.push({ file, data });
    }
  }
  if (kind === "resources") await checkFiles(root, resources, issues);
  if (issues.length) throw new Error(issues.map(formatIssue).join("\n"));
  return { records: checked.entries.map((entry) => entry.data), warnings: checked.warnings };
}
