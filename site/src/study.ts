import type { Resource, Medium, Lesson } from "@sisunena/catalog";
import { type Language, copy } from "./i18n";
export const study = {
  en: {
    open: "Open lesson",
    all: "All lessons",
    topic: "Topic",
    topics: "Topics",
    materials: "Lesson materials",
    goals: "What you’ll learn",
    related: "Related resources",
    back: "Back to lessons",
    results: "Back to results",
    format: "Format",
    document: "Document",
    type: "Resource type",
    paper: "Papers",
    lesson: "Lessons",
    series: "Collection",
    national: "National",
    provincial: "Provincial",
    answers: "Answers",
    yes: "With answers",
    no: "Without answers",
    filters: "Filters",
    sort: "Sort by",
    relevance: "Relevance",
    newest: "Newest exam",
    updated: "Recently updated",
    count: "Results",
    reset: "Clear all",
    remove: "Remove",
    more: "Show more",
    retry: "Retry",
    loading: "Searching the library…",
    failed: "Search is unavailable. Browse the collections below or try again.",
    partial: "Some results are unavailable. Try again to load the complete library.",
    relax: "Remove a filter above or try another subject or year.",
    unsupported:
      "Tamil medium is unavailable for provincial papers. Remove Tamil or choose Sinhala or English.",
    js: "Search requires JavaScript. Browse the collections below to find a resource.",
    issue: "Problem",
    file: "File",
    unavailable: "File unavailable",
    permission: "Access requested",
    wrong: "Incorrect material",
    report: "Copy report",
    copied: "Report copied",
    manual: "Select and copy the report below.",
    note: "Share these details privately with the Sisunena administrator. No report is sent automatically.",
    resource: "Resource ID",
    page: "Page",
    asset: "File key",
    duration: "Duration",
  },
  si: {
    open: "පාඩම බලන්න",
    all: "සියලු පාඩම්",
    topic: "මාතෘකාව",
    topics: "මාතෘකා",
    materials: "පාඩමේ ගොනු",
    goals: "ඔබ ඉගෙන ගන්නා දේ",
    related: "ආශ්‍රිත ඉගෙනුම් ද්‍රව්‍ය",
    back: "පාඩම් වෙත ආපසු",
    results: "ප්‍රතිඵල වෙත ආපසු",
    format: "ආකෘතිය",
    document: "ලේඛනය",
    type: "අන්තර්ගත වර්ගය",
    paper: "ප්‍රශ්න පත්‍ර",
    lesson: "පාඩම්",
    series: "එකතුව",
    national: "ජාතික",
    provincial: "පළාත්",
    answers: "පිළිතුරු",
    yes: "පිළිතුරු සහිත",
    no: "පිළිතුරු රහිත",
    filters: "තේරීම්",
    sort: "පිළිවෙළ",
    relevance: "අදාළත්වය",
    newest: "නවතම විභාගය",
    updated: "මෑතකදී යාවත්කාලීන කළ",
    count: "ප්‍රතිඵල",
    reset: "සියල්ල ඉවත් කරන්න",
    remove: "ඉවත් කරන්න",
    more: "තවත් පෙන්වන්න",
    retry: "නැවත උත්සාහ කරන්න",
    loading: "සොයමින් පවතී…",
    failed: "සෙවීම දැනට කළ නොහැක. පහත එකතුවක් තෝරන්න හෝ නැවත උත්සාහ කරන්න.",
    partial: "සමහර ප්‍රතිඵල ලබාගත නොහැක. සියල්ල ලබා ගැනීමට නැවත උත්සාහ කරන්න.",
    relax: "ඉහත තේරීමක් ඉවත් කරන්න හෝ වෙනත් විෂයක් හෝ වසරක් සොයන්න.",
    unsupported: "පළාත් ප්‍රශ්න පත්‍ර දෙමළ මාධ්‍යයෙන් නොමැත. දෙමළ තේරීම ඉවත් කරන්න හෝ සිංහල හෝ ඉංග්‍රීසි තෝරන්න.",
    js: "සෙවීම සඳහා JavaScript අවශ්‍ය වේ. පහත එකතුවක් තෝරන්න.",
    issue: "ගැටලුව",
    file: "ගොනුව",
    unavailable: "ගොනුව ලබාගත නොහැක",
    permission: "ප්‍රවේශයට අවසර ඉල්ලයි",
    wrong: "වැරදි අන්තර්ගතය",
    report: "වාර්තාව පිටපත් කරන්න",
    copied: "වාර්තාව පිටපත් කරන ලදී",
    manual: "පහත වාර්තාව තෝරා පිටපත් කරන්න.",
    note: "මෙම තොරතුරු සිසුනැණ පරිපාලක වෙත පෞද්ගලිකව යවන්න. වාර්තාව ස්වයංක්‍රීයව යැවෙන්නේ නැත.",
    resource: "අන්තර්ගත අංකය",
    page: "පිටුව",
    asset: "ගොනු කේතය",
    duration: "කාලය",
  },
};
export function languageFor<T>(values: Partial<Record<Medium, T>>, medium: Medium, lang: Language) {
  const order: Medium[] = [lang, medium, "en", "si", "ta"];
  return order.find((code) => values[code] !== undefined) ?? lang;
}
export function displayTitle(item: Pick<Resource, "title" | "medium">, lang: Language) {
  return item.title[languageFor(item.title, item.medium, lang)] ?? "";
}
export function formats(lesson: Lesson, lang: Language) {
  const t = copy[lang];
  return [
    ...new Set(
      lesson.assets.map((a) =>
        a.role === "video"
          ? [
              t.video,
              a.seconds && `${Math.floor(a.seconds / 60)}:${String(a.seconds % 60).padStart(2, "0")}`,
            ]
              .filter(Boolean)
              .join(" · ")
          : t[a.role],
      ),
    ),
  ].join(" · ");
}
