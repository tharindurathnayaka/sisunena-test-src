import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { chromium } from "playwright-core";
import { start } from "./server.mjs";

process.env.ASTRO_TELEMETRY_DISABLED = "1";
await mkdir(".astro", { recursive: true });
await mkdir("output/previews", { recursive: true });
const storage = await mkdtemp(resolve(".astro/admin-test-"));
const { server, origin } = await start({ storage, port: 0 });
const browser = await chromium.launch({
  channel: process.env.SISUNENA_BROWSER || (process.env.GITHUB_ACTIONS ? undefined : "chrome"),
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1500, height: 1030 } });
page.setDefaultTimeout(8500);
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (msg) => {
  if (msg.type() === "error") console.log(msg.text());
});
const loc = (q) => page.locator(q);
const field = (k) => loc(`[data-field="${k}"]`);
const fill = (k, v) => field(`data.${k}`).fill(v);
const choose = (k, v) => field(k).selectOption(v);
const shot = async (name) => {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `output/previews/admin-${name}.png` });
};
const waitStatus = async (value) => loc("#status").filter({ hasText: value }).waitFor();
try {
  assert.equal((await fetch(`${origin}/init`, { method: "POST" })).status, 403);
  await page.goto(origin);
  await waitStatus("New draft");
  await page.waitForTimeout(350);
  await shot("home");
  await loc('#types [data-type="provincial"]').click();
  await choose("data.grade", "12");
  assert.ok(await loc('input[value^="A/L"]').count());
  assert.equal(await field("data.medium").locator('option[value="ta"]').count(), 0);
  await choose("data.grade", "7");
  await choose("data.province", "central");
  await choose("data.subject", "mathematics");
  await choose("data.medium", "en");
  await fill("year", "2024");
  await fill("heldYear", "2025");
  await fill("id", "central-test-maths");
  await fill("title.en", "Grade 7 mathematics · Central Province");
  await fill("title.si", "මධ්‍යම පළාත් 7 ශ්‍රේණිය ගණිතය");
  await fill("credit", "Local test");
  const pdf = await PDFDocument.create();
  pdf.addPage().drawText("Sisunena test solution");
  const bytes = await pdf.save();
  await choose("assets.0.source.provider", "site");
  const drop = async (i) =>
    loc(`[data-drop="${i}"]`).evaluate(
      (el, values) => {
        const transfer = new DataTransfer();
        transfer.items.add(
          new File([new Uint8Array(values)], "solution.pdf", { type: "application/pdf" }),
        );
        el.dispatchEvent(
          new DragEvent("drop", { dataTransfer: transfer, bubbles: true, cancelable: true }),
        );
      },
      [...bytes],
    );
  await drop(0);
  await loc("#plan").filter({ hasText: "questions.pdf" }).waitFor();
  await loc(".compare summary").first().click();
  assert.deepEqual(await loc(".compare-grid b").allTextContents(), [
    `${bytes.length.toLocaleString("en-US")} bytes`,
    "0 bytes",
  ]);
  assert.equal(await field("assets.0.source.provider").inputValue(), "site");
  await choose("assets.0.source.provider", "drive");
  await loc("#plan").filter({ hasText: "0 bytes" }).waitFor();
  assert.doesNotMatch(await loc("#plan").innerText(), /questions.pdf/);
  await field("assets.0.source.url").fill("https://drive.google.com/file/d/localTest42/view");
  await field("assets.0.source.download").fill(
    "https://drive.google.com/uc?id=localTest42&export=download",
  );
  await field("assets.0.source.checked").check();
  await loc("#add").click();
  await choose("assets.1.source.provider", "site");
  await drop(1);
  await loc("#plan").filter({ hasText: "solutions.pdf" }).waitFor();
  await loc(".compare summary").nth(1).click();
  await loc('[data-compare="1"]').scrollIntoViewIfNeeded();
  assert.equal(
    await loc('[data-compare="0"] .current b').textContent(),
    `${bytes.length.toLocaleString("en-US")} bytes`,
  );
  await shot("comparison");
  await field("review").check();
  await loc("#checks .ok").waitFor();
  await loc("#save").click();
  await waitStatus("Saved locally");
  const before = await loc("#json").textContent();
  await page.reload();
  await loc("#checks .ok").waitFor();
  assert.equal(await loc("#json").textContent(), before);
  await shot("draft");
  await loc("#prepare").click();
  await loc("#preview[open]").waitFor({ timeout: 110000 });
  const frame = page.frameLocator("iframe");
  await frame.locator("a[download]").first().waitFor();
  assert.ok(await frame.locator('a[href*="export=download"]').count());
  await loc('[data-page="archive"]').click();
  await frame.getByText("Grade 7 mathematics · Central Province", { exact: false }).first().waitFor();
  assert.ok((await loc("iframe").getAttribute("src")).endsWith("/en/provinces/year/2024/"));
  await loc('[data-l="si"]').click();
  await loc('[data-size="phone"]').click();
  await frame.locator('html[lang="si"] h1').waitFor();
  await shot("preview");
  await loc("#release-open").click();
  await loc("#pending-release button").click();
  await loc("#history .tag")
    .filter({ hasText: "Rehearsal passed" })
    .first()
    .waitFor({ timeout: 100000 });
  const href = await loc("#history a").first().getAttribute("href");
  assert.ok(href.startsWith("http://127.0.0.1:"));
  assert.equal((await fetch(href)).status, 200);
  await shot("release");
  await loc("#release-close").click();
  await loc("#close").click();
  const [folder] = await readdir(join(storage, "prepared"));
  const plan = JSON.parse(await readFile(join(storage, "prepared", folder, "plan.json"), "utf8"));
  assert.equal(plan.pdfBytes, bytes.length);
  assert.equal(plan.paths.length, 2);
  await loc("#new").click();
  await loc('#choices [data-type="lesson"]').click();
  await choose("assets.0.role", "video");
  await field("assets.0.source.video").fill("https://youtu.be/abcdefghijk");
  assert.equal(await field("assets.0.source.provider").inputValue(), "youtube");
  let releaseSave;
  const held = new Promise((resolve) => {
    releaseSave = resolve;
  });
  await page.route(
    "**/save",
    async (route) => {
      await held;
      await route.continue();
    },
    { times: 1 },
  );
  await loc('#types [data-type="course"]').click();
  try {
    assert.ok(await loc("main").evaluate((node) => node.inert), "Freeze editing during draft change");
  } finally {
    releaseSave();
  }
  await field("data.mode").waitFor();
  await choose("data.subject", "mathematics");
  await fill("id", "maths-course");
  await fill("title.en", "Mathematics workshop");
  await fill("title.si", "ගණිත වැඩමුළුව");
  await fill("summary.en", "Practice with school exam questions");
  await fill("summary.si", "විභාග ප්‍රශ්න සාකච්ඡාව");
  await fill("startsOn", "2028-02-01");
  await fill("endsOn", "2028-02-28");
  await fill("schedule.en", "Saturdays");
  await fill("schedule.si", "සෙනසුරාදා");
  const image = await sharp({ create: { width: 380, height: 500, channels: 3, background: "navy" } })
    .png()
    .toBuffer();
  const attachPoster = () =>
    loc('input[type="file"]').setInputFiles({
      buffer: image,
      name: "test.png",
      mimeType: "image/png",
    });
  await attachPoster();
  await loc(".mock img").waitFor();
  await waitStatus("Saved locally");
  console.log("Simulating a missing cached poster by blocking its thumbnail request.");
  await page.route("**/thumbnail", (route) => route.abort(), { times: 1 });
  await page.reload();
  await loc("#alert").filter({ hasText: "saved poster" }).waitFor();
  assert.equal(await field("data.id").inputValue(), "maths-course");
  await attachPoster();
  await loc(".mock img").waitFor();
  await field("review").check();
  await loc("#checks .ok").waitFor();
  await loc("#prepare").click();
  await loc("#preview[open]").waitFor({ timeout: 110000 });
  await frame.locator(".large-poster img").waitFor();
  assert.ok(await loc("#release-open").isHidden());
  await loc("#yearButton").click();
  await frame.locator(".poster img").waitFor();
  await loc('[data-l="si"]').click();
  await frame.locator('html[lang="si"] .poster img').waitFor();
  assert.ok((await loc("iframe").getAttribute("src")).endsWith("/si/courses/"));
  await loc("#close").click();
  await page.setViewportSize({ width: 390, height: 850 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log(
    "Passed local editor, file drop, host changes, save and restore, bilingual Astro pages, archive, video and poster checks.",
  );
} catch (e) {
  console.log(
    "Editor state",
    await loc("#alert").textContent(),
    await loc("#checks").textContent(),
    errors,
  );
  await shot("failure");
  throw e;
} finally {
  await browser.close();
  server.close();
}
