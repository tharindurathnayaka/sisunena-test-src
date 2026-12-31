import { join, resolve } from "node:path";
import { mkdir, readFile, writeFile, rename, cp } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { loadCatalog } from "@sisunena/catalog/loader";
import { catalogBuild } from "../../scripts/catalog-build.mjs";
import { serve } from "../../scripts/serve.mjs";
import { digest, stamp } from "../../scripts/release.mjs";
import { project } from "./workspace.mjs";

// This adapter has no GitHub client. Its repository, commits and deployments stay on disk.
export async function rehearsal(storage) {
  const root = join(storage, "rehearsal");
  await mkdir(root, { recursive: true });
  const path = join(root, "state.json");
  const state = await readFile(path, "utf8")
    .then(JSON.parse)
    .catch((error) => {
      if (error.code !== "ENOENT") throw error;
      return { main: "0".repeat(40), prs: {} };
    });
  let serving;
  if (state.output && /^[a-f0-9-]{36}$/.test(state.output)) {
    const dir = join(root, "outputs", state.output);
    try {
      const manifest = JSON.parse(await readFile(join(dir, "release.json"), "utf8"));
      if (manifest.commit === state.main) serving = await serve(dir, "/");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  const folder = (sha) => join(root, sha);
  async function persist() {
    await writeFile(`${path}.tmp`, JSON.stringify(state));
    await rename(`${path}.tmp`, path);
  }
  async function read(name, sha) {
    return readFile(join(folder(sha), name)).catch((error) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
  }
  async function submit(job, files) {
    if (!state.prs[job.id]) {
      const sha = digest(job.id).slice(0, 40);
      const parent = folder(state.main);
      const target = folder(sha);
      for (const dir of ["content/resources/paper", "content/resources/lesson", "site/public/files"]) {
        await mkdir(join(parent, dir), { recursive: true });
        await cp(join(parent, dir), join(target, dir), {
          recursive: true,
          filter: (item) => {
            const name = item.slice(parent.length + 1).replaceAll("\\", "/");
            return !files.has(name);
          },
        });
      }
      for (const [name, bytes] of files)
        if (bytes) {
          const dest = join(target, name);
          await mkdir(join(dest, ".."), { recursive: true });
          await writeFile(dest, bytes);
        }
      state.prs[job.id] = { sha, number: Object.keys(state.prs).length + 1 };
      await persist();
    }
    job.commit = state.prs[job.id].sha;
    job.pr = state.prs[job.id].number;
  }
  async function merge(job) {
    if (state.main === job.commit) return job.commit;
    if (job.base !== state.main) throw new Error("Main changed. Prepare again.");
    await loadCatalog("resources", folder(job.commit));
    state.main = job.commit;
    await persist();
    return state.main;
  }
  async function deploy(job) {
    const source = folder(job.merge);
    if (state.main !== job.merge)
      throw new Error("A newer rehearsal has merged. Use the most recent release.");
    const output = randomUUID();
    const dir = resolve(root, "outputs", output);
    for (const name of ["art", "fonts"])
      await cp(join(project, "site/public", name), join(source, "site/public", name), {
        recursive: true,
      });
    const { build } = await import("astro");
    await build({
      root: join(project, "site"),
      configFile: false,
      outDir: dir,
      publicDir: join(source, "site/public"),
      site: "https://example.invalid",
      logLevel: "silent",
      integrations: [catalogBuild("resources", source)],
    });
    await stamp(source, dir, job.merge);
    state.output = output;
    await persist();
    const next = await serve(dir, "/");
    serving?.server.close();
    serving = next;
    return next.root;
  }
  return {
    identity: () => "Local admin",
    head: async () => state.main,
    read,
    submit,
    merge,
    deploy,
    currentUrl: () => serving?.root,
    close: () => serving?.server.close(),
  };
}
