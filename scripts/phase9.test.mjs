import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { prepare, managed } from "../ops/promote.mjs";
import { github, settings, target } from "../apps/publisher/github.mjs";
import { releases } from "../apps/publisher/releases.mjs";
import { workspace } from "../apps/publisher/workspace.mjs";
import { connect } from "../ops/connect-test.mjs";
import { PDFDocument } from "pdf-lib";

const fresh = () => mkdtempSync(join(tmpdir(), "sisunena9-"));
test("new installations are local and production must be deliberately selected", async () => {
  const root = fresh();
  assert.equal((await settings(root)).mode, "simulation");
  await connect("Iv1234567890123456", root, "production");
  assert.equal((await settings(root)).mode, "production");
  await assert.rejects(connect("Iv1234567890123456", root), /separate/);
});
test("active publisher is checked again when a publisher changes mid-session", async () => {
  let time = 0,
    activePublisher = "another-editor";
  const config = target("production", "public");
  const provider = github(
    config,
    async (url) => {
      if (url.endsWith("/device/code"))
        return Response.json({ device_code: "device", user_code: "code", expires_in: 30 });
      if (url.endsWith("/access_token"))
        return Response.json({ access_token: "fake", expires_in: 600 });
      if (url.endsWith("/user")) return Response.json({ login: "another-editor" });
      if (url.includes("/contents/publisher.json")) return Response.json({ activePublisher });
      if (url.endsWith("/branches/main"))
        return Response.json({ protected: true, commit: { sha: "ok" } });
      return Response.json({
        full_name: url.split("/repos/")[1],
        permissions: { pull: true, push: url.endsWith("-src") },
      });
    },
    () => time,
  );
  await provider.login();
  time += 5000;
  await provider.poll();
  assert.equal(await provider.head(), "ok");
  activePublisher = "different";
  await assert.rejects(provider.head(), /active publisher/);
});
test("a second computer can edit an existing website PDF and keep external links external", async () => {
  const root = fresh();
  for (const kind of ["paper", "lesson"])
    mkdirSync(join(root, "content/resources", kind), { recursive: true });
  const store = await workspace(join(root, "private"), root);
  const pdf = await PDFDocument.create();
  pdf.addPage();
  const file = Buffer.from(await pdf.save());
  const metadata = "content/resources/paper/exam-one.json";
  const record = {
    version: 2,
    id: "exam-one",
    title: { en: "English",si: "\u0d89\u0d82\u0d9c\u0dca\u200d\u0dbb\u0dd3\u0dc3\u0dd2" },
    kind: "paper",
    series: "national",
    level: "ol",
    subject: "english",
    medium: "si",
    credit: "Test",
    updated: "2026-12-30",
    year: 2026,
    assets: [
      {
        role: "questions",
        key: "questions",
        bytes: file.length,
        source: { provider: "site", path: "files/exam-one/questions.pdf" },
      },
      {
        role: "solutions",
        key: "solutions",
        source: { provider: "drive", url: "https://drive.google.com/file/d/mock123/view" },
      },
    ],
  };
  const provider = {
    identity: () => "new-editor",
    head: async () => "abc",
    read: async (path) => (path === metadata ? Buffer.from(JSON.stringify(record)) : file),
  };
  const pub = await releases(store, { provider, config: target("test", "public") });
  const { key } = await pub.command("import", { metadata });
  const draft = await store.restore(key);
  assert.equal(draft.assets[1].source.checked, false);
  draft.assets[1].source.checked = true;
  draft.data.title.en = "Revised";
  draft.review = true;
  const plan = await store.prepare(draft);
  assert.equal(plan.paths.length, 2);
  assert.equal((await pub.bind(plan, draft)).action, "replace");
  await assert.rejects(pub.command("import", { metadata: "../file" }));
});
test("promote and roll back only application code, including file deletions", () => {
  for (const path of [
    "content/taxonomy/catalog.json",
    "site/public/files/a/b.pdf",
    "content/listings/test.json",
    "apps/publisher/repositories.json",
    ".github/workflows/pages.yml",
    "private/token",
    "scripts/../content",
  ])
    assert.equal(managed(path), false);
  const cwd = fresh();
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  const save = (path, data) => {
    mkdirSync(join(cwd, path, ".."), { recursive: true });
    writeFileSync(join(cwd, path), data);
  };
  const commit = () => {
    git("commit", "-qm", "fixture");
    return git("rev-parse", "HEAD");
  };
  git("init", "-q", "-b", "main");
  git("config","core.fsmonitor","false");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.invalid");
  git("config", "commit.gpgsign", "false");
  for (const path of [
    "package.json",
    "apps/publisher/github.mjs",
    "site/package.json",
    "site/src/old.js",
    "content/resources/paper/real.json",
    "ops/README",
  ])
    save(path, "initial");
  git("add", ".");
  commit();
  prepare("baseline", "", cwd);
  commit();
  git("switch", "-qc", "feature");
  save("site/src/new.js", "feature");
  save("content/resources/paper/real.json", "fake");
  git("rm", "-q", "site/src/old.js");
  git("add", ".");
  const sha = commit();
  git("update-ref", "refs/remotes/test/main", sha);
  git("switch", "-q", "main");
  assert.throws(() => prepare("promote", "a".repeat(40), cwd));
  prepare("promote", sha, cwd);
  commit();
  assert.equal(git("show", "HEAD:content/resources/paper/real.json"), "initial");
  assert.equal(git("show", "HEAD:site/src/new.js"), "feature");
  git("add", "site/src/old.js");
  git("rm", "-qf", "site/src/old.js");
  git("restore", "--worktree", "--", "site");
  save("content/resources/paper/real.json", "later");
  git("add", "content");
  commit();
  prepare("rollback", "", cwd);
  commit();
  assert.equal(git("show", "HEAD:site/src/old.js"), "initial");
  assert.equal(git("show", "HEAD:content/resources/paper/real.json"), "later");
});
