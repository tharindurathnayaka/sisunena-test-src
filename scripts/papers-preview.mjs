import assert from "node:assert/strict";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { build } from "astro";
import { chromium } from "playwright-core";
import { validateRecords } from "@sisunena/catalog/validation";
import examples from "../docs/catalog/examples.json" with { type: "json" };
import { serve } from "./serve.mjs";
import { checkSearch } from "./search-browser.mjs";

const test = process.argv[2] === "test";
const base = "/sisunena/";
const outDir = resolve(".astro", test ? "papers-test" : "papers-demo");
const records = structuredClone(examples);
const motion = records.find((r) => r.id === "sample-lesson");
motion.aliases = ["චලිතය", "இயக்கம்"];
motion.summary = {
  en: "Explore how position changes over time. Use the notes to compare distance and displacement.",
  si: "කාලය අනුව පිහිටීම වෙනස් වන ආකාරය අධ්‍යයනය කරන්න. දුර හා විස්ථාපනය සසඳන්න.",
};
motion.goals = {
  en: ["Distinguish distance from displacement.", "Describe motion using a position–time graph."],
  si: ["දුර සහ විස්ථාපනය අතර වෙනස හඳුනාගන්න.", "පිහිටීම හා කාලය අතර ප්‍රස්තාරයක් ඇසුරින් චලිතය විස්තර කරන්න."],
};
records.push(
  {
    ...motion,
    id: "sample-notes",
    medium: "en",
    title: { en: "Forces and free-body diagrams" },
    topic: "forces",
    aliases: ["force"],
    summary: undefined,
    goals: undefined,
    related: undefined,
    assets: [
      {
        key: "guide",
        role: "notes",
        source: { provider: "drive", url: "https://drive.google.com/file/d/EXAMPLE_ONLY_forces/view" },
      },
    ],
  },
  {
    ...motion,
    id: "sample-video",
    medium: "si",
    title: { si: "ආලෝකයේ පරාවර්තනය", en: "Reflection of light" },
    topic: "light",
    aliases: ["reflection"],
    summary: undefined,
    goals: undefined,
    related: undefined,
    assets: [
      {
        key: "video",
        role: "video",
        source: { provider: "youtube", videoId: "EXAMPLE0002" },
        seconds: 305,
      },
    ],
  },
);
// Generate an original one-page download test on this computer. It stays in the demo build.
async function examplePdf() {
  const browser = await chromium.launch({
    channel: process.env.SISUNENA_BROWSER || "chrome",
    headless: true,
  });
  try {
    const page = await browser.newPage();
    const font = await readFile(
      "node_modules/@fontsource-variable/noto-sans-sinhala/files/noto-sans-sinhala-sinhala-wght-normal.woff2",
    );
    await page.setContent(`<!doctype html><html lang="si"><title>Sisunena download test</title>
      <style>@font-face{font-family:Sinhala;src:url(data:font/woff2;base64,${font.toString("base64")})}body{margin:76px;font:18px/1.8 Arial,Sinhala;color:#102b50}strong{color:#075ccd}hr{border:1px solid #dce5ef}li{margin-block:36px}</style>
      <strong>SISUNENA &nbsp; / &nbsp; DOWNLOAD TEST</strong>
      <h1>6 ශ්‍රේණිය · විද්‍යාව</h1><hr>
      <p>මෙම ආදර්ශ ගොනුව වෙබ් අඩවියේ බාගත කිරීම පරීක්ෂා කිරීම සඳහා පමණි.</p>
      <ol><li>ජලයේ දිය වන ද්‍රව්‍ය දෙකක් නම් කරන්න.</li>
      <li>අව්වේ තැබූ අයිස් කැටයකට සිදු වන්නේ කුමක්ද?</li>
      <li>ශාකයක් ඇඳ එහි මුල්, කඳ හා පත්‍ර නම් කරන්න.</li></ol>
      </html>`);
    await page.evaluate(() => document.fonts.ready);
    return await page.pdf({ format: "A4" });
  } finally {
    await browser.close();
  }
}
const pdf = await examplePdf();
const local = records.find((r) => r.id === "sample-g6").assets[0];
local.bytes = pdf.length;
const { issues } = validateRecords(
  "resources",
  records.map((data) => ({ file: data.id, data })),
);
assert.deepEqual(issues, []);

