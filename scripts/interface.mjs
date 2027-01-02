import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { serve } from "./serve.mjs";
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";

const output = "output/previews";
await mkdir(output, { recursive: true });

async function check(browser, dir, base) {
  const { server, root } = await serve(dir, base);
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  await page.route("https://listings.sisunena.lk/**", (route) => {
    errors.push("Library requested the separate directory during browsing.");
    return route.abort();
  });
  page.setDefaultTimeout(4500);
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("response", (r) => {
    if (r.status() >= 400 && !r.url().endsWith("/bad/address/")) errors.push(r.url());
  });
  const layout = async () => {
    await page.waitForLoadState("load");
    await page.evaluate(() => document.fonts.ready);
    const failures = await page.evaluate(() => [
      ...(document.documentElement.scrollWidth > innerWidth ? ["window"] : []),
      ...[...document.querySelectorAll("h1,h2,.tile,.card,.learning-links a,.brand,nav,.search-box,.bar,.empty,.selection")]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.outerHTML.slice(0, 80)),
      ...[...document.images].filter((img) => !img.naturalWidth).map((img) => img.src),
    ]);
    assert.deepEqual(
      failures,
      [],
      `${page.url()} at ${page.viewportSize()?.width}px · ${JSON.stringify(failures)}`,
    );
  };
  const visit = async (path) => {
    await page.goto(root + path);
    await layout();
  };
  const shot = async (name) => {
    if (base === "/") await page.screenshot({ path: join(output, `${name}.png`), fullPage: true });
  };
  try {
    for (const lang of ["en", "si"]) {
      await page.setViewportSize({ width: 1161, height: 780 });
      await visit(`${lang}/`);
      for (const level of ["grade5", "ol", "al"]) {
        const tile = page.locator(`.tile.${level}`);
        assert.equal(await tile.getAttribute("href"), `${base}${lang}/levels/${level}/`);
        assert.ok(await tile.locator(".level-art img").isVisible());
      }
      const updates = page.locator(".recent-resources");
      const cards = updates.locator(".card");
      const count = await cards.count();
      assert.ok(count <= 6);
      if (count) {
        const first = cards.first();
        const id = await first.getAttribute("data-resource");
        assert.equal(await first.locator("a").getAttribute("href"), `${base}${lang}/r/${id}/`);
        if (count === 1) {
          assert.ok(await first.evaluate((el) => el.offsetWidth === el.parentElement.offsetWidth));
        }
        await first.locator("h3").click({ force: true });
        await page.waitForURL(`${root}${lang}/r/${id}/`);
        await visit(`${lang}/`);
        await updates.locator(".section-heading a").click();
        await page.waitForURL(`${root}${lang}/search/?sort=updated`);
        await page.waitForFunction(() => document.querySelector("[name=sort]")?.value === "updated");
        await visit(`${lang}/`);
      } else {
        assert.ok(await updates.locator(".empty").isVisible());
      }
      for (const section of ["classes", "courses"]) {
        const path = `${base}${lang}/${section}/`;
        assert.equal(await page.locator(`.learning-links a[href="${path}"]`).count(), 1);
        await page.locator(`#navigation a[href="${path}"]`).click();
        await page.waitForURL(`${root}${lang}/${section}/`);
        await layout();
        if (lang === "si" && section === "classes") {
          // Exercise the header with wider Sinhala glyphs, including fallback fonts.
          const wider = await page.addStyleTag({
            content: "#navigation a{font-size:19px!important;letter-spacing:1px!important}",
          });
          await layout();
          await wider.evaluate((node) => node.remove());
        }
        assert.ok(await page.locator(".vacant").isVisible());
        assert.equal(await page.locator("[data-listing],.poster img,.contact").count(), 0);
        await page.locator(".brand").click();
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await visit("");
    await shot("home-en-desktop");
    const brandBase = `${base}brand/`;
    const manifest = JSON.parse(await readFile(join(dir, "brand/site.webmanifest"), "utf8"));
    assert.equal(manifest.scope, base);
    assert.equal(manifest.start_url, base);
    assert.deepEqual(
      manifest.icons.map((i) => i.src),
      [192, 512].map((size) => `${brandBase}${size}.png`),
    );
    for (const size of [16, 32, 96, 180, 192, 512]) {
      const png = await readFile(join(dir, "brand", `${size}.png`));
      assert.equal(png.readUInt32BE(16), size);
      assert.equal(png.readUInt32BE(20), size);
      if (size <= 180)
        assert.equal(await page.locator(`link[href="${brandBase}${size}.png"]`).count(), 1);
    }
    assert.equal(
      new URL(await page.locator('meta[property="og:image"]').getAttribute("content")).pathname,
      `${brandBase}512.png`,
    );
    assert.equal(await page.locator(".footer-grid nav").count(), 3);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.locator(".masthead.compact").waitFor();
    await page.locator(".to-top").click();
    await page.waitForFunction(() => scrollY === 0 && !document.querySelector(".masthead.compact"));
    await visit("");
    await page.keyboard.press("Tab");
    assert.equal(await page.locator(".skip:focus-visible").count(), 1);
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    assert.equal(await page.locator("#query:focus").count(), 1);
    await page.keyboard.type("2024");
    await page.keyboard.press("Enter");
    await page.waitForURL(`${root}en/search/?q=2024`);
    assert.equal(await page.locator("#query").inputValue(), "2024");
    await visit("si/");
    await shot("home-si-desktop");
    const input = page.locator("#query");
    await input.focus();
    assert.equal(await page.getByRole("option").first().textContent(), "2024");
    await page.locator(".forget").click();
    assert.equal(await input.getAttribute("aria-expanded"), "false");
    await input.fill("maths");
    assert.equal(await page.getByRole("option").first().textContent(), "ගණිතය");
    await input.press("ArrowDown");
    assert.equal(await input.getAttribute("aria-activedescendant"), "choice-0");
    await input.press("Escape");
    assert.equal(await input.inputValue(), "maths");
    await page.locator(".erase").click();
    assert.equal(await input.inputValue(), "");
    assert.equal(await input.getAttribute("aria-expanded"), "false");
    await input.fill("ගණිතය");
    await input.press("ArrowDown");
    await input.press("Enter");
    await page.waitForURL(`${root}si/search/?subject=mathematics`);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await visit("en/");
    const motion = page.locator(".motion");
    const animations = () => page.locator(".study").evaluate((svg) =>
      svg.getAnimations({ subtree: true }).map((a) => a.playState),
    );
    assert.ok((await animations()).includes("running"));
    await motion.click();
    assert.deepEqual([...new Set(await animations())], ["paused"]);
    await motion.click();
    assert.deepEqual([...new Set(await animations())], ["running"]);
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.ok(await motion.isHidden());
    assert.deepEqual(await animations(), []);
    await page.emulateMedia({ reducedMotion: null });
    await page.setViewportSize({ width: 320, height: 700 });
    await input.fill("science");
    await layout();
    await page.getByRole("option", { name: "Science", exact: true }).click();
    await page.waitForURL(`${root}en/search/?subject=science`);
    await page.setViewportSize({ width: 1440, height: 900 });
    await visit("en/levels/ol/?year=2022&medium=ta&subject=mathematics#main");
    await page.locator(".languages [lang=si]").click();
    await page.waitForURL(`${root}si/levels/ol/?year=2022&medium=ta&subject=mathematics#main`);
    await layout();
    for (const width of [390, 320, 720]) {
      await page.setViewportSize({ width, height: width === 720 ? 450 : 844 });
      for (const lang of ["en", "si"]) {
        await visit(`${lang}/`);
        if (width === 390) await shot(`home-${lang}-mobile`);
        assert.equal(
          await page.locator(`.footer-grid a[href="${base}${lang}/levels/ol/"]`).count(),
          1,
        );
        await page.locator(".menu").focus();
        await page.keyboard.press("Enter");
        await page.keyboard.press("Tab");
        assert.equal(await page.locator("#navigation a:focus-visible").count(), 1);
        assert.equal(await page.locator("#navigation a svg:visible").count(), 6);
        await page.keyboard.press("Escape");
        assert.equal(await page.locator(".menu:focus").count(), 1);
        assert.equal(await page.locator("#navigation").isVisible(), false);
        for (const path of [
          "papers/",
          "provinces/?province=central",
          "lessons/",
          "levels/grade5/",
          "levels/ol/",
          "levels/al/",
          "help/",
          "privacy/",
          "rights/",
          "about/",
          "search/?q=கணிதம்&medium=ta",
        ]) {
          await visit(`${lang}/${path}`);
        }
        assert.equal(await page.locator("#query").inputValue(), "கணிதம்");
        const fonts = await page.evaluate(() =>
          [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
        );
        assert.ok(
          fonts.some((f) => f.includes("Tamil")),
          fonts.join(","),
        );
        if (lang === "si") assert.ok(fonts.some((f) => f.includes("Sinhala")));
        if (width === 390 && lang === "si") await shot("search-ta-mobile");
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const lang of ["en", "si"]) {
      await visit(`${lang}/`);
      await page.evaluate(() => {
        document.documentElement.style.zoom = "200%";
      });
      await layout();
    }
    const basic = await browser.newPage({
      javaScriptEnabled: false,
      viewport: { width: 320, height: 700 },
    });
    try {
      await basic.goto(`${root}si/`);
      assert.equal(await basic.locator(".menu").isVisible(), false);
      assert.equal(await basic.locator("#navigation a:visible").count(), 6);
      assert.equal(await basic.evaluate(() => document.documentElement.scrollWidth), 320);
    } finally {
      await basic.close();
    }
    await visit("bad/address/");
    assert.equal(await page.locator(".prose [lang=si] a").getAttribute("href"), `${base}si/`);
    assert.deepEqual(errors, []);
    console.log(
      "Passed layout, navigation, script fonts, keyboard, search, zoom and 404 checks at",
      base,
    );
  } finally {
    await page.close();
    server.close();
  }
}

const browser = await chromium.launch({
  channel: process.env.SISUNENA_BROWSER || (process.env.GITHUB_ACTIONS ? undefined : "chrome"),
  headless: true,
});
try {
  await check(browser, "site/dist", "/");
  const project = await readFile("site/dist-project/index.html", "utf8");
  const base = project.match(/href="(\/[A-Za-z0-9_.-]+\/)en\/"/)?.[1];
  assert.ok(base, "Build the GitHub project path before running UI checks.");
  await check(browser, "site/dist-project", base);
} finally {
  await browser.close();
}
