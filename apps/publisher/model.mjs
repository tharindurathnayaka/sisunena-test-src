export const types = {
  national: "Past paper",
  provincial: "Provincial paper",
  lesson: "Lesson",
  tuition: "Tuition class",
  course: "Course",
};
export const media = { en: "English", si: "Sinhala", ta: "Tamil" };
export const levels = { grade5: "Grade 5", ol: "O/L", al: "A/L" };
export const roles = {
  questions: "Question paper",
  solutions: "Solutions",
  scheme: "Marking scheme",
  notes: "Lesson notes",
  video: "Video",
  practice: "Practice",
  transcript: "Transcript",
};
export const commercial = (type) => ["tuition", "course"].includes(type);
export const isPaper = (type) => ["national", "provincial"].includes(type);
export const blankSource = (provider) =>
  provider === "drive"
    ? { provider, url: "", download: "", checked: false }
    : provider === "site"
      ? { provider }
      : { provider, video: "", checked: false };
export const asset = (role, provider = "drive") => ({ role, part: "", source: blankSource(provider) });
export function blank(type, today) {
  return {
    key: crypto.randomUUID(),
    type,
    review: false,
    data: {
      id: "",
      title: {},
      level: "ol",
      grade: "6",
      subject: "",
      medium: "si",
      updated: today,
      province: "",
      term: "1",
      summary: {},
      mode: "online",
      area: {},
      schedule: {},
      languages: ["si"],
      feePeriod: "month",
    },
    assets: commercial(type) ? [] : [asset(isPaper(type) ? "questions" : "notes")],
  };
}
export function videoCode(raw) {
  const text = raw.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(text)) return text;
  try {
    const parsed = new URL(text);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) return "";
    let code = "";
    if (parsed.host === "youtu.be") code = parsed.pathname.slice(1);
    if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(parsed.host)) {
      if (parsed.pathname === "/watch") code = parsed.searchParams.get("v") ?? "";
      else code = parsed.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})$/)?.[1] ?? "";
    }
    return /^[\w-]{11}$/.test(code) ? code : "";
  } catch {
    return "";
  }
}
export const nameOf = (draft) =>
  draft.data.title.en || draft.data.title.si || draft.data.title.ta || draft.data.id || "Untitled draft";
