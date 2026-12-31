import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { PDFDocument } from "pdf-lib";
import { workspace } from "./workspace.mjs";
import { blank } from "./model.mjs";
import { github, settings } from "./github.mjs";
import { rehearsal } from "./rehearsal.mjs";
import { releases } from "./releases.mjs";

async function example() {
  await mkdir(".astro", { recursive: true });
  const root = await mkdtemp(resolve(".astro/publishing-test-"));
  for (const name of ["paper", "lesson"])
    await mkdir(join(root, "content/resources", name), { recursive: true });
  const store = await workspace(join(root, "private"), root);
  const draft = blank("national", "2026-12-30");
  Object.assign(draft.data, {
    id: "math-review",
    medium: "en",
    title: { en: "Maths" },
    year: "2024",
    subject: "mathematics",
    credit: "Local test",
  });
  draft.review = true;
  Object.assign(draft.assets[0].source, {
    url: "https://drive.google.com/file/d/mock123/view",
    checked: true,
  });
  return { store, draft };
}
const step = async (pub, id) => (await pub.command("step", { id })).jobs.find((j) => j.id === id);
async function finish(pub, id) {
  for (let count = 0; count < 6; count++) {
    const job = await step(pub, id);
    assert.ifError(job.error);
    if (job.stage === "verified") return job;
  }
  assert.fail("Rehearsal did not finish");
}
test("real static rehearsal survives lost responses, retries, PDF moves, rollback and withdrawal", async (t) => {
  const { store, draft } = await example();
  const provider = await rehearsal(store.storage);
  const initial = await releases(store, {
    provider: {
      ...provider,
      async submit(...args) {
        await provider.submit(...args);
        throw new Error("Interrupted");
      },
    },
  });
  const plan = await store.prepare(draft);
  assert.equal((await initial.bind(plan, draft)).action, "publish");
  assert.deepEqual(plan.paths, [plan.metadata]);
  const input = { key: plan.key, action: "publish" };
  const { id } = await initial.command("submit", input);
  assert.match((await step(initial, id)).error, /Interrupted/);
  initial.close();
  const resumed = await rehearsal(store.storage);
  let fail = true;
  const pub = await releases(store, {
    provider: {
      ...resumed,
      async merge(job) {
        const sha = await resumed.merge(job);
        if (fail) {
          fail = false;
          throw new Error("Lost merge response");
        }
        return sha;
      },
    },
  });
  t.after(() => pub.close());
  assert.equal((await pub.command("submit", input)).id, id);
  assert.equal((await step(pub, id)).pr, 1);
  assert.match((await step(pub, id)).error, /Lost merge/);
  const first = await finish(pub, id);
  assert.equal(first.pr, 1);
  const reopened = await releases(store);
  try {
    const history = await reopened.command("state");
    assert.equal((await fetch(history.jobs[0].url)).status, 200);
  } finally {
    reopened.close();
  }
  const stale = await store.prepare(draft);
  await pub.bind(stale, draft);
  const pdf = (job) => fetch(new URL("/files/math-review/questions.pdf", job.url));
  assert.equal((await pdf(first)).status, 404);
  const drive = draft.assets[0].source;
  const doc = await PDFDocument.create();
  doc.addPage().drawText("Fictional test");
  const bytes = Buffer.from(await doc.save());
  draft.assets[0].source = { provider: "site", file: await store.upload(bytes, "pdf") };
  async function replace() {
    const next = await store.prepare(draft);
    const { action } = await pub.bind(next, draft);
    assert.equal(action, "replace");
    return finish(pub, (await pub.command("submit", { key: next.key, action })).id);
  }
  const second = await replace();
  await assert.rejects(pub.command("submit", { key: stale.key, action: "replace" }), /stale/);
  assert.deepEqual(Buffer.from(await (await pdf(second)).arrayBuffer()), bytes);
  draft.assets[0].source = drive;
  const third = await replace();
  assert.equal((await pdf(third)).status, 404);
  const undo = await finish(
    pub,
    (await pub.command("submit", { key: third.id, action: "rollback" })).id,
  );
  assert.deepEqual(Buffer.from(await (await pdf(undo)).arrayBuffer()), bytes);
  const removed = await finish(
    pub,
    (await pub.command("submit", { key: undo.id, action: "withdraw" })).id,
  );
  assert.equal(removed.removed, true);
  const url = resumed.currentUrl();
  assert.equal((await fetch(`${url}en/r/math-review/`)).status, 404);
  assert.equal((await pdf({ url })).status, 404);
  assert.equal((await pub.command("state")).jobs.length, 5);
});

