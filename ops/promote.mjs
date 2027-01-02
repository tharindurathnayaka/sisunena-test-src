import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

export function managed(path) {
  if (!/^[\w./ -]+$/.test(path) || path.split("/").some((p) => !p || p.startsWith(".")))
    return false;
  if (path === "apps/publisher/repositories.json") return false;
  return (
    /^(site\/(src|public\/(art|fonts))|directory\/src|packages|apps\/publisher|scripts)\//.test(
      path,
    ) ||
    /^(site\/|directory\/)?(package\.json|tsconfig\.json|astro\.config\.mjs)$/.test(path) ||
    [
      "package-lock.json",
      "biome.json",
      "referaces/logo.jpeg",
      "Sisunena Admin.cmd",
      "Start Website.cmd",
      "Setup.cmd",
    ].includes(path)
  );
}
export function prepare(action, sha, cwd = process.cwd()) {
  const git = (...args) =>
    execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }).trimEnd();
  const receipt = "ops/release.json";
  const tree = (ref) => {
    const files = new Map();
    for (const entry of git("ls-tree", "-rz", ref).split("\0").filter(Boolean)) {
      const [meta, path] = entry.split("\t");
      if (!managed(path)) continue;
      if (!/^100(644|755) blob [0-9a-f]{40}$/.test(meta))
        throw new Error("Unexpected code entry " + path);
      files.set(path, meta);
    }
    if (
      !files.has("package.json") ||
      !files.has("apps/publisher/github.mjs") ||
      !files.has("site/package.json")
    )
      throw new Error("Incomplete application");
    return files;
  };
  const fingerprint = (files) =>
    createHash("sha256")
      .update(JSON.stringify([...files]))
      .digest("hex");
  const base = git("rev-parse", "HEAD");
  const current = tree(base);
  if (git("status", "--porcelain")) throw new Error("Use a clean production checkout.");
  if (action === "baseline") {
    if (git("ls-files", receipt)) throw new Error("Already initialised");
    sha = base;
  } else {
    const prior = JSON.parse(git("show", base + ":" + receipt));
    if (prior.code !== fingerprint(current))
      throw new Error("Production code changed outside promotion. Review and reconcile first.");
    if (action === "rollback") {
      sha = prior.previous;
      if (!/^[0-9a-f]{40}$/.test(sha ?? "")) throw new Error("No previous production release.");
      git("merge-base", "--is-ancestor", sha, base);
    } else if (action === "promote") {
      if (!/^[0-9a-f]{40}$/.test(sha) || git("rev-parse", "refs/remotes/test/main") !== sha)
        throw new Error("Select the current tested main commit.");
    } else throw new Error("Unknown release action");
  }
  const next = tree(sha);
  if (action !== "baseline" && fingerprint(current) === fingerprint(next))
    throw new Error("No application changes");
  const lines = [];
  for (const [path] of current)
    if (!next.has(path)) lines.push("0 " + "0".repeat(40) + "\t" + path);
  for (const [path, meta] of next) if (current.get(path) !== meta) lines.push(meta + "\t" + path);
  if (lines.length)
    execFileSync("git", ["update-index", "-z", "--index-info"], {
      cwd,
      input: lines.join("\0") + "\0",
    });
  const result = {
    action,
    from: sha,
    previous: action === "baseline" ? null : base,
    code: fingerprint(next),
  };
  writeFileSync(resolve(cwd, receipt), JSON.stringify(result, null, 2) + "\n");
  git("add", "--", receipt);
  if (fingerprint(tree(git("write-tree"))) !== result.code)
    throw new Error("Staged code differs from selected version");
  return result;
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url)
  console.log(prepare(process.argv[2], process.argv[3]));
