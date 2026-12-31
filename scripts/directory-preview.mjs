import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { build } from "astro";
import { chromium } from "playwright-core";
import example from "../docs/catalog/listing.example.json" with { type: "json" };
import { colomboDay } from "../directory/src/calendar.ts";
import { changePlacement, directoryBuild, loadDirectory, publication } from "./directory.mjs";
import { checkDirectory } from "./output.mjs";
import { serve } from "./serve.mjs";
import { demoPoster } from "./demo-posters.mjs";
import { buildIntegrated } from "./integrated.mjs";

const test = process.argv[2] === "test";
process.env.XDG_CACHE_HOME ??= resolve(".astro", "cache");
const now = test ? new Date("2027-01-31T18:29:30Z") : new Date();
const shift = (offset) => colomboDay(new Date(now.getTime() + offset * 86400000));
const outDir = resolve(".astro", test ? "integrated-test" : "integrated-demo");
const standalone = resolve(".astro", "directory-posters-test");
await mkdir(resolve(".astro"), { recursive: true });
const root = await mkdtemp(resolve(".astro", "directory-input-"));
await mkdir(join(root, "content/listings"), { recursive: true });
await mkdir(join(root, "directory"));
const math = { ...example, id: "math-01", startsOn: shift(-10), endsOn: shift(test ? 0 : 20) };
const examples = [
  math,
  {
    ...math,
    id: "physics-04",
    audience: "al",
    subject: "physics",
    medium: ["en"],
    feeLkr: 2400,
    title: { en: "Physics mechanics", si: "භෞතික විද්‍යාව හා යාන්ත්‍ර විද්‍යාව" },
    summary: {
      en: "Work through forces, energy and motion using past papers.",
      si: "බලය, ශක්තිය හා චලිතය පිළිබඳ පසුගිය ප්‍රශ්න සාකච්ඡා කරමු.",
    },
    schedule: { en: "Mondays at 5 pm", si: "සඳුදා පස්වරු 5ට" },
  },
  {
    ...math,
    id: "english-05",
    subject: "english",
    medium: ["en", "si"],
    feeLkr: 1200,
    title: { en: "Spoken English", si: "ඉංග්‍රීසි කථනය" },
    summary: {
      en: "Practise everyday conversations and pronunciation in small groups.",
      si: "කුඩා කණ්ඩායම් තුළ එදිනෙදා සංවාද හා උච්චාරණය පුහුණු වන්න.",
    },
    schedule: { en: "Tuesdays at 4 pm", si: "අඟහරුවාදා පස්වරු 4ට" },
  },
  {
    ...math,
    id: "web-06",
    kind: "course",
    audience: "general",
    subject: "ict",
    medium: ["en"],
    feeLkr: 6000,
    feePeriod: "course",
    title: { en: "Web design basics", si: "වෙබ් නිර්මාණ මූලික පාඨමාලාව" },
    summary: {
      en: "Plan and build a first website using HTML and CSS.",
      si: "HTML සහ CSS සමඟ ඔබේ පළමු වෙබ් අඩවිය සාදන්න.",
    },
    schedule: { en: "Sundays at 10 am", si: "ඉරිදා පෙරවරු 10ට" },
  },
  {
    ...math,
    id: "biology-02",
    feeLkr: 2000,
    audience: "al",
    subject: "biology",
    medium: ["en", "si"],
    mode: "in-person",
    area: { en: "Kandy", si: "මහනුවර" },
    title: { en: "Biology practicals", si: "ජීව විද්‍යා ප්‍රායෝගික පුහුණුව" },
    summary: {
      en: "Build confidence with microscope work and lab observations.",
      si: "අන්වීක්ෂ භාවිතය සහ විද්‍යාගාර නිරීක්ෂණ පුහුණු වන්න.",
    },
    schedule: { en: "Sundays at 2 pm", si: "ඉරිදා පස්වරු 2ට" },
  },
  {
    ...math,
    id: "design-03",
    feeLkr: 4800,
    feePeriod: "course",
    kind: "course",
    audience: "general",
    subject: "art",
    medium: ["en", "ta"],
    mode: "hybrid",
    area: { en: "Colombo", si: "කොළඹ" },
    title: { en: "Digital illustration", si: "ඩිජිටල් චිත්‍ර නිර්මාණය" },
    summary: {
      en: "Learn colour, shape and layering through weekly drawing projects.",
      si: "සතිපතා චිත්‍ර ව්‍යාපෘති මගින් වර්ණ හා හැඩතල හදාරන්න.",
    },
    schedule: { en: "Fridays at 4 pm", si: "සිකුරාදා පස්වරු 4ට" },
  },
  { ...math, id: "inactive-ended", endsOn: shift(-1) },
  { ...math, id: "inactive-future", startsOn: shift(1), endsOn: shift(10) },
  { ...math, id: "inactive-draft" },
  { ...math, id: "inactive-withdrawn" },
];
let settings = { contact: "contact@example.invalid", approved: {}, withdrawn: [] };
for (const record of examples) {
  await demoPoster(root, record);
  await writeFile(join(root, "content/listings", `${record.id}.json`), JSON.stringify(record));
}
await writeFile(join(root, "directory/publication.json"), JSON.stringify(settings));
const { records } = await loadDirectory(root);
for (const record of records) {
  if (record.id !== "inactive-draft")
    settings = changePlacement(records, settings, "approve", record.id, true);
}
settings = changePlacement(records, settings, "withdraw", "inactive-withdrawn", true);
async function generate() {
  await writeFile(join(root, "directory/publication.json"), JSON.stringify(settings));
  await buildIntegrated({ root, now, demo: true, outDir });
  if (test) {
    await build({
      root: resolve("directory"),
      configFile: false,
      outDir: standalone,
      site: "https://example.invalid",
      integrations: [directoryBuild({ root, now, demo: true })],
      logLevel: "silent",
    });
    const checked = await loadDirectory(root);
    const expected = publication(checked.records, settings, now, true);
    await checkDirectory(standalone, expected);
  }
  for (const item of await readdir(outDir, { recursive: true })) {
    if (/\.(html|js|json|xml)$/.test(item)) {
      assert.doesNotMatch(
        await readFile(join(outDir, item), "utf8"),
        /inactive-|teacher@|receipt|paymentProof|privateEnquiry/,
      );
    }
  }
}
await generate();
const { server, root: url } = await serve(outDir, "/", test ? 0 : 4325);
console.log("Local directory demo", url);
if (test) {
  const browser = await chromium.launch({
    channel: process.env.SISUNENA_BROWSER || "chrome",
    headless: true,
  });
  try {
    const page = await browser.newPage({
      permissions: ["clipboard-read", "clipboard-write"],
      timezoneId: "America/New_York",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.clock.install({ time: now });
    await page.clock.pauseAt(new Date(now.getTime() + 2000));
    await mkdir("output/previews", { recursive: true });
    for (const [width, lang] of [
      [1366, "en"],
      [390, "si"],
      [320, "en"],
      [320, "si"],
    ]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${url + lang}/`);
      if (width < 1161) await page.locator(".menu").click();
      await page.locator('#navigation a[href$="/classes/"]').click();
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator(".paid").count(), 4);
      assert.ok(
        await page
          .locator(".poster img")
          .first()
          .evaluate((img) => img.naturalWidth > 0),
      );
      assert.equal(await page.locator("body").evaluate((el) => el.scrollWidth <= innerWidth), true);
      if (width !== 320)
        await page.screenshot({
          path: `output/previews/directory-${width === 1366 ? "desktop" : "mobile"}.png`,
          fullPage: true,
        });
      await page.locator(".poster img").first().click();
      assert.ok(page.url().endsWith("/classes/biology-02/"));
      await page.locator(".return").click();
      await page.locator(".tabs a").nth(1).click();
      assert.equal(await page.locator(".paid").count(), 2);
      await page.locator(".poster img").first().click();
      if (width === 1366)
        await page.screenshot({ path: "output/previews/course-detail.png", fullPage: true });
      assert.equal(await page.locator("body").evaluate((el) => el.scrollWidth <= innerWidth), true);
      assert.equal(
        await page.locator(".contact").getAttribute("href"),
        "mailto:contact@example.invalid",
      );
      await page.locator("[data-copy]").click();
      await page
        .locator(".feedback")
        .filter({ hasText: /Copied|පිටපත්/ })
        .waitFor();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "design-03");
      await page.locator(".languages a:not([aria-current])").click();
      assert.ok(page.url().endsWith("/courses/design-03/"));
    }
    await page.route("**/manifest.json", (route) =>
      route.fulfill({ json: { day: shift(0), ids: ["math-01"] } }),
    );
    await page.goto(`${url}si/courses/design-03/`);
    await page.locator(".vacant").waitFor();
    assert.equal(await page.locator(".contact").count(), 0);
    await page.unroute("**/manifest.json");
    await page.goto(`${url}en/classes/math-01/`);
    await page.clock.fastForward(45000);
    await page.locator(".vacant").waitFor();
    assert.equal(await page.locator(".contact").count(), 0);
    assert.ok(await page.locator(".warning").isVisible());
    assert.deepEqual(errors, []);
    console.log("Bilingual pages, mobile widths, contact, clipboard and midnight expiry passed.");
    settings = changePlacement(records, settings, "withdraw", "math-01", true);
    await generate();
    for (const lang of ["en", "si"])
      assert.equal((await fetch(`${url + lang}/classes/math-01/`)).status, 404);
    console.log("Withdrawal removed both previous URLs.");
  } finally {
    await browser.close();
    server.close();
  }
}