// Isolated fixture build. The production loader always rejects example IDs and URLs.
await build({
  root: resolve("site"),
  configFile: false,
  outDir,
  base,
  logLevel: "silent",
  vite: {
    plugins: [
      {
        name: "local-paper-fixtures",
        enforce: "pre",
        load(id) {
          if (id.replaceAll("\\", "/").endsWith("/site/src/library.ts")) {
            return `export const resources=${JSON.stringify(records)};`;
          }
        },
      },
    ],
  },
});
await mkdir(join(outDir, "files/sample-g6"), { recursive: true });
await writeFile(join(outDir, local.source.path), pdf);
for (const file of await readdir(outDir, { recursive: true })) {
  if (!file.endsWith(".html")) continue;
  const path = join(outDir, file);
  const html = await readFile(path, "utf8");
  const warning = html.includes('<html lang="si"')
    ? "ආදර්ශ පිටු පමණි. 6 ශ්‍රේණියේ PDF ගොනුව බාගත හැකිය. බාහිර සබැඳි නිදසුන් පමණි."
    : "Test archive. The Grade 6 PDF is downloadable. External links are examples.";
  const banner = `<div style="background:#fff3ce;text-align:center;padding:6px;font-size:14px">${warning}</div>`;
  await writeFile(
    path,
    html
      .replace("</head>", '<meta name="robots" content="noindex"></head>')
      .replace("</header>", `</header>${banner}`),
  );
}
const { root, server } = await serve(outDir, base, test ? 0 : 4323);
console.log("Local example archive", `${root}en/papers/`);

