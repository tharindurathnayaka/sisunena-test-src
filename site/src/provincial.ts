import { paperYears, subjectsFor } from "@sisunena/catalog";
import { resources } from "./library";
import { groups } from "./regional";

export const allGrades = [...groups.ol, ...groups.al];
export const subjects = [
  ...new Map(
    allGrades.flatMap((grade) => subjectsFor(Number(grade)).map((s) => [s.id, s] as const)),
  ).values(),
];
export const years = paperYears(resources, "provincial");
