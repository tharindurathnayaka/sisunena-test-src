import { activeOn, colomboDay } from "./calendar";

const cards = document.querySelectorAll<HTMLElement>("[data-listing]");
function element(selector: string) {
  const node = document.querySelector<HTMLElement>(selector);
  if (!node) throw new Error(`Missing ${selector}`);
  return node;
}
const warning = element(".warning");
const empty = element(".vacant");
const gallery = element(".placements");

function refresh() {
  const today = colomboDay();
  if (gallery.dataset.day !== today) warning.hidden = false;
  for (const card of cards) {
    const { start, end } = card.dataset;
    if (!start || !end || !activeOn(start, end, today)) card.remove();
  }
  empty.hidden = !!document.querySelector("[data-listing]");
  const total = document.querySelector("[data-total]");
  if (total) total.textContent = String(document.querySelectorAll("[data-listing]").length);
  if (!empty.hidden && document.querySelector(".detail")) {
    document.title = `${element(".vacant h1").textContent} · Sisunena`;
    const trail = document.querySelector(".trail span");
    if (trail) trail.textContent = element(".vacant h1").textContent;
  }
}

async function checkManifest() {
  refresh();
  try {
    const response = await fetch(gallery.dataset.manifest ?? "", { cache: "no-store" });
    if (!response.ok) throw new Error();
    const { day, ids } = await response.json();
    if (day !== colomboDay() || !Array.isArray(ids)) {
      warning.hidden = false;
      return;
    }
    for (const card of cards) {
      if (!ids.includes(card.dataset.listing)) card.remove();
    }
    refresh();
  } catch {
    warning.hidden = false;
  }
}

if (gallery.dataset.manifest && cards.length) {
  refresh();
  window.addEventListener("pageshow", checkManifest);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkManifest();
  });
  setInterval(refresh, 15_000);
  setInterval(() => {
    if (!document.hidden) checkManifest();
  }, 60_000);
}

for (const button of document.querySelectorAll<HTMLButtonElement>("[data-copy]")) {
  button.hidden = false;
  button.addEventListener("click", async () => {
    const status = element(".reference .feedback");
    try {
      await navigator.clipboard.writeText(button.dataset.copy ?? "");
      status.textContent = button.dataset.success ?? "";
    } catch {
      status.textContent = button.dataset.failure ?? "";
    }
  });
}
