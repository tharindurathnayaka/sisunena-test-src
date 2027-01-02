import { defineConfig } from "astro/config";
import { projectBase } from "../scripts/paths.mjs";
import { catalogBuild } from "../scripts/catalog-build.mjs";

const project = process.env.SISUNENA_PROJECT;

export default defineConfig({
  output: "static",
  integrations: [catalogBuild("resources")],
  site: project ? "https://tharindurathnayaka.github.io" : "https://www.sisunena.lk",
  base: projectBase(project),
  outDir: project ? "./dist-project" : "./dist",
  devToolbar: { enabled: false },
});
