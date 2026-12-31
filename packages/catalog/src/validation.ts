import { Ajv2020, type ErrorObject } from "ajv/dist/2020.js";
import { fullFormats } from "ajv-formats/dist/formats.js";
import resourceSchema from "../../../docs/catalog/resource.schema.json" with { type: "json" };
import listingSchema from "../../../docs/catalog/listing.schema.json" with { type: "json" };
import { schemaVersions, type CatalogKind } from "./index.ts";
import { provinces, subjectsFor } from "./taxonomy.ts";
import type { Catalogs, Resource, Listing, Source } from "./types.ts";

export const schemas = { resources: resourceSchema, listings: listingSchema };
const provinceCodes = resourceSchema.properties.province.enum;
if (provinces.size !== provinceCodes.length || provinceCodes.some((id) => !provinces.has(id))) {
  throw new Error("content/taxonomy/catalog.json:/provinces — Match the nine resource schema codes.");
}

// Parent fields are referenced by conditional subschemas in the supplied contracts.
const ajv = new Ajv2020({
  strict: true,
  strictTypes: false,
  strictRequired: false,
  allErrors: true,
  formats: { date: fullFormats.date },
});
const checks = {
  resources: ajv.compile<Resource>(resourceSchema),
  listings: ajv.compile<Listing>(listingSchema),
};
for (const kind of ["resources", "listings"] as const) {
  if (schemas[kind].properties.version.const !== schemaVersions[kind]) {
    throw new Error(`Update the ${kind} schema version before building.`);
  }
}

export interface Entry<T = unknown> {
  file: string;
  data: T;
}
export interface Issue {
  file: string;
  field: string;
  message: string;
}

function describe(error: ErrorObject): [string, string] {
  const { keyword, instancePath, params } = error;
  if (keyword === "required")
    return [`${instancePath}/${params.missingProperty}`, "Add this required field."];
  if (keyword === "additionalProperties")
    return [`${instancePath}/${params.additionalProperty}`, "Remove this unsupported field."];
  if (keyword === "enum") return [instancePath, `Choose one of: ${params.allowedValues.join(", ")}.`];
  if (keyword === "const") return [instancePath, `Use ${params.allowedValue}.`];
  if (keyword === "false schema") return [instancePath, "Remove this field for the selected type."];
  if (keyword === "contains")
    return [instancePath, "Add questions for a paper or notes or video for a lesson."];
  if (keyword === "format") return [instancePath, "Use a valid YYYY-MM-DD date."];
  if (keyword === "oneOf" && instancePath.endsWith("/source")) {
    return [instancePath, "Choose one site PDF path or one Google Drive file-view URL."];
  }
  return [instancePath || "/", `Correct this value. It ${error.message}.`];
}

export function sourceKey(source: Source) {
  switch (source.provider) {
    case "site":
      return source.path;
    case "youtube":
      return `youtube:${source.videoId}`;
    case "drive":
      return `drive:${new URL(source.url).pathname.split("/")[3]}`;
  }
}

