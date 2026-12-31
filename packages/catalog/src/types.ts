export type Level = "grade5" | "ol" | "al";
export type Medium = "en" | "si" | "ta";
export type Series = "national" | "provincial";
export type Source =
  | { provider: "drive"; url: string; webContentLink?: string }
  | { provider: "site"; path: string }
  | { provider: "youtube"; videoId: string };

export interface Asset {
  key: string;
  role: "questions" | "solutions" | "scheme" | "video" | "practice" | "notes" | "transcript";
  part?: string;
  bytes?: number;
  seconds?: number;
  source: Source;
}

interface LearningItem {
  version: 2;
  id: string;
  title: Partial<Record<Medium, string>>;
  aliases?: string[];
  credit: string;
  updated: string;
  subject: string;
  medium: Medium;
  level: Level;
  grade?: number;
  syllabus?: string;
  related?: string[];
  assets: Asset[];
}

export type Paper = LearningItem & { kind: "paper"; year: number; heldYear?: number } & (
    | { series: "national" }
    | {
        series: "provincial";
        grade: number;
        province: string;
        term: 1 | 2 | 3;
        medium: "si" | "en";
        level: "ol" | "al";
      }
  );
export type Lesson = LearningItem & {
  kind: "lesson";
  topic: string;
  summary?: Partial<Record<Medium, string>>;
  goals?: Partial<Record<Medium, string[]>>;
};
export type Resource = Paper | Lesson;

type Bilingual = Record<"si" | "en", string>;
export interface Listing {
  version: 1;
  id: string;
  banner: "poster.jpg" | "poster.jpeg" | "poster.png" | "poster.webp";
  feeLkr?: number;
  feePeriod?: "month" | "course" | "session";
  kind: "tuition" | "course";
  audience: Level | "general";
  title: Bilingual;
  summary: Bilingual;
  subject: string;
  medium: Medium[];
  mode: "online" | "in-person" | "hybrid";
  area?: Bilingual;
  schedule: Bilingual;
  startsOn: string;
  endsOn: string;
}

export interface Catalogs {
  resources: Resource;
  listings: Listing;
}
