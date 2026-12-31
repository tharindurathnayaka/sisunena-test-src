import type { Level, Medium, Paper, Asset } from "@sisunena/catalog";
import { copy, type Language } from "./i18n";

export const media = ["si", "ta", "en"] as const;
export interface Filters {
  level?: Level;
  subject?: string;
  medium?: Medium;
  year?: string;
}
export const paperCopy = {
  en: {
    allYears: "All years",
    year: "Exam year",
    level: "Exam",
    medium: "Medium",
    subject: "Subject",
    allLevels: "All exams",
    allSubjects: "All subjects",
    allMedia: "All media",
    view: "View paper",
    files: "Paper files",
    open: "Open PDF",
    drive: "Open in Google Drive",
    download: "Download PDF",
    driveHint: "To download, choose Download in Google Drive if the owner allows it.",
    back: "Back to papers",
    credit: "Source",
    syllabus: "Syllabus",
    id: "Paper ID",
    empty: "No papers match these filters",
    select: "Choose another year or clear the filters to see more papers.",
    related: "Related papers",
    filters: "Filter papers",
  },
  si: {
    allYears: "සියලු වසර",
    year: "විභාග වසර",
    level: "විභාගය",
    medium: "මාධ්‍යය",
    subject: "විෂය",
    allLevels: "සියලු විභාග",
    allSubjects: "සියලු විෂයයන්",
    allMedia: "සියලු මාධ්‍ය",
    view: "ප්‍රශ්න පත්‍රය බලන්න",
    files: "විභාග ගොනු",
    open: "PDF විවෘත කරන්න",
    drive: "Google Drive හි විවෘත කරන්න",
    download: "PDF බාගන්න",
    driveHint: "හිමිකරු අවසර දී ඇත්නම් Google Drive හි බාගැනීමේ විකල්පය තෝරන්න.",
    back: "ප්‍රශ්න පත්‍ර වෙත ආපසු",
    credit: "මූලාශ්‍රය",
    syllabus: "විෂය නිර්දේශය",
    id: "ප්‍රශ්න පත්‍ර අංකය",
    empty: "තේරීමට ගැළපෙන ප්‍රශ්න පත්‍ර නැත",
    select: "වෙනත් වසරක් තෝරන්න හෝ සියලු තේරීම් ඉවත් කරන්න.",
    related: "ආශ්‍රිත ප්‍රශ්න පත්‍ර",
    filters: "ප්‍රශ්න පත්‍ර තෝරන්න",
  },
};

export function examDate(paper: Paper, lang: Language) {
  return paper.heldYear && paper.heldYear !== paper.year
    ? `${paper.year} · ${copy[lang].held} ${paper.heldYear}`
    : String(paper.year);
}
export function titleLanguage(paper: Paper, lang: Language): Medium {
  return [lang, paper.medium, ...media].find((code) => paper.title[code]) ?? lang;
}
export function partLabel(part: string | undefined, lang: Language) {
  if (!part) return "";
  const text = part
    .replace(/^part-/, "")
    .replaceAll("-", " ")
    .toUpperCase();
  return lang === "si" ? `${text} කොටස` : `Part ${text}`;
}
export function sizeLabel(bytes: Asset["bytes"]) {
  if (!bytes) return "";
  if (bytes < 1000) return `${bytes} B`;
  return bytes < 1000000 ? `${Math.round(bytes / 1000)} KB` : `${+(bytes / 1000000).toFixed(2)} MB`;
}

// Use a real static route for the primary choice. Only secondary filters need query parameters.
export function archiveUrl(root: string, filters: Filters) {
  const { level, subject, medium, year } = filters;
  const params = new URLSearchParams();
  let path = root;
  if (year) {
    path += `year/${year}/`;
    if (level) params.set("level", level);
    if (subject) params.set("subject", subject);
    if (medium) params.set("medium", medium);
  } else if (level) {
    path += `${level}/`;
    if (subject) path += `${subject}/`;
    if (medium) params.set("medium", medium);
  } else if (medium) {
    path += `medium/${medium}/`;
  }
  return params.size ? `${path}?${params}` : path;
}