test("a separate website publication has one PDF and overlapping clicks cannot duplicate it", async (t) => {
  const { store, draft } = await example();
  const pub = await releases(store);
  t.after(() => pub.close());
  const doc = await PDFDocument.create();
  doc.addPage().drawText("Standalone");
  const bytes = Buffer.from(await doc.save());
  draft.assets[0].source = { provider: "site", file: await store.upload(bytes, "pdf") };
  const plan = await store.prepare(draft);
  const { action } = await pub.bind(plan, draft);
  assert.equal(action, "publish");
  assert.equal(plan.paths.length, 2);
  const send = () => pub.command("submit", { action, key: plan.key });
  const first = send();
  await assert.rejects(send(), /already being processed/);
  const { id } = await first;
  const result = await finish(pub, id);
  assert.equal((await send()).id, id);
  assert.equal((await pub.command("state")).jobs.length, 1);
  const response = await fetch(new URL("/files/math-review/questions.pdf", result.url));
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes);
});

test("edited snapshots, listings, unexpected remote content and unapproved targets are blocked", async () => {
  const { store, draft } = await example();
  const adapter = await rehearsal(store.storage);
  const pub = await releases(store, {
    provider: { ...adapter, read: async () => Buffer.from("unrelated") },
  });
  assert.equal(await pub.bind({ record: { banner: "poster.png" } }, draft), null);
  const plan = await store.prepare(draft);
  await pub.bind(plan, draft);
  const { id } = await pub.command("submit", { key: plan.key, action: "publish" });
  assert.match((await step(pub, id)).error, /Conflict/);
  assert.equal(await adapter.head(), "0".repeat(40));
  const edited = await store.prepare(draft);
  await pub.bind(edited, draft);
  await writeFile(join(edited.folder, edited.metadata), "changed");
  await assert.rejects(pub.command("submit", { key: edited.key, action: "publish" }), /changed/);
  const path = join(store.storage, "test-target.json");
  for (const override of [
    { source: "tharindurathnayaka/sisunana-website-src" },
    { hosting: config.source },
    { site: "https://other.example/" },
  ]) {
    await writeFile(path, JSON.stringify({ ...config, ...override }));
    await assert.rejects(settings(store.storage));
  }
  await writeFile(
    path,
    JSON.stringify({
      ...config,
      admin: "tharindurathnayaka",
      source: "tharindurathnayaka/sisunena-test-src",
      hosting: "tharindurathnayaka/sisunena-test-host",
      site: "https://tharindurathnayaka.github.io/sisunena-test-host/",
    }),
  );
  assert.equal((await settings(store.storage)).mode, "test");
});
const config = {
  source: "example/practice",
  hosting: "example/host",
  admin: "editor",
  clientId: "public",
  site: "https://example.github.io/host/",
};

function mockGitHub(handler, answers = [], user = "editor") {
  let now = 0;
  const send = (data) => Response.json(data);
  const client = github(
    config,
    async (url, init) => {
      const path = new URL(url).pathname;
      if (path === "/login/device/code")
        return send({ device_code: "private", user_code: "ABCD", interval: 5, expires_in: 90 });
      if (path === "/login/oauth/access_token")
        return send(answers.shift() ?? { access_token: "memory-only", expires_in: 60 });
      assert.equal(init.headers.Authorization, "Bearer memory-only");
      if (path === "/user") return send({ login: user });
      for (const name of [config.source, config.hosting])
        if (path === `/repos/${name}`)
          return send({ full_name: name, permissions: { push: true, pull: true } });
      const reply = handler(path, init.method, init.body && JSON.parse(init.body));
      return reply instanceof Response ? reply : send(reply);
    },
    () => now,
  );
  return {
    client,
    advance: (seconds) => {
      now += seconds * 1000;
    },
  };
}
test("device flow enforces pending, slow down, cancellation, account, expiry and reauthentication", async () => {
  const { client, advance } = mockGitHub(
    () => new Response(null, { status: 401 }),
    [{ error: "authorization_pending" }, { error: "slow_down" }],
  );
  const code = await client.login();
  assert.equal(code.code, "ABCD");
  assert.ok(!JSON.stringify(code).includes("private"));
  assert.equal((await client.poll()).interval, 5);
  advance(5);
  assert.equal((await client.poll()).interval, 5);
  advance(5);
  assert.equal((await client.poll()).interval, 10);
  advance(10);
  assert.deepEqual(await client.poll(), { login: "editor" });
  advance(61);
  assert.equal(client.identity(), null);
  await client.login();
  client.signOut();
  await assert.rejects(client.poll(), /cancelled/);
  await client.login();
  advance(5);
  await client.poll();
  await assert.rejects(client.head(), /expired/);
  assert.equal(client.identity(), null);
  const other = mockGitHub(null, [], "different");
  await other.client.login();
  other.advance(5);
  await assert.rejects(other.client.poll(), /administrator/);
});

