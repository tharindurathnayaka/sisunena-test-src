import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
export async function checkSearch(browser, root, outDir) {
  for (const file of await readdir(join(outDir, "data"))) {
    const data = await readFile(join(outDir, "data", file), "utf8");
    assert.doesNotMatch(data, /https:|EXAMPLE|\.pdf|videoId|assets|source/);
  }
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.setDefaultTimeout(6000);
  const errors = [];
  const external = [];
  let offline = false;
  page.on("pageerror", (err) => errors.push(err.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.reportCopy = text;
        },
      },
    });
  });
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (!url.startsWith(root)) {
      external.push([route.request().method(), url]);
      return route.fulfill({
        status: 403,
        body: "Example file permission denied",
        contentType: "text/html",
      });
    }
    if (offline && url.endsWith(".json")) return route.abort("failed");
    return route.continue();
  });
  const get = (s) => page.locator(s);
  const go = async (path) => {
    const response = await page.goto(root + path);
    assert.equal(response.status(), 200);
    if (path.includes("/search/") && !offline) await get(".find-grid").waitFor();
  };
  const ids = () => get(".hits article").evaluateAll((rows) => rows.map((row) => row.dataset.resource));
  const shot = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo(0, 0));
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
      page.url(),
    );
    await page.screenshot({ path: `output/previews/${name}.png`, fullPage: true });
  };
  try {
    await go("en/");
    await get("#query").fill("A/L பௌதிகவியல் இயக்கம்");
    await get("#query").press("Enter");
    await get(".hits article").first().waitFor();
    assert.deepEqual(await ids(), ["sample-lesson"]);
    await get(".hits a").first().focus();
    await page.keyboard.press("Enter");
    await get(".video-file").waitFor();
    assert.deepEqual(external, []);
    await get(".back-to-papers").click();
    await get(".find-grid").waitFor();
    assert.deepEqual(await ids(), ["sample-lesson"]);
    const path =
      "search/?series=provincial&grade=11&subject=mathematics&province=central&term=3&year=2022&medium=en";
    await go(`en/${path}`);
    assert.deepEqual(await ids(), ["sample-ol"]);
    await get("[name=series]").selectOption("national");
    for (const field of ["grade", "province", "term"])
      assert.equal(new URL(page.url()).searchParams.has(field), false);
    assert.ok(await get("#filter-medium-ta").isVisible());
    assert.equal(await get("#filter-level option[value=grade5]").count(), 1);
    await page.goBack();
    assert.deepEqual(await ids(), ["sample-ol"]);
    await get(".languages [lang=si]").click();
    await page.waitForURL(`${root}si/${path}`);
    await get(".find-grid").waitFor();
    assert.deepEqual(await ids(), ["sample-ol"]);
    await go("si/search/?series=provincial&medium=ta");
    assert.ok(await get(".conflict").isVisible());
    assert.deepEqual(await ids(), []);
    await go("en/search/?q=2023");
    assert.deepEqual(await ids(), ["sample-al", "sample-national-ol", "sample-ol"]);
    await get("[name=year]").selectOption("2023");
    assert.deepEqual(await ids(), ["sample-al", "sample-national-ol"]);
    await get("[name=syllabus]").selectOption("current-at-exam");
    assert.deepEqual(await ids(), ["sample-al"]);
    await go("en/search/?subject=physics");
    await shot("search-library");
    await get("[name=sort]").selectOption("updated");
    assert.equal(new URL(page.url()).searchParams.get("sort"), "updated");
    await get("[name=kind]").selectOption("lesson");
    await get("#filter-format-video").check();
    assert.deepEqual((await ids()).sort(), ["sample-lesson", "sample-video"]);
    await get("#filter-format-document").check();
    assert.equal((await ids()).length, 3);
    await get("#filter-medium-ta").focus();
    await page.keyboard.press("Space");
    assert.deepEqual(await ids(), ["sample-lesson"]);
    await page.reload();
    await get(".find-grid").waitFor();
    assert.deepEqual(await ids(), ["sample-lesson"]);
    await page.setViewportSize({ width: 390, height: 850 });
    await go("si/search/?kind=lesson&subject=physics&medium=ta");
    await shot("search-lesson-mobile");
    await get(".filter-switch").click();
    assert.ok(await get("#filters").isVisible());
    await get("[name=topic]").selectOption("motion");
    await get(".filter-switch").click();
    await get(".hits a").click();
    await get(".video-file").waitFor();
    await shot("lesson-mobile");
    assert.deepEqual(external, []);
    await get(".document-file a").first().click();
    await get("body").filter({ hasText: "permission denied" }).waitFor();
    await page.goBack();
    await get(".report").last().locator("summary").click();
    const report = get(".report").last();
    await report.locator("select").selectOption({ index: 1 });
    await report.locator("button").click();
    const copied = await page.evaluate(() => window.reportCopy);
    assert.ok(
      copied.includes("sample-lesson") &&
        copied.includes("#file-read") &&
        copied.includes("/si/r/sample-lesson/"),
    );
    assert.ok(!copied.includes("drive.google.com") && !copied.includes("?results"));
    await shot("lesson-report");
    assert.equal(external.length, 1);
    assert.equal(external[0][0], "GET");
    assert.equal(await report.locator("a").getAttribute("href"), external[0][1]);
    await page.setViewportSize({ width: 320, height: 720 });
    await go("si/search/?q=nosuchlesson");
    assert.ok(await get(".empty").isVisible());
    await get(".tags button").first().click();
    assert.equal((await ids()).length, 9);
    await go("si/search/?q=nosuchlesson");
    await get(".filter-switch").click();
    await shot("search-empty-mobile");
    offline = true;
    await go("en/search/?q=physics");
    await get(".load-status button").waitFor();
    assert.equal(await get(".fallback a").count(), 3);
    await get('.fallback a[href$="/lessons/"]').click();
    await get(".tile.al").waitFor();
    await go("en/search/?q=physics");
    await get(".load-status button").waitFor();
    offline = false;
    await get(".load-status button").click();
    await get(".find-grid").waitFor();
    assert.ok((await ids()).includes("sample-lesson"));
    assert.deepEqual(errors, []);
    console.log(
      "Passed multilingual search, filter history, delayed video, copy report, simulated Drive refusal and index recovery.",
    );
  } finally {
    await page.close();
  }
}
