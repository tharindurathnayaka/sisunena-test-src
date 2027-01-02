import { randomUUID } from "node:crypto";
import { join, dirname } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { digest, revision } from "../../scripts/release.mjs";
import { blank } from "./model.mjs";

// Rebuild an editable draft and the exact conflict-check baseline from one remote commit.
export async function importResource(store, provider, metadata) {
  const match = /^content\/resources\/(paper|lesson)\/([a-z][a-z0-9-]*)\.json$/.exec(metadata);
  if (!match) throw new Error("Select an existing paper or lesson.");
  const [, kind, resource] = match;
  const merge = await provider.head();
  const bytes = await provider.read(metadata, merge);
  if (!bytes) throw new Error("Resource no longer exists. Refresh the list.");
  const record = JSON.parse(bytes);
  const type = kind === "lesson" ? "lesson" : record.series;
  if (
    record.id !== resource ||
    record.kind !== kind ||
    !["lesson", "national", "provincial"].includes(type) ||
    (kind === "paper" && type === "lesson") ||
    record.version !== 2
  )
    throw new Error("Unexpected catalog record.");
  const draft = blank(type, record.updated);
  for (const name of [
    "id",
    "title",
    "medium",
    "subject",
    "level",
    "credit",
    "topic",
    "summary",
    "province",
    "year",
    "heldYear",
    "grade",
    "term",
    "aliases",
    "related",
  ]) {
    const value = record[name];
    if (value !== undefined)
      draft.data[name] = Array.isArray(value)
        ? value.join(", ")
        : typeof value === "number"
          ? String(value)
          : value;
  }
  const files = new Map([[metadata, bytes]]);
  draft.assets = [];
  for (const { role, part, source } of record.assets) {
    const next = { provider: source.provider };
    if (source.provider === "site") {
      const path = source.path;
      if (
        !path.startsWith("files/" + resource + "/") ||
        !/^files\/[a-z0-9-]+\/[a-z0-9-]+\.pdf$/.test(path)
      )
        throw new Error("Unexpected website PDF path.");
      const data = await provider.read("site/public/" + path, merge);
      if (!data) throw new Error("Missing website PDF.");
      next.file = {
        ...(await store.upload(data, "pdf")),
        name: path.split("/").at(-1),
      };
      files.set("site/public/" + path, data);
    } else if (source.provider === "drive")
      Object.assign(next, {
        url: source.url,
        download: source.webContentLink ?? "",
        checked: false,
      });
    else if (source.provider === "youtube")
      Object.assign(next, { video: source.videoId, checked: false });
    else throw new Error("Unexpected storage provider.");
    draft.assets.push({ role, part: part ?? "", source: next });
  }
  const key = randomUUID(),
    hashes = {};
  for (const [path, data] of files) {
    const file = join(store.storage, "prepared", key, "files", path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, data, { flag: "wx" });
    hashes[path] = digest(data);
  }
  await store.save(draft);
  return {
    id: randomUUID(),
    created: new Date().toISOString(),
    action: "import",
    stage: "imported",
    merge,
    resource,
    after: {
      key,
      resource,
      metadata,
      draft: draft.key,
      hashes,
      revision: revision(hashes),
    },
  };
}
