import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { build } from "astro";
import { changePlacement, loadDirectory } from "./directory.mjs";
import { checkDirectory } from "./output.mjs";
import { buildIntegrated } from "./integrated.mjs";

const [action, id] = process.argv.slice(2);
const { records, settings } = await loadDirectory();
const next = changePlacement(records, settings, action, id);
await writeFile("directory/publication.json", `${JSON.stringify(next, null, 2)}\n`);
console.log("Updated local review state. Building the directory…");
await build({ root: resolve("directory") });
await checkDirectory();
await buildIntegrated();
console.log("Local directory verified. No files were deployed.");
