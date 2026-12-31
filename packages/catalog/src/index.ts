/** Format versions shared by both static builds and the future desktop publisher. */
export const schemaVersions = {
  resources: 2,
  listings: 1,
} as const;

export type CatalogKind = keyof typeof schemaVersions;
export type * from "./types.ts";
export {
  reviewStatus,
  provincialLevel,
  provinces,
  subjects,
  subjectsFor,
  paperYears,
  yearCounts,
} from "./taxonomy.ts";
