import { importResource } from "./handover.mjs";
import { randomUUID } from "node:crypto";
import { readFile, writeFile, mkdir, rename, lstat } from "node:fs/promises";
import { join } from "node:path";
import { digest, revision, verifyDelivery } from "../../scripts/release.mjs";
import { uuid } from "./workspace.mjs";
import { github, settings } from "./github.mjs";
import { rehearsal } from "./rehearsal.mjs";

const check = (ok, message) => {
  if (!ok) throw new Error(message);
};
const paths = (job) => [
  ...new Set([job.before, job.after].flatMap((s) => Object.keys(s?.hashes ?? {}))),
];
const latest = (jobs, id) => jobs.find((job) => job.resource === id && job.merge);
const verified = "verified";
function changedFields(before, actual) {
  try {
    const old = JSON.parse(before);
    const current = JSON.parse(actual);
    const keys = new Set([...Object.keys(old), ...Object.keys(current)]);
    return [...keys]
      .filter((k) => JSON.stringify(old[k]) !== JSON.stringify(current[k]))
      .join(", ");
  } catch {
    return "";
  }
}
async function snapshot(storage, s) {
  if (!s) return new Map();
  check(uuid.test(s.key), "Invalid operation.");
  check(
    /^[a-z0-9-]+$/.test(s.resource) &&
      ["paper", "lesson"].some(
        (kind) => s.metadata === `content/resources/${kind}/${s.resource}.json`,
      ) &&
      Object.hasOwn(s.hashes, s.metadata) &&
      revision(s.hashes) === s.revision,
    "Invalid release snapshot.",
  );
  const dir = join(storage, "prepared", s.key, "files");
  const files = new Map();
  for (const [path, expected] of Object.entries(s.hashes)) {
    check(
      path === s.metadata ||
        (path.startsWith(`site/public/files/${s.resource}/`) &&
          /^[a-z0-9-]+\.pdf$/.test(path.split("/")[4]) &&
          path.split("/").length === 5),
      "Unexpected file path.",
    );
    const name = join(dir, path);
    const info = await lstat(name);
    check(info.isFile() && info.nlink === 1, "Only regular staged files are allowed.");
    const bytes = await readFile(name);
    check(digest(bytes) === expected, "Prepared files changed. Prepare a new preview.");
    files.set(path, bytes);
  }
  return files;
}
export async function releases(store, options = {}) {
  const config = options.config ?? (await settings(store.storage));
  const sim = config.mode === "simulation";
  const provider = options.provider ?? (sim ? await rehearsal(store.storage) : github(config));
  const verify = options.verify ?? verifyDelivery;
  const target = digest(JSON.stringify(config)).slice(0, 24);
  const dir = join(store.storage, "releases", target);
  await mkdir(dir, { recursive: true });
  const ledger = join(dir, "history.json");
  const jobs = await readFile(ledger, "utf8")
    .then(JSON.parse)
    .catch((error) => {
      if (error.code === "ENOENT") return [];
      throw error;
    });
  store.setOwnership((key, id) => uuid.test(key) && latest(jobs, id)?.after?.draft === key);
  async function save() {
    const temp = `${ledger}.${randomUUID()}`;
    await writeFile(temp, JSON.stringify(jobs, null, 2), { flag: "wx" });
    await rename(temp, ledger);
  }
  const state = () => ({
    mode: config.mode,
    source: config.source,
    hosting: config.hosting,
    site: config.site,
    login: provider.identity(),
    jobs: jobs.map((j) => ({
      id: j.id,
      action: j.action,
      publisher: j.publisher,
      resource: j.resource,
      stage: j.stage,
      created: j.created,
      error: j.error,
      superseded: j.superseded,
      commit: j.commit,
      merge: j.merge,
      pr: j.pr,
      link: j.link,
      check: j.check,
      run: j.run,
      hostRun: j.hostRun,
      url:
        j.stage === verified && j.after && (!sim || provider.currentUrl())
          ? `${sim ? provider.currentUrl() : config.site}en/r/${j.resource}/`
          : null,
      current: !!j.merge && latest(jobs, j.resource) === j,
      removed: !j.after,
    })),
  });
  // Only a successful preview can create this binding. The browser supplies no files or repository names.
  async function bind(plan, draft) {
    if (plan.record.banner) return null;
    check(uuid.test(draft.key), "Save the draft before publishing.");
    const resource = plan.record.id;
    const hashes = {};
    const saved = JSON.parse(
      await readFile(join(store.storage, "prepared", plan.key, "plan.json"), "utf8"),
    );
    check(saved.target === "library" && uuid.test(plan.key), "Invalid destination.");
    for (const path of plan.paths) hashes[path] = saved.hashes[path];
    const prior = latest(jobs, resource);
    const next = {
      key: plan.key,
      metadata: plan.metadata,
      resource,
      draft: draft.key,
      hashes,
      revision: revision(hashes),
    };
    const current = prior?.after;
    const blocked = current && current.draft !== draft.key;
    const binding = { next, previous: prior?.id ?? null };
    await writeFile(join(dir, `${plan.key}.json`), JSON.stringify(binding), {
      flag: "wx",
    });
    return {
      mode: config.mode,
      source: config.source,
      hosting: config.hosting,
      blocked: blocked ? "This ID belongs to a different draft. Reopen the original draft." : null,
      action: current ? "replace" : "publish",
      removed: Object.keys(current?.hashes ?? {}).filter((path) => !Object.hasOwn(hashes, path)),
    };
  }
  async function enqueue({ key, action }) {
    check(uuid.test(key), "Select a prepared change.");
    const repeat = jobs.find((j) => j.request === key && j.action === action);
    if (repeat) return repeat;
    let previous, after, resource;
    if (["publish", "replace"].includes(action)) {
      const bound = JSON.parse(await readFile(join(dir, `${key}.json`), "utf8"));
      after = bound.next;
      resource = after.resource;
      previous = latest(jobs, resource);
      check((previous?.id ?? null) === bound.previous, "Preview is stale. Prepare again.");
      const current = previous?.after;
      check(action === (current ? "replace" : "publish"), "Confirm the current operation.");
      check(
        !current || current.draft === after.draft,
        "Reopen the original draft to replace this resource.",
      );
      if (current?.revision === after.revision) return previous;
      await snapshot(store.storage, after);
    } else {
      check(["withdraw", "rollback"].includes(action), "Unsupported action.");
      previous = jobs.find((j) => j.id === key);
      check(
        previous?.merge && latest(jobs, previous.resource) === previous,
        "Choose the latest merged change.",
      );
      resource = previous.resource;
      check(
        action !== "rollback" || previous.action !== "import",
        "No earlier local revision for this import.",
      );
      after = action === "rollback" ? previous.before : null;
      check(previous.after || after, "Already withdrawn.");
    }
    const pending = jobs.find(
      (j) => j.resource === resource && !j.merge && j.stage !== verified && !j.superseded,
    );
    if (pending) {
      if (
        pending.after?.revision === after?.revision &&
        (!pending.error || (pending.commit && !pending.failedCheck))
      )
        return pending;
      check(pending.error, "Resume the current release first.");
      check(
        !pending.pr || pending.stage !== "checks" || pending.failedCheck,
        "Reconcile the existing pull request before submitting again.",
      );
      pending.superseded = true;
    }
    const job = {
      id: randomUUID(),
      request: key,
      publisher: provider.identity(),
      action,
      resource,
      stage: "queued",
      created: new Date().toISOString(),
      before: previous?.after ?? null,
      after,
    };
    jobs.unshift(job);
    await save();
    return job;
  }
  async function submit(job) {
    const prior = await snapshot(store.storage, job.before);
    const next = await snapshot(store.storage, job.after);
    const main = await provider.head();
    if (job.base && job.base !== main) {
      job.failedCheck = true;
      throw new Error(
        "Main changed while this release was pending. Check the branch and prepare again.",
      );
    }
    const changes = new Map();
    for (const path of paths(job)) {
      const remote = await provider.read(path, main);
      const expected = prior.get(path);
      if ((remote ? digest(remote) : null) !== (expected ? digest(expected) : null)) {
        const fields =
          path.endsWith(".json") && remote && expected ? changedFields(expected, remote) : "";
        throw new Error(
          `Conflict at ${path}${fields ? ` (${fields})` : ""}. Refresh the source and review this change.`,
        );
      }
      const bytes = next.get(path);
      if (!bytes || !expected || digest(bytes) !== digest(expected))
        changes.set(path, bytes ?? null);
    }
    check(changes.size, "No files changed.");
    job.base = main;
    await save();
    await provider.submit(job, changes, save);
    job.stage = "checks";
  }
  async function step(id) {
    const job = jobs.find((j) => j.id === id);
    check(job && !job.superseded, "Select a current release.");
    if (job.stage === verified || job.stage === "imported") return job;
    check(!job.merge || latest(jobs, job.resource) === job, "A newer change has already merged.");
    try {
      check(provider.identity(), "Sign in to resume the saved operation.");
      delete job.error;
      if (job.stage === "queued") await submit(job);
      else if (job.stage === "checks") {
        const merge = await provider.merge(job);
        if (merge) {
          job.merge = merge;
          job.stage = "deploy";
        }
      } else if (job.stage === "deploy") {
        const url = await provider.deploy(job);
        if (url) {
          job.url = url;
          job.stage = "verify";
        }
      } else if (job.stage === "verify") {
        if (sim && job.url !== provider.currentUrl()) job.stage = "deploy";
        else if (await verify(job.url, job, fetch, provider.newer)) job.stage = verified;
      }
    } catch (error) {
      job.error = error.message;
      if (job.stage === "verify" && sim) job.stage = "deploy";
    }
    await save();
    return job;
  }
  let running = false;
  async function command(name, body = {}) {
    if (name === "state") return state();
    if (name === "login" && !sim) return provider.login();
    if (name === "poll" && !sim) return provider.poll();
    if (name === "logout" && !sim) {
      provider.signOut();
      return state();
    }
    if (!sim && name === "catalog" && provider.identity()) return provider.catalog();
    if (!sim && name === "import" && provider.identity()) {
      check(!running, "Finish the current operation first.");
      running = true;
      try {
        const job = await importResource(store, provider, body.metadata);
        check(
          !jobs.some(
            (j) =>
              j.resource === job.resource &&
              !j.superseded &&
              !["verified", "imported"].includes(j.stage),
          ),
          "Resolve pending changes first.",
        );
        jobs.unshift(job);
        await save();
        return { key: job.after.draft };
      } finally {
        running = false;
      }
    }
    check(["submit", "step"].includes(name), "Unknown release command.");
    check(!running, "Release is already being processed.");
    running = true;
    try {
      const job = name === "submit" ? await enqueue(body) : await step(body.id);
      return { id: job.id, ...state() };
    } finally {
      running = false;
    }
  }
  return { bind, command, close: () => provider.close?.() };
}
