import { defineConfig } from "astro/config";
import { directoryBuild } from "../scripts/directory.mjs";

export default defineConfig({
  output: "static",
  integrations: [directoryBuild()],
  site: "https://listings.sisunena.lk",
  base: "/",
  outDir: "./dist",
  devToolbar: { enabled: false },
});
