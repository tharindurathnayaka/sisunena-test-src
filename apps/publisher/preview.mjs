import { join } from "node:path";
import { mkdir, readFile, writeFile, copyFile } from "node:fs/promises";
import { loadCatalog } from "@sisunena/catalog/loader";
import { withBanners, exportBanners } from "../../scripts/banners.mjs";
import { serve } from "../../scripts/serve.mjs";
import { project } from "./workspace.mjs";

// A separate origin serves generated HTML. It has no access to the editor API.
export async function renderPreview(store, proposal) {
  const { build } = await import("astro");
  const { record, folder, key } = proposal;
  const outDir = join(store.storage, "previews", key);
  const ad = !!record.banner;
  const resources = ad
    ? []
    : [
        ...(await loadCatalog("resources", store.root)).records.filter((row) => row.id !== record.id),
        record,
      ];
  const snapshot = ad
    ? {
        listings: await withBanners(folder, [record]),
        demo: true,
        today: "",
        contact: "contact@example.invalid",
      }
    : { listings: [], demo: false, today: "", contact: null };
  await build({
    root: join(project, "site"),
    configFile: false,
    site: "https://example.invalid",
    outDir,
    logLevel: "silent",
    vite: {
      define: { __DIRECTORY__: JSON.stringify(snapshot) },
      plugins: [
        {
          name: "private-publisher-preview",
          enforce: "pre",
          load(id) {
            if (id.replaceAll("\\", "/").endsWith("/site/src/library.ts"))
              return `export const resources=${JSON.stringify(resources)};`;
          },
        },
      ],
    },
  });
  if (ad) await exportBanners(folder, outDir, snapshot.listings);
  else
    for (const asset of record.assets)
      if (asset.source.provider === "site") {
        const path = asset.source.path;
        await mkdir(join(outDir, path, ".."), { recursive: true });
        await copyFile(join(folder, "site/public", path), join(outDir, path));
      }
  for (const lang of ["en", "si"]) {
    for (const path of [proposal.path, proposal.archive].filter(Boolean)) {
      const target = join(outDir, lang, path, "index.html");
      const html = await readFile(target, "utf8");
      await writeFile(
        target,
        html.replace("</head>", '<meta name="robots" content="noindex,nofollow"></head>'),
      );
    }
  }
  return serve(outDir, "/");
}