async function check(browser, javaScriptEnabled) {
  const page = await browser.newPage({
    javaScriptEnabled,
    viewport: { width: javaScriptEnabled ? 1366 : 360, height: 900 },
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (res) => {
    if (res.status() >= 400) errors.push(res.url());
  });
  const get = (selector) => page.locator(selector);
  const visit = async (path) => {
    const res = await page.goto(root + path);
    assert.equal(res.status(), 200);
  };
  const click = async (selector, path) => {
    await get(selector).click();
    await page.waitForURL(root + path);
    await page.waitForLoadState();
  };
  const layout = async () => {
    await page.evaluate(() => document.fonts.ready);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
      page.url(),
    );
  };
  const shot = async (name) => {
    await layout();
    await page.screenshot({ path: `output/previews/${name}.png`, fullPage: true });
  };
  const rows = () =>
    get("[data-paper]:visible").evaluateAll((items) => items.map((el) => el.dataset.paper));
  await visit("en/papers/");
  await layout();
  assert.deepEqual(await rows(), ["sample-g5", "sample-national-ol", "sample-al"]);
  assert.deepEqual(await get(".years span").allTextContents(), ["3", "1", "2"]);
  assert.deepEqual(
    await get(".year-group").evaluateAll((els) => els.map((el) => el.dataset.groupYear)),
    ["2024", "2023"],
  );
  assert.equal(await get("[data-province],[data-term]").count(), 0);
  if (javaScriptEnabled) await shot("papers-en-desktop");
  else assert.equal(await get("#navigation").isVisible(), true);
  await click('.years [data-year="2024"]', "en/papers/year/2024/");
  await page.reload();
  assert.deepEqual(await rows(), ["sample-g5"]);
  await click(".languages [lang=si]", "si/papers/year/2024/");
  await layout();
  assert.deepEqual(await rows(), ["sample-g5"]);
  await click(".view-paper", `si/r/sample-g5/${javaScriptEnabled ? "?from=year%2F2024%2F" : ""}`);
  await page.reload();
  const sources = await get(".file-row a").evaluateAll((els) => els.map((el) => el.href));
  assert.deepEqual(
    sources,
    examples.find((r) => r.id === "sample-g5").assets.map((a) => a.source.url),
  );
  await layout();
  if (!javaScriptEnabled) await shot("paper-grade5-si-mobile");
  await click(
    ".languages [lang=en]",
    `en/r/sample-g5/${javaScriptEnabled ? "?from=year%2F2024%2F" : ""}`,
  );
  assert.deepEqual(await get(".file-row a").evaluateAll((els) => els.map((el) => el.href)), sources);
  assert.match(await get(".file-row").first().innerText(), /Part 1/);
  assert.match(await get(".file-row").last().innerText(), /Part 2/);
  assert.equal(await get(".no-answer").count(), 1);
  if (javaScriptEnabled) await click(".back-to-papers", "en/papers/year/2024/");
  await visit("en/papers/year/2023/");
  assert.deepEqual(await rows(), ["sample-national-ol", "sample-al"]);
  assert.match(await get('[data-paper="sample-national-ol"]').innerText(), /Tamil/);
  await visit("en/r/sample-al/");
  assert.equal(await get(".file-row a").count(), 2);
  assert.match(await get(".file-row").last().innerText(), /Marking scheme/);
  await visit("en/papers/");
  await click('a[data-level="ol"]', "en/papers/ol/");
  await get("summary").click();
  if (javaScriptEnabled) {
    await get(".subject-search input").fill("maths");
    assert.ok(await get('[data-group="ol"] a[data-subject="mathematics"]').isVisible());
    assert.ok(await get('[data-group="ol"] a[data-subject="science"]').isHidden());
  }
  await click('[data-group="ol"] a[data-subject="mathematics"]', "en/papers/ol/mathematics/");
  await page.reload();
  assert.deepEqual(await rows(), ["sample-national-ol"]);
  await visit("en/papers/medium/ta/");
  assert.deepEqual(await rows(), ["sample-national-ol"]);
  if (javaScriptEnabled) {
    await visit("en/papers/year/2023/");
    await click('a[data-medium="ta"]', "en/papers/year/2023/?medium=ta");
    assert.deepEqual(await rows(), ["sample-national-ol"]);
    assert.deepEqual(await get(".years a:visible span").allTextContents(), ["1", "1"]);
    await click('a[data-level="ol"]', "en/papers/year/2023/?level=ol&medium=ta");
    await get("summary").click();
    const filters = "level=ol&subject=mathematics&medium=ta";
    await click('[data-group="ol"] a[data-subject="mathematics"]', `en/papers/year/2023/?${filters}`);
    await click(".languages [lang=si]", `si/papers/year/2023/?${filters}`);
    await page.setViewportSize({ width: 390, height: 844 });
    await shot("papers-si-mobile");
    assert.equal(await get(".active-filters a").count(), 3);
    assert.equal(await get('[data-remove-filter="medium"]').getAttribute("href"),
      "/sisunena/si/papers/year/2023/?level=ol&subject=mathematics");
    assert.ok(await get(".filters").isHidden());
    await click('.years [data-year=""]', "si/papers/ol/mathematics/?medium=ta");
    await page.goBack();
    assert.deepEqual(await rows(), ["sample-national-ol"]);
    await get(".toggle-filters").click();
    await click('a[data-medium="si"]', "si/papers/year/2023/?level=ol&subject=mathematics&medium=si");
    assert.deepEqual(await rows(), []);
    assert.equal(await get(".empty").isVisible(), true);
    assert.equal(await get(".years a[aria-current] span").textContent(), "0");
    await click(".empty a", "si/papers/");
    await page.setViewportSize({ width: 320, height: 740 });
    await layout();
    await visit("si/r/sample-al/");
    await layout();
  }
  await page.setViewportSize({ width: javaScriptEnabled ? 1366 : 360, height: 900 });
  await visit("en/provinces/");
  assert.deepEqual(await rows(), ["sample-g12", "sample-g6", "sample-ol"]);
  assert.deepEqual(await get(".years span").allTextContents(), ["3", "2", "1"]);
  assert.equal(await get('[data-field="province"]').count(), 10);
  assert.equal(await get('[data-field="grade"]').count(), 9);
  assert.equal(await get('[data-field="medium"][data-value="ta"]').count(), 0);
  assert.equal(await get('[data-field="grade"][data-value="5"]').count(), 0);
  assert.match(await get('[data-paper="sample-ol"]').innerText(), /2022 · held in 2023/);
  if (javaScriptEnabled) await shot("provinces-desktop");
  await click('.years [data-year="2025"]', "en/provinces/year/2025/");
  assert.deepEqual(await rows(), ["sample-g12", "sample-g6"]);
  await visit("en/provinces/western/");
  assert.deepEqual(await rows(), ["sample-g6"]);
  await visit("en/provinces/grade/12/");
  assert.deepEqual(await rows(), ["sample-g12"]);
  await visit("en/r/sample-g6/");
  await layout();
  const fileUrl = `${base}${local.source.path}`;
  assert.equal(await get(".file-row a[download]").getAttribute("href"), fileUrl);
  assert.equal(await get(".file-row a:not([download])").getAttribute("href"), fileUrl);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    get(".file-row a[download]").click(),
  ]);
  assert.deepEqual(await readFile(await download.path()), pdf);
  await download.delete();
  if (javaScriptEnabled) await shot("site-download");
  await visit("si/r/sample-ol/");
  assert.equal(await get(".file-row a").count(), 2);
  assert.equal(await get(".file-row a[download]").count(), 0);
  assert.match(await get(".file-row").first().innerText(), /Google Drive/);
  if (javaScriptEnabled) {
    await visit("si/levels/ol/");
    const subject = get(".subject-search input");
    await subject.fill("maths");
    assert.equal(await get(".subject-grid a:visible").count(), 1);
    await subject.fill("zzzz");
    assert.ok(await get(".subject-search small").isVisible());
    await subject.fill("");
    assert.ok(await get(".subject-grid a:visible").count() > 1);
  }
  await visit("en/lessons/");
  assert.equal(await get("[data-resource]").count(), 3);
  await click(".tile.al", "en/lessons/al/");
  await click('.options a[href$="/physics/"]', "en/lessons/al/physics/");
  await click('.options a[href$="/motion/"]', "en/lessons/al/physics/motion/");
  await click(".card a", "en/r/sample-lesson/");
  assert.equal(await get('.file-row a[href*="youtube.com/watch"]').count(), 1);
  assert.equal(await get(".document-file").count(), 1);
  assert.match(await get(".video-file").innerText(), /11:50/);
  assert.equal(await get("iframe,video").count(), 0);
  assert.ok(await get('.card a[href$="/sample-al/"]').isVisible());
  if (javaScriptEnabled) await shot("lesson-desktop");
  await click(".languages [lang=si]", "si/r/sample-lesson/");
  assert.match(await get("h1").innerText(), /இயக்கம்/);
  await layout();
  await visit("si/r/sample-video/");
  assert.equal(await get(".document-file").count(), 0);
  await visit("si/r/sample-notes/");
  assert.equal(await get(".video-file").count(), 0);
  if (javaScriptEnabled) {
    const filter = (field, value) => `a[data-field="${field}"][data-value="${value}"]`;
    await visit("en/provinces/year/2025/");
    await get("summary").first().click();
    await click(filter("province", "western"), "en/provinces/year/2025/?province=western");
    await click(filter("grade", "6"), "en/provinces/year/2025/?province=western&grade=6");
    await get("summary").last().click();
    await click(
      filter("subject", "science"),
      "en/provinces/year/2025/?province=western&grade=6&subject=science",
    );
    const six = "province=western&grade=6&subject=science&medium=si";
    await click(filter("medium", "si"), `en/provinces/year/2025/?${six}`);
    await click(filter("term", "1"), `en/provinces/year/2025/?${six}&term=1`);
    assert.deepEqual(await rows(), ["sample-g6"]);
    assert.deepEqual(await get(".years a:visible span").allTextContents(), ["1", "1"]);
    await click(".languages [lang=si]", `si/provinces/year/2025/?${six}&term=1`);
    await page.reload();
    assert.deepEqual(await rows(), ["sample-g6"]);
    await page.setViewportSize({ width: 390, height: 844 });
    await shot("provinces-mobile");
    assert.equal(await get(".active-filters a").count(), 5);
    assert.equal(await get('[data-remove-filter="term"]').getAttribute("href"),
      `/sisunena/si/provinces/year/2025/?${six}`);
    await get(".toggle-filters").click();
    assert.ok(await get(".filters").isVisible());
    await shot("province-filters-mobile");
    await get(".toggle-filters").click();
    await click(
      '.years [data-year=""]',
      "si/provinces/western/?grade=6&subject=science&medium=si&term=1",
    );
    await page.goBack();
    assert.deepEqual(await rows(), ["sample-g6"]);
    await visit("en/provinces/year/2025/?province=southern&grade=12&subject=physics&medium=en&term=2");
    assert.deepEqual(await rows(), ["sample-g12"]);
    const central = "province=central&grade=11&subject=mathematics&medium=en&term=3";
    await visit(`en/provinces/year/2022/?${central}`);
    assert.deepEqual(await rows(), ["sample-ol"]);
    await get(".view-paper").click();
    await page.waitForURL(/\/r\/sample-ol\/\?from=/);
    await click(".back-to-papers", `en/provinces/year/2022/?${central}`);
    await get(".toggle-filters").click();
    await click(
      filter("grade", "12"),
      "en/provinces/year/2022/?province=central&grade=12&medium=en&term=3",
    );
    assert.deepEqual(await rows(), []);
    assert.ok(await get(".empty").isVisible());
    assert.equal(await get(".years a[aria-current] span").textContent(), "0");
    await get(".toggle-filters").click();
    await get("summary").last().click();
    assert.ok(await get(filter("subject", "physics")).isVisible());
    assert.equal(await get(filter("subject", "mathematics")).isVisible(), false);
    await page.goBack();
    assert.deepEqual(await rows(), ["sample-ol"]);
    await visit("en/provinces/?medium=ta");
    assert.ok(await get(".unsupported-medium").isVisible());
    assert.equal(page.url(), `${root}en/provinces/`);
    await page.setViewportSize({ width: 320, height: 720 });
    await visit("si/provinces/grade/13/");
    await layout();
    await visit("si/r/sample-g6/");
    await layout();
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    "Both archives and file controls passed with JavaScript",
    javaScriptEnabled ? "enabled" : "disabled",
  );
}
if (test) {
  try {
    await mkdir("output/previews", { recursive: true });
    const browser = await chromium.launch({
      channel: process.env.SISUNENA_BROWSER || "chrome",
      headless: true,
    });
    try {
      await checkSearch(browser, root, outDir);
      await check(browser, true);
      await check(browser, false);
    } finally {
      await browser.close();
    }
  } finally {
    server.close();
  }
}
