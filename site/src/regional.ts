import { showResults } from "./archive";
export const regionalKeys = ["year", "province", "grade", "level", "subject", "medium", "term"] as const;
type Field = (typeof regionalKeys)[number];
export type Choice = Partial<Record<Field, string>>;
export const groups = { ol: ["6", "7", "8", "9", "10", "11"], al: ["12", "13"] };

export function regionUrl(root: string, choice: Choice) {
  let path = "";
  const params = new URLSearchParams();
  for (const key of regionalKeys) {
    const value = choice[key];
    if (!value) continue;
    if (!path) path = key === "province" ? `${value}/` : `${key}/${value}/`;
    else params.set(key, value);
  }
  return root + path + (params.size ? `?${params}` : "");
}

function levelOf(grade: string) {
  return groups.ol.includes(grade) ? "ol" : "al";
}

export function enhanceRegions(archive: HTMLElement) {
  const root = archive.dataset.root ?? "";
  const scope: Choice = JSON.parse(archive.dataset.scope ?? "{}");
  const params = new URLSearchParams(location.search);
  const active: Choice = { ...scope };
  const controls = [...archive.querySelectorAll<HTMLAnchorElement>("a[data-field]")];
  const years = [...archive.querySelectorAll<HTMLAnchorElement>(".years a")];
  const subjects = controls.filter((link) => link.dataset.field === "subject");
  const invalidTamil = params.get("medium") === "ta";
  let removed = invalidTamil;
  for (const key of regionalKeys) {
    if (scope[key] || !params.get(key)) continue;
    const value = params.get(key) ?? "";
    const valid =
      key === "year"
        ? years.some((a) => a.dataset.year === value)
        : controls.some((a) => a.dataset.field === key && a.dataset.value === value);
    if (valid) active[key] = value;
    else removed = true;
  }

  function eligible(link: HTMLAnchorElement, choice: Choice) {
    const grades = link.dataset.grades?.split(" ") ?? [];
    if (!link.dataset.value) return true;
    if (choice.grade) return grades.includes(choice.grade);
    return !choice.level || grades.some((grade) => levelOf(grade) === choice.level);
  }
  function reconcile(choice: Choice) {
    if (choice.grade) delete choice.level;
    if (
      choice.subject &&
      !subjects.some((link) => link.dataset.value === choice.subject && eligible(link, choice))
    ) {
      delete choice.subject;
    }
  }
  const previousSubject = active.subject;
  reconcile(active);
  const canonical = regionUrl(root, active);
  // If a shared query changes the primary archive, load its own pre-rendered rows.
  if (canonical.split("?")[0] !== location.pathname) {
    const destination = new URL(canonical, location.origin);
    if (invalidTamil) destination.searchParams.set("medium", "ta");
    location.replace(destination.pathname + destination.search + location.hash);
    return;
  }
  if (canonical !== location.pathname + location.search) {
    history.replaceState(null, "", canonical + location.hash);
    for (const a of document.querySelectorAll<HTMLAnchorElement>(".languages a"))
      a.search = location.search;
  }
  if (removed || previousSubject !== active.subject) {
    const notice = archive.querySelector<HTMLElement>(
      invalidTamil ? ".unsupported-medium" : ".removed-filter",
    );
    if (notice) notice.hidden = false;
  }
  const matches = (
    level?: string,
    subject?: string,
    medium?: string,
    grade?: string,
    province?: string,
    term?: string,
  ) =>
    (!active.level || level === active.level) &&
    (!active.subject || subject === active.subject) &&
    (!active.medium || medium === active.medium) &&
    (!active.grade || grade === active.grade) &&
    (!active.province || province === active.province) &&
    (!active.term || term === active.term);
  const counts = new Map<string, number>();
  const facets: string[][] = JSON.parse(archive.dataset.facets ?? "[]");
  for (const [year, level, subject, medium, grade, province, term] of facets) {
    if (
      (!active.year || year === active.year) &&
      matches(level, subject, medium, grade, active.province, term)
    ) {
      for (const id of ["", province]) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  const selection: string[] = [];
  for (const link of controls) {
    const field = link.dataset.field as Field;
    const value = link.dataset.value ?? "";
    const next = { ...active, [field]: value };
    if (field === "level") delete next.grade;
    if (field === "grade") delete next.level;
    reconcile(next);
    link.href = regionUrl(root, next);
    const current = (active[field] ?? "") === value && !(field === "grade" && active.level);
    if (current && value)
      selection.push(link.dataset.label ?? link.ariaLabel ?? link.textContent?.trim() ?? "");
    if (current) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
    if (field === "subject") link.hidden = !eligible(link, active);
    const count = link.querySelector("span");
    if (field === "province" && count) count.textContent = String(counts.get(value) ?? 0);
    const summary = link.closest("details")?.querySelector("summary");
    if (summary && current) summary.textContent = link.dataset.label ?? "";
  }
  const toggle = archive.querySelector<HTMLButtonElement>(".toggle-filters");
  if (toggle) {
    toggle.hidden = false;
    const summary = toggle.querySelector("small");
    if (summary) summary.textContent = selection.join(" · ");
    toggle.addEventListener("click", () =>
      toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true")),
    );
  }
  showResults(archive, root, active.year, (year) => regionUrl(root, { ...active, year }), matches);
}
