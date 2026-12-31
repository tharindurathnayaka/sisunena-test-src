import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { searchRecord, type RecordItem } from "@sisunena/catalog/search";
import { resources } from "./library";

function partition(rows: RecordItem[]): { file: string; body: string; count: number }[] {
  const body = JSON.stringify(rows);
  if (rows.length > 1 && gzipSync(body).length > 150_000) {
    const mid = Math.ceil(rows.length / 2);
    return [...partition(rows.slice(0, mid)), ...partition(rows.slice(mid))];
  }
  const version = createHash("sha256").update(body).digest("hex").slice(0, 16);
  return [{ file: `library-${version}.json`, body, count: rows.length }];
}
export const chunks = partition(
  resources
    .map(searchRecord)
    .sort(
      (a, b) =>
        a.kind.localeCompare(b.kind) || a.level.localeCompare(b.level) || a.id.localeCompare(b.id),
    ),
);
