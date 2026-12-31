import type { Listing } from "@sisunena/catalog";

declare const __DIRECTORY__: {
  today: string;
  contact: string | null;
  listings: (Listing & { bannerHash: string })[];
  demo: boolean;
};

export const snapshot =
  typeof __DIRECTORY__ === "undefined"
    ? { today: "", contact: null, listings: [], demo: false }
    : __DIRECTORY__;
export const languages = ["en", "si"] as const;
export type Language = (typeof languages)[number];
export const sections = ["", "classes", "courses"] as const;
export type Section = (typeof sections)[number];
export function category(row: Listing): "classes" | "courses" {
  return row.kind === "tuition" ? "classes" : "courses";
}
export function link(lang: Language, section: Section = "", id?: string) {
  return `/${[lang, section, id].filter(Boolean).join("/")}/`;
}
export const pages = languages.flatMap((lang) => [
  ...sections.map((section) => ({ lang, section, id: undefined })),
  ...snapshot.listings.map((row) => ({ lang, section: category(row), id: row.id })),
]);
