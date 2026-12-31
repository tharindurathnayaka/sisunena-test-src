import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { withBanners, exportBanners } from "./banners.mjs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog } from "@sisunena/catalog/loader";
import { activeOn, colomboDay } from "../directory/src/calendar.ts";

const workspace = fileURLToPath(new URL("../", import.meta.url));
const validId = (id) => typeof id === "string" && /^[a-z][a-z0-9-]{1,48}$/.test(id);

export function revision(record) {
  return createHash("sha256").update(JSON.stringify(record)).digest("hex");
}

export function checkSettings(settings, demo = false) {
  const { contact, approved, withdrawn } = settings;
  if (
    Object.keys(settings).sort().join() !== "approved,contact,withdrawn" ||
    !approved ||
    typeof approved !== "object" ||
    Array.isArray(approved) ||
    !Object.entries(approved).every(
      ([id, hash]) => validId(id) && typeof hash === "string" && /^[a-f0-9]{64}$/.test(hash),
    ) ||
    !Array.isArray(withdrawn) ||
    !withdrawn.every(validId)
  ) {
    throw new Error("Invalid directory/publication.json. Keep only contact, approved and withdrawn.");
  }
  if (contact === null || (demo && contact === "contact@example.invalid")) return;
  if (
    typeof contact !== "string" ||
    contact.length > 254 ||
    !/^(?:\+[1-9]\d{7,14}|[a-z0-9._+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,})$/i.test(contact) ||
    /(?:\.(?:invalid|test|example)|@example\.(?:com|org|net))$/i.test(contact)
  ) {
    throw new Error("Configure one public Sisunena email or international phone number, or use null.");
  }
}

export function publication(records, settings, now = new Date(), demo = false) {
  checkSettings(settings, demo);
  const today = colomboDay(now);
  const { contact, approved, withdrawn } = settings;
  const listings = records.filter(
    (row) =>
      !withdrawn.includes(row.id) &&
      approved[row.id] === revision(row) &&
      activeOn(row.startsOn, row.endsOn, today),
  );
  if (listings.length && !contact)
    throw new Error("Active listings require an approved Sisunena contact.");
  return { today, contact: listings.length ? contact : null, listings, demo };
}

export async function loadDirectory(root = workspace) {
  const { records } = await loadCatalog("listings", root);
  const settings = JSON.parse(await readFile(join(root, "directory/publication.json"), "utf8"));
  return { records: await withBanners(root, records), settings };
}

export function changePlacement(records, settings, action, id, demo = false) {
  checkSettings(settings, demo);
  const row = records.find((record) => record.id === id);
  if (!row || !["approve", "withdraw"].includes(action)) throw new Error("Specify a valid listing ID.");
  const next = structuredClone(settings);
  next.withdrawn = next.withdrawn.filter((entry) => entry !== id);
  if (action === "withdraw") {
    delete next.approved[id];
    next.withdrawn.push(id);
  } else {
    if (!settings.contact) throw new Error("Set an approved Sisunena contact before approval.");
    next.approved[id] = revision(row);
  }
  return next;
}

// Freeze a single day and approved set for all routes and endpoints in this build.
export function directoryBuild({ root = workspace, now, demo = false, integrated = false } = {}) {
  let snapshot;
  return {
    name: "sisunena-directory",
    hooks: {
      "astro:config:setup": async ({ updateConfig }) => {
        const { records, settings } = await loadDirectory(root);
        snapshot = publication(records, settings, now, demo);
        console.log("Directory", snapshot.today, snapshot.listings.length, "active of", records.length);
        updateConfig({ vite: { define: { __DIRECTORY__: JSON.stringify(snapshot) } } });
      },
      "astro:build:done": async ({ dir, pages }) => {
        const output = fileURLToPath(dir);
        await exportBanners(root, output, snapshot.listings);
        if (integrated) {
          const ids = snapshot.listings.map((row) => row.id);
          await writeFile(join(output, "manifest.json"), JSON.stringify({ day: snapshot.today, ids }));
          const origin = demo ? "https://example.invalid" : "https://www.sisunena.lk";
          const urls = pages
            .filter(({ pathname }) => !/(^|\/)(404|search|data)(\/|$)/.test(pathname))
            .map(({ pathname }) => `<url><loc>${new URL(pathname, origin).href}</loc></url>`);
          await writeFile(
            join(output, "sitemap.xml"),
            `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`,
          );
        }
      },
    },
  };
}
