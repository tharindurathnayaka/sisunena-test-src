import { subjects } from "@sisunena/catalog";
import { normalize } from "@sisunena/catalog/search";
import aliases from "../../content/taxonomy/search-aliases.json";
import { base, type Language } from "./i18n";

const key = `sisunena:${base}:recent`;
type Choice = { label: string; subject?: string };

function recent(): string[] {
  try {
    const values = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    if (Array.isArray(values)) {
      return values.filter((v) => typeof v === "string" && v.length <= 140).slice(0, 3);
    }
  } catch {
    // Browsing with storage disabled still supports subject search.
  }
  return [];
}

export function enhanceSearch(root: HTMLElement) {
  const form = root.querySelector("form");
  const input = root.querySelector("input");
  const erase = root.querySelector<HTMLButtonElement>(".erase");
  const panel = root.querySelector<HTMLElement>(".suggestions");
  const heading = root.querySelector<HTMLElement>("#choices-label");
  const list = root.querySelector<HTMLElement>("#choices");
  const forget = root.querySelector<HTMLButtonElement>(".forget");
  if (!form || !input || !erase || !panel || !heading || !list || !forget) return;
  const lang = document.documentElement.lang as Language;
  const names: Record<string, string[]> = aliases.subjects;
  const index = [...subjects].map(([subject, item]) => ({
    subject,
    label: item[lang],
    terms: [...Object.values(item), ...(names[subject] ?? [])].map(normalize),
  }));
  let choices: Choice[] = [];
  let active = -1;

  input.autocomplete = "off";
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-controls", list.id);
  const close = () => {
    active = -1;
    input.removeAttribute("aria-activedescendant");
    input.setAttribute("aria-expanded", "false");
    panel.hidden = true;
  };
  const choose = (choice: Choice) => {
    close();
    if (choice.subject) {
      const target = new URL(form.action);
      target.searchParams.set("subject", choice.subject);
      location.assign(target);
    } else {
      input.value = choice.label;
      form.requestSubmit();
    }
  };
  const show = () => {
    close();
    erase.hidden = !input.value;
    const q = normalize(input.value);
    const history = !input.value.trim();
    choices = history
      ? recent().map((label) => ({ label }))
      : q ? index.filter(({ terms }) => terms.some((term) => term.includes(q))).slice(0, 5) : [];
    if (!choices.length) return;
    heading.textContent = (history ? heading.dataset.recent : heading.dataset.subjects) ?? "";
    forget.hidden = !history;
    list.replaceChildren(...choices.map((choice, i) => {
      const row = document.createElement("div");
      row.textContent = choice.label;
      row.id = `choice-${i}`;
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", "false");
      row.addEventListener("click", () => choose(choice));
      return row;
    }));
    panel.hidden = false;
    input.setAttribute("aria-expanded", "true");
  };

  close();
  erase.hidden = !input.value;
  input.addEventListener("input", show);
  input.addEventListener("focus", show);
  input.addEventListener("click", () => { if (panel.hidden) show(); });
  input.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Escape" && !panel.hidden) {
      event.preventDefault();
      close();
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      choose(choices[active]);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (panel.hidden) show();
      if (!choices.length) return;
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      active = active < 0 && step < 0 ? choices.length - 1 : (active + step + choices.length) % choices.length;
      for (const [i, row] of [...list.children].entries()) {
        row.setAttribute("aria-selected", String(i === active));
      }
      const row = list.children[active];
      input.setAttribute("aria-activedescendant", row.id);
      row.scrollIntoView({ block: "nearest" });
    }
  });
  // Keep input focus until a pointer selection has dispatched its click.
  list.addEventListener("mousedown", (event) => event.preventDefault());
  root.addEventListener("focusout", (event) => {
    if (!root.contains(event.relatedTarget as Node | null)) close();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!root.contains(event.target as Node)) close();
  });
  erase.addEventListener("click", () => {
    input.value = "";
    input.focus();
    show();
  });
  forget.addEventListener("click", () => {
    try {
      sessionStorage.removeItem(key);
    } catch {
      // Storage access may have been revoked after loading the page.
    }
    input.focus();
    close();
  });
  form.addEventListener("submit", () => {
    close();
    const q = input.value.trim();
    if (!q) return;
    try {
      const next = [q, ...recent().filter((v) => v !== q)].slice(0, 3);
      sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Storage is optional. Let the browser submit the original form.
    }
  });
}