// No filesystem or network access here. The editor can check a draft in memory.
export function validateRecords<K extends CatalogKind>(kind: K, entries: Entry[]) {
  const issues: Issue[] = [];
  const warnings: Issue[] = [];
  const accepted: Entry<Catalogs[K]>[] = [];
  const ids = new Map<string, string>();
  const sources = new Map<string, string>();
  const editions = new Map<string, string>();
  const validate = checks[kind];

  for (const { file, data } of entries) {
    const fail = (field: string, message: string) => issues.push({ file, field, message });
    if (!validate(data)) {
      for (const error of validate.errors ?? []) {
        // Ajv reports every failed branch. Avoid suggesting that a valid Drive field be removed.
        if (error.keyword === "if" || error.schemaPath.includes("/oneOf/")) continue;
        if (
          error.instancePath.includes("/source") &&
          validate.errors?.some(
            (e) => e.keyword === "oneOf" && error !== e && error.instancePath.startsWith(e.instancePath),
          )
        )
          continue;
        fail(...describe(error));
      }
      continue;
    }
    const prior = ids.get(data.id);
    if (prior) fail("/id", `Already used in ${prior}. Pick a unique permanent ID.`);
    ids.set(data.id, file);
    accepted.push({ file, data: data as Catalogs[K] });

    if ("audience" in data) {
      for (const key of ["id", "subject", "title", "summary", "schedule", "area"] as const) {
        const value = data[key];
        const fields = typeof value === "string" ? { code: value } : value;
        for (const [lang, raw] of Object.entries(fields ?? {})) {
          const text = raw.normalize("NFKC").replace(/\p{Cf}/gu, "");
          if (
            /(?:\p{Nd}[\s().+,_-]*){7}|[@#:/\\<>]|[.][a-z]{2,}\b|[.]\s+(?:lk|com|net|org)\b/iu.test(text) ||
            /\b(?:whatsapp|telegram|instagram|facebook|tiktok|mailto|https?|www)\b|\b(?:dot|\[dot\])\s+(?:com|lk|net|org)\b/i.test(text)
          ) {
            fail(`/${key}${lang === "code" ? "" : `/${lang}`}`, "Remove contact details, handles and links.");
          }
        }
      }
      if (data.startsOn > data.endsOn) fail("/endsOn", "Choose a date on or after startsOn.");
      if (
        data.audience !== "general" &&
        !subjectsFor(data.audience).some((s) => s.id === data.subject)
      ) {
        fail("/subject", `Choose a subject for ${data.audience} or update the subject list.`);
      }
      continue;
    }
    const group = data.kind === "paper" && data.series === "provincial" ? data.grade : data.level;
    if (!subjectsFor(group).some((s) => s.id === data.subject)) {
      fail("/subject", `Choose a subject for ${group} or update the subject list.`);
    }
    if (data.kind === "paper") {
      const region = data.series === "provincial" ? [data.province, data.term] : [];
      const edition = JSON.stringify([
        data.series,
        data.level,
        data.grade,
        data.subject,
        data.medium,
        data.year,
        data.syllabus,
        ...region,
      ]);
      const match = editions.get(edition);
      if (match)
        warnings.push({
          file,
          field: "/year",
          message: `Check for a duplicate paper in ${match}.`,
        });
      editions.set(edition, file);
    }
    const keys = new Set<string>();
    for (const [index, asset] of data.assets.entries()) {
      const path = `/assets/${index}`;
      if (keys.has(asset.key)) fail(`${path}/key`, "Give each asset a unique key.");
      keys.add(asset.key);
      const source = asset.source;
      if (source.provider === "drive" && source.webContentLink) {
        const view = new URL(source.url);
        const download = new URL(source.webContentLink).searchParams;
        const allowed = ["id", "export", "resourcekey"];
        if (
          [...download.keys()].some(
            (key) => !allowed.includes(key) || download.getAll(key).length !== 1,
          ) ||
          download.get("id") !== view.pathname.split("/")[3] ||
          download.get("export") !== "download" ||
          download.get("resourcekey") !== view.searchParams.get("resourcekey")
        ) {
          fail(
            `${path}/source/webContentLink`,
            "Use a public Drive download link for this file and resource key, or omit it.",
          );
        }
      }
      if (asset.source.provider === "site" && !asset.source.path.startsWith(`files/${data.id}/`)) {
        fail(`${path}/source/path`, `Store this PDF under files/${data.id}/.`);
      }
      const key = sourceKey(asset.source);
      const first = sources.get(key);
      if (first)
        fail(
          `${path}/source`,
          `File already used by ${first}. Remove the duplicate or link the related record.`,
        );
      sources.set(key, `${file}:${path}`);
    }
  }
  for (const { file, data } of accepted) {
    if (!("assets" in data)) continue;
    data.related?.forEach((id, i) => {
      if (id === data.id || !ids.has(id)) {
        issues.push({
          file,
          field: `/related/${i}`,
          message: `Replace "${id}" with a different existing resource ID.`,
        });
      }
    });
  }
  return { entries: accepted, issues, warnings };
}
