import { archiveUrl, type Filters, media } from "./papers";
import { levels } from "./i18n";

// The generated path supplies the primary filter even without JavaScript.
export function enhanceArchive() {
  const archive = document.querySelector<HTMLElement>(".archive");
  if (!archive) return;
  const root = archive.dataset.root ?? "";
  const scope: Filters = JSON.parse(archive.dataset.scope ?? "{}");
  const params = new URLSearchParams(location.search);
  const active: Filters = {
    ...scope,
    level: scope.level ?? levels.find((id) => id === params.get("level")),
    medium: scope.medium ?? media.find((id) => id === params.get("medium")),
  };
  const links = (selector: string) => archive.querySelectorAll<HTMLAnchorElement>(selector);
  const groups = archive.querySelectorAll<HTMLElement>("[data-group]");
  const requested = scope.subject ?? params.get("subject");
  const selected = [...links("[data-group] a")].find(
    (a) =>
      a.dataset.subject === requested &&
      (!active.level || a.parentElement?.dataset.group === active.level),
  );
  if (selected) {
    active.subject = selected.dataset.subject;
    active.level = levels.find((id) => id === selected.parentElement?.dataset.group);
    const summary = archive.querySelector("summary");
    if (summary) summary.textContent = selected.textContent;
    selected.setAttribute("aria-current", "true");
  }
  for (const group of groups) group.hidden = !!active.level && group.dataset.group !== active.level;
  function setLink(a: HTMLAnchorElement, next: Filters, current: boolean) {
    a.href = archiveUrl(root, next);
    if (current) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  }
  for (const a of links("a[data-level]")) {
    const level = levels.find((id) => id === a.dataset.level);
    setLink(
      a,
      { ...active, level, subject: level === active.level ? active.subject : undefined },
      level === active.level,
    );
  }
  for (const a of links("a[data-medium]")) {
    const medium = media.find((id) => id === a.dataset.medium);
    setLink(a, { ...active, medium }, medium === active.medium);
  }
  for (const a of links("a[data-subject]")) {
    const level = levels.find((id) => id === a.parentElement?.dataset.group) ?? active.level;
    const subject = a.dataset.subject || undefined;
    setLink(a, { ...active, level, subject }, subject === active.subject && level === active.level);
  }
  const matches = (level?: string, subject?: string, medium?: string) =>
    (!active.level || active.level === level) &&
    (!active.subject || active.subject === subject) &&
    (!active.medium || active.medium === medium);
  showResults(archive, root, active.year, (year) => archiveUrl(root, { ...active, year }), matches);
}

// Reuse the archive links so removing a filter follows the same grade and subject rules.
function enhanceFilters(archive: HTMLElement) {
  const toggle = archive.querySelector<HTMLButtonElement>(".toggle-filters");
  if (toggle) {
    toggle.hidden = false;
    toggle.addEventListener("click", () => {
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!expanded));
    });
  }
  const bar = archive.querySelector<HTMLElement>(".active-filters");
  if (!bar) return;
  const controls = archive.querySelectorAll<HTMLAnchorElement>(".filters a[aria-current]");
  for (const link of controls) {
    const field = link.dataset.field;
    const name = field ?? ["level", "medium", "subject"].find((key) => link.dataset[key]);
    if (!name || (field && !link.dataset.value)) continue;
    const clear = field
      ? `[data-field="${name === "level" ? "grade" : name}"][data-value=""]`
      : `[data-${name}=""]`;
    const reset = archive.querySelector<HTMLAnchorElement>(`.filters a${clear}`);
    if (!reset) continue;
    const text = link.dataset.label ?? link.ariaLabel ?? link.textContent?.trim();
    const chip = document.createElement("a");
    chip.href = reset.pathname + reset.search;
    chip.dataset.removeFilter = name;
    chip.setAttribute("aria-label", `${bar.dataset.remove} · ${text}`);
    chip.textContent = `${text} ×`;
    bar.append(chip);
  }
  bar.hidden = !bar.childElementCount;
}

// Counts exclude the selected year so other matching years remain reachable.
export function showResults(
  archive: HTMLElement,
  root: string,
  selectedYear: string | undefined,
  url: (year: string) => string,
  matches: (
    level?: string,
    subject?: string,
    medium?: string,
    grade?: string,
    province?: string,
    term?: string,
  ) => boolean,
) {
  enhanceFilters(archive);
  const from = url(selectedYear ?? "").slice(root.length);
  const counts = new Map<string, number>();
  const facets: string[][] = JSON.parse(archive.dataset.facets ?? "[]");
  for (const [year, ...fields] of facets) {
    if (!matches(...fields)) continue;
    for (const key of ["", year]) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  for (const a of archive.querySelectorAll<HTMLAnchorElement>("a[data-year]")) {
    const year = a.dataset.year ?? "";
    const count = counts.get(year) ?? 0;
    const label = a.querySelector("span");
    if (label) label.textContent = String(count);
    a.hidden = !!year && year !== selectedYear && !count;
    a.href = url(year);
  }
  for (const group of archive.querySelectorAll<HTMLElement>(".year-group")) {
    const count = counts.get(group.dataset.groupYear ?? "") ?? 0;
    group.hidden = !count;
    const label = group.querySelector("h2 span");
    if (label) label.textContent = String(count);
    for (const row of group.querySelectorAll<HTMLElement>("[data-paper]")) {
      const { level, subject, medium, grade, province, term } = row.dataset;
      row.hidden = !matches(level, subject, medium, grade, province, term);
      const link = row.querySelector<HTMLAnchorElement>(".view-paper");
      if (link && from) link.search = new URLSearchParams({ from }).toString();
    }
  }
  const empty = archive.querySelector<HTMLElement>(".empty");
  if (empty) empty.hidden = !!counts.get(selectedYear ?? "");
}
