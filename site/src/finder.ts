import {
  fields,
  prepare,
  rank,
  matches,
  type Field,
  type Filters,
  type Prepared,
  type RecordItem,
} from "@sisunena/catalog/search";
import { subjects, provinces, subjectsFor, provincialLevel } from "@sisunena/catalog";
import { copy, href, levels, type Language } from "./i18n";
import { study, displayTitle, languageFor } from "./study";
import { paperCopy } from "./papers";

const node = <T extends keyof HTMLElementTagNameMap>(tag: T, text?: string) => {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  return element;
};

export function startSearch(root: HTMLElement) {
  const lang = document.documentElement.lang as Language;
  const t = copy[lang],
    l = study[lang],
    p = paperCopy[lang];
  const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector) as T;
  const form = get<HTMLFormElement>("form");
  const input = get<HTMLInputElement>("#query");
  const sort = get<HTMLSelectElement>("[name=sort]");
  const filters = get(".fields");
  const tags = get(".tags");
  const grid = get(".find-grid");
  const header = get(".result-head h2");
  const toggle = get<HTMLButtonElement>(".filter-switch");
  const status = get(".load-status");
  const retry = get<HTMLButtonElement>(".load-status button");
  const list = get(".hits");
  const more = get<HTMLButtonElement>(".more");
  const empty = get(".empty");
  const manifest: { url: string; count: number }[] = JSON.parse(root.dataset.index ?? "[]");
  let index: Prepared[] = [];
  let results: RecordItem[] = [];
  let active: Filters = {};
  let query = "";
  const selected = (key: Field) => active[key]?.[0];
  const labels: Record<Field, string> = {
    kind: l.type,
    series: l.series,
    level: p.level,
    grade: t.grade,
    subject: p.subject,
    medium: p.medium,
    province: t.province,
    term: t.term,
    year: p.year,
    syllabus: p.syllabus,
    answer: l.answers,
    topic: l.topic,
    format: l.format,
  };
  const names: Record<string, string> = {
    grade5: t.grade5,
    ol: t.ol,
    al: t.al,
    ...t.medium,
    ...{
      national: l.national,
      provincial: l.provincial,
      paper: l.paper,
      lesson: l.lesson,
      yes: l.yes,
      no: l.no,
      scheme: t.scheme,
      solutions: t.solutions,
      video: t.video,
      document: l.document,
    },
  };
  function name(key: Field, value: string) {
    if (key === "subject") return subjects.get(value)?.[lang] ?? value;
    if (key === "province") return provinces.get(value)?.[lang] ?? value;
    if (key === "topic" || key === "syllabus") return value.replaceAll("-", " ");
    return Object.hasOwn(names, value) ? names[value] : value;
  }
  function choices(key: Field): string[] {
    const series = selected("series");
    const grade = selected("grade");
    const level = levels.find((id) => id === selected("level"));
    switch (key) {
      case "kind":
        return ["paper", "lesson"];
      case "series":
        return ["national", "provincial"];
      case "level":
        return series === "provincial" ? ["ol", "al"] : [...levels];
      case "grade":
        return [6, 7, 8, 9, 10, 11, 12, 13]
          .filter((g) => !level || provincialLevel(g) === level)
          .map(String);
      case "subject": {
        if (series === "provincial") {
          const grades = grade ? [grade] : choices("grade");
          return [...new Set(grades.flatMap((g) => subjectsFor(Number(g)).map((s) => s.id)))];
        }
        return level ? subjectsFor(level).map((s) => s.id) : [...subjects.keys()];
      }
      case "medium":
        return series === "provincial" ? ["si", "en"] : ["si", "ta", "en"];
      case "province":
        return [...provinces.keys()];
      case "term":
        return ["1", "2", "3"];
      case "answer":
        return ["yes", "no", "scheme", "solutions"];
      case "format":
        return ["video", "document"];
      default: {
        const ids = new Set<string>();
        for (const { item } of index)
          if (item[key] != null && (!series || item.series === series)) ids.add(String(item[key]));
        return [...ids].sort((a, b) => (key === "year" ? Number(b) - Number(a) : a.localeCompare(b)));
      }
    }
  }
  function reconcile(changed?: Field) {
    const paperFields: Field[] = ["series", "year", "answer", "syllabus", "province", "grade", "term"];
    if (changed === "kind" || changed === "series") {
      if (changed === "series" && selected("series")) active.kind = ["paper"];
      if (changed === "kind" && selected("kind") !== "paper")
        for (const field of paperFields) delete active[field];
      if (selected("kind") !== "lesson") {
        delete active.topic;
        delete active.format;
      }
    }
    if (selected("kind") === "lesson") {
      for (const key of paperFields) delete active[key];
    } else if (selected("series") !== "provincial") {
      delete active.province;
      delete active.term;
      delete active.grade;
    }
    if (selected("kind") === "paper" || selected("series")) {
      delete active.format;
      delete active.topic;
    }
    for (const field of ["level", "grade", "subject"] as const) {
      if (active[field] && !choices(field).includes(selected(field) ?? "")) delete active[field];
    }
  }
  function restore() {
    const params = new URLSearchParams(location.search);
    input.value = query = params.get("q")?.trim() ?? "";
    sort.value = ["newest", "updated"].includes(params.get("sort") ?? "")
      ? (params.get("sort") ?? "")
      : "relevance";
    active = {};
    for (const key of fields) {
      const values = [...new Set(params.getAll(key).filter(Boolean))];
      if (values.length)
        active[key] = key === "medium" || key === "format" ? values : values.slice(0, 1);
    }
    if (!active.series && (active.province || active.grade || active.term))
      active.series = ["provincial"];
    if (!active.kind && (active.format || active.topic)) active.kind = ["lesson"];
    reconcile();
  }
  function updateUrl() {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    for (const key of fields) for (const value of active[key] ?? []) params.append(key, value);
    if (sort.value !== "relevance") params.set("sort", sort.value);
    const path = location.pathname + (params.size ? `?${params}` : "");
    if (path !== location.pathname + location.search) history.pushState(null, "", path);
    render();
  }
  function change(key: Field, value: string, multi = false) {
    const values = new Set(multi ? active[key] : []);
    if (values.has(value)) values.delete(value);
    else if (value) values.add(value);
    if (values.size) active[key] = [...values];
    else delete active[key];
    reconcile(key);
    updateUrl();
  }
  function tag(text: string, remove: () => void) {
    const button = node("button", `${text} ×`);
    button.type = "button";
    button.setAttribute("aria-label", `${l.remove} · ${text}`);
    button.onclick = () => {
      remove();
      header.tabIndex = -1;
      header.focus();
    };
    tags.append(button);
  }
  function controls(candidates: RecordItem[]) {
    const kind = selected("kind");
    const regional = selected("series") === "provincial";
    const isLesson = kind === "lesson";
    const focus = document.activeElement?.id;
    filters.replaceChildren();
    tags.replaceChildren();
    if (query)
      tag(query, () => {
        query = input.value = "";
        updateUrl();
      });
    for (const key of fields) {
      for (const value of active[key] ?? []) {
        tag(`${labels[key]} · ${name(key, value)}`, () =>
          change(key, isMulti(key) ? value : "", isMulti(key)),
        );
      }
      if (isLesson && ["series", "year", "answer", "syllabus"].includes(key)) continue;
      if (!isLesson && ["topic", "format"].includes(key)) continue;
      if (!regional && ["province", "term", "grade"].includes(key)) continue;
      const values = choices(key);
      if (!values.length && !active[key]) continue;
      // Count each facet once, excluding its current selection.
      const counts = new Map<string, number>();
      for (const row of candidates) {
        if (!matches(row, active, key)) continue;
        const data = row[key];
        if (data === undefined) continue;
        for (const value of Array.isArray(data) ? data : [String(data)])
          counts.set(value, (counts.get(value) ?? 0) + 1);
      }
      const count = (value: string) => counts.get(value) ?? 0;
      if (isMulti(key)) {
        const field = node("fieldset");
        field.append(node("legend", labels[key]));
        for (const value of values) {
          const label = node("label");
          const box = node("input");
          box.type = "checkbox";
          box.name = key;
          box.value = value;
          box.id = `filter-${key}-${value}`;
          box.checked = active[key]?.includes(value) ?? false;
          box.onchange = () => change(key, value, true);
          label.append(box, node("span", name(key, value)), node("small", String(count(value))));
          field.append(label);
        }
        filters.append(field);
      } else {
        const label = node("label", labels[key]);
        const select = node("select");
        select.name = key;
        select.id = `filter-${key}`;
        select.add(new Option(t.all, ""));
        for (const value of new Set([...values, ...(active[key] ?? [])])) {
          select.add(new Option(`${name(key, value)} (${count(value)})`, value));
        }
        select.value = selected(key) ?? "";
        select.onchange = () => change(key, select.value);
        label.append(select);
        filters.append(label);
      }
    }
    if (focus?.startsWith("filter-")) document.getElementById(focus)?.focus({ preventScroll: true });
    get(".filter-switch span").textContent = Object.keys(active).length
      ? String(Object.keys(active).length)
      : "";
  }
  function isMulti(key: Field) {
    return key === "medium" || key === "format";
  }
  function appendPage() {
    const start = list.children.length;
    for (const item of results.slice(start, start + 20)) {
      const card = node("article");
      card.dataset.resource = item.id;
      const collection = item.kind === "lesson" ? "lessons" : item.series === "provincial" ? "provinces" : "papers";
      card.dataset.type = collection;
      const meta = node("div");
      meta.className = "hit-meta";
      meta.append(node("strong", t[collection]));
      if (item.year)
        meta.append(
          node(
            "span",
            [item.year, item.heldYear && item.heldYear !== item.year && `${t.held} ${item.heldYear}`]
              .filter(Boolean)
              .join(" · "),
          ),
        );
      meta.append(node("span", t.medium[item.medium]));
      const heading = node("h3");
      const link = node("a", displayTitle(item, lang));
      link.lang = languageFor(item.title, item.medium, lang);
      link.href = `${href(lang, `r/${item.id}`)}?${new URLSearchParams({ results: location.search.slice(1) })}`;
      heading.append(link);
      const metadata = [
        t[item.level],
        subjects.get(item.subject)?.[lang],
        item.province && provinces.get(item.province)?.[lang],
        item.grade && `${t.grade} ${item.grade}`,
        item.term && `${t.term} ${item.term}`,
        item.syllabus?.replaceAll("-", " "),
        item.topic?.replaceAll("-", " "),
        ...(item.format ?? []).map((f) => name("format", f)),
        ...(item.answer ?? []).filter((a) => a !== "yes").map((a) => name("answer", a)),
      ].filter(Boolean);
      card.append(meta, heading, node("p", metadata.join(" · ")));
      list.append(card);
    }
    more.hidden = list.children.length >= results.length;
    if (start) list.children[start]?.querySelector("a")?.focus();
  }
  function render() {
    for (const a of document.querySelectorAll<HTMLAnchorElement>(".languages a"))
      a.search = location.search;
    const candidates = rank(index, query, sort.value);
    const conflict = selected("series") === "provincial" && !!active.medium?.includes("ta");
    results = candidates.filter((r) => matches(r, active));
    controls(candidates);
    get(".conflict").hidden = !conflict;
    list.replaceChildren();
    header.textContent = `${l.count} (${results.length})`;
    empty.hidden = results.length > 0;
    get(".empty h3").textContent = index.length ? t.noResults : t.empty;
    get(".empty p").textContent = index.length ? l.relax : t.soon;
    appendPage();
  }
  async function load() {
    retry.hidden = true;
    status.hidden = false;
    get(".load-status p").textContent = l.loading;
    const chunks = await Promise.allSettled(
      manifest.map(async ({ url, count }) => {
        const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error("Index unavailable");
        const rows: RecordItem[] = await response.json();
        if (
          !Array.isArray(rows) ||
          rows.length !== count ||
          rows.some((r) => !r.title || !/^[a-z][a-z0-9-]*$/.test(r.id))
        )
          throw new Error("Incomplete index");
        return rows.map(prepare);
      }),
    );
    index = chunks.flatMap((chunk) => (chunk.status === "fulfilled" ? chunk.value : []));
    const failed = chunks.filter((chunk) => chunk.status === "rejected").length;
    grid.hidden = failed === chunks.length;
    status.hidden = retry.hidden = !failed;
    get(".load-status p").textContent = grid.hidden ? l.failed : l.partial;
    if (!grid.hidden) render();
  }
  form.onsubmit = (event) => {
    event.preventDefault();
    query = input.value.trim();
    updateUrl();
    if (grid.hidden) void load();
  };
  sort.onchange = updateUrl;
  more.onclick = appendPage;
  toggle.onclick = () =>
    toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true"));
  retry.onclick = () => void load();
  window.addEventListener("popstate", () => {
    restore();
    render();
  });
  restore();
  void load();
}
