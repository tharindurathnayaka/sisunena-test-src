import { paperYears, subjectsFor } from "@sisunena/catalog";
import { resources } from "./library";
import { levels } from "./i18n";
import { type Filters, media } from "./papers";

export const years = paperYears(resources, "national");
export const papers = years.flatMap((group) => group.papers);
export const routes: Filters[] = [
  {},
  ...years.map(({ year }) => ({ year: String(year) })),
  ...media.map((medium) => ({ medium })),
  ...levels.flatMap((level) => [
    { level },
    ...subjectsFor(level).map(({ id }) => ({ level, subject: id })),
  ]),
];