test("GitHub transport reuses the branch, requires a successful job and follows both workflow runs", async () => {
  let main = "base",
    ref = false,
    commits = 0,
    merges = 0,
    prCount = 0,
    validated = "failure",
    host = "in_progress";
  const pr = {
    head: { sha: "change" },
    base: { ref: "main" },
    state: "open",
    number: 8,
    mergeable: true,
    mergeable_state: "clean",
  };
  let dispatches = 0;
  const { client, advance } = mockGitHub((path, method, body) => {
    const route = path.replace("/repos/example/practice", "");
    const run = (sha, event) => ({
      workflow_runs: [
        {
          id: 12,
          head_sha: sha,
          event,
          status: "completed",
          conclusion: "success",
          head_repository: { full_name: config.source },
        },
      ],
    });
    switch (route) {
      case "/branches/main":
        return { protected: true, commit: { sha: main } };
      case "/git/ref/heads/publish/one":
        return ref ? { object: { sha: "change" } } : new Response(null, { status: 404 });
      case "/git/commits/base":
        return { tree: { sha: "parent" } };
      case "/git/blobs":
        return { sha: "uploaded" };
      case "/git/trees":
        assert.equal(body.base_tree, "parent");
        assert.deepEqual(
          body.tree.map((f) => f.sha),
          ["uploaded", null],
        );
        return { sha: "tree" };
      case "/git/commits":
        commits++;
        assert.deepEqual(body.parents, ["base"]);
        return { sha: "change" };
      case "/git/refs":
        ref = true;
        throw new Error("Lost response");
      case "/pulls":
        if (method === "POST") {
          prCount++;
          return pr;
        }
        return prCount ? [pr] : [];
      case "/pulls/8":
        return pr;
      case "/actions/workflows/validate.yml/runs":
        return run("change", "pull_request");
      case "/actions/runs/12/jobs":
        return { jobs: [{ name: "validate", conclusion: validated }] };
      case "/pulls/8/merge":
        assert.equal(body.sha, "change");
        merges++;
        return { sha: "merged", merged: true };
      case "/actions/workflows/pages.yml/runs":
        return run("merged", "push");
      case "/repos/example/host/dispatches":
        assert.equal(method, "POST");
        assert.deepEqual(body, {
          event_type: "sisunena-pages",
          client_payload: { commit: "merged", run: 12 },
        });
        dispatches++;
        return new Response(null, { status: 204 });
      case "/repos/example/host/actions/workflows/receive.yml/runs":
        if (host === "waiting") return { workflow_runs: [] };
        return {
          workflow_runs: [
            {
              display_title: "Sisunena merged",
              head_branch: "main",
              status: host,
              conclusion: "success",
            },
          ],
        };
      default:
        assert.fail(route);
    }
  });
  await client.login();
  advance(5);
  await client.poll();
  const job = {
    id: "one",
    base: await client.head(),
    action: "replace",
    resource: "math",
    created: new Date().toISOString(),
  };
  const submit = () =>
    client.submit(
      job,
      new Map([
        ["math.json", Buffer.from("{}")],
        ["old.pdf", null],
      ]),
      async () => {},
    );
  await assert.rejects(submit(), /Lost response/);
  await submit();
  await submit();
  assert.equal(commits, 1);
  assert.equal(prCount, 1);
  main = "new";
  await assert.rejects(client.merge(job), /Main changed/);
  main = "base";
  await assert.rejects(client.merge(job), /Validation failed/);
  validated = "skipped";
  await assert.rejects(client.merge(job), /Validation failed/);
  assert.equal(merges, 0);
  validated = "success";
  job.merge = await client.merge(job);
  assert.equal(merges, 1);
  main = job.merge;
  host = "waiting";
  assert.equal(await client.deploy(job), null);
  assert.equal(await client.deploy(job), null);
  assert.equal(dispatches, 1);
  host = "in_progress";
  assert.equal(await client.deploy(job), null);
  host = "completed";
  assert.equal(await client.deploy(job), config.site);
});
