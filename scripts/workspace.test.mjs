import { strict as assert } from "node:assert";
import { test } from "node:test";
import { schemaVersions } from "@sisunena/catalog";
import { projectBase } from "./paths.mjs";

test("library and directory reference the agreed catalog formats", () => {
  assert.deepEqual(schemaVersions, { resources: 2, listings: 1 });
});

test("the custom domain uses root and project builds keep the repository name", () => {
  assert.equal(projectBase(), "/");
  assert.equal(projectBase("Sisunena-Web.lk"), "/Sisunena-Web.lk/");
});

test("reject invalid project paths", () => {
  for (const name of ["..", ".", "../files", "a/b", "/absolute", "https://example.org"]) {
    assert.throws(() => projectBase(name));
  }
});
