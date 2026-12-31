import { spawnSync } from "node:child_process";
import { projectBase } from "./paths.mjs";
import repositories from "../apps/publisher/repositories.json" with { type: "json" };

const preview = process.argv[2] === "preview";
const project = process.argv[preview ? 3 : 2] || new URL(repositories.hosting).pathname.split("/").at(-1).replace(/\.git$/, "");
const base = projectBase(project);
console.log("Library preview base", base);
const result = spawnSync(
  process.execPath,
  [process.env.npm_execpath, "run", preview ? "preview" : "build", "-w", "site"],
  {
    stdio: "inherit",
    env: { ...process.env, SISUNENA_PROJECT: project },
  },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
if (!preview && !process.exitCode) {
  const { checkOutput } = await import("./output.mjs");
  await checkOutput("site/dist-project", "resources", base);
}
