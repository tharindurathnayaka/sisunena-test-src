import { fileURLToPath } from "node:url";
import { loadCatalog, formatIssue } from "@sisunena/catalog/loader";

const workspace = fileURLToPath(new URL("../", import.meta.url));

export async function checkCatalog(kind, root = workspace) {
  const { records, warnings } = await loadCatalog(kind, root);
  if (kind === "listings") {
    const { withBanners } = await import("./banners.mjs");
    await withBanners(root, records);
  }
  for (const warning of warnings) console.warn(formatIssue(warning));
  console.log(`Validated ${records.length} ${kind} for publication.`);
}

export function catalogBuild(kind, root = workspace) {
  return {
    name: "sisunena-catalog",
    hooks: {
      "astro:config:setup": ({ updateConfig }) => {
        updateConfig({ vite: { define: { __CATALOG_ROOT__: JSON.stringify(root) } } });
      },
      "astro:build:start": () => checkCatalog(kind, root),
    },
  };
}
