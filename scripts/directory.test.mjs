import assert from "node:assert/strict";
import test from "node:test";
import { validateRecords } from "@sisunena/catalog/validation";
import example from "../docs/catalog/listing.example.json" with { type: "json" };
import { changePlacement, checkSettings, publication, revision } from "./directory.mjs";

const rows = [example];
const settings = { contact: "contact@example.invalid", approved: {}, withdrawn: [] };
const approved = changePlacement(rows, settings, "approve", example.id, true);
const day = new Date("2027-01-15T12:00Z");

test("listing window includes the entire first and last Sri Lanka calendar day", () => {
  for (const [instant, date, count] of [
    ["2026-12-31T18:29:59.999Z", "2026-12-31", 0],
    ["2026-12-31T18:30:00Z", "2027-01-01", 1],
    ["2027-01-31T18:29:59.999Z", "2027-01-31", 1],
    ["2027-01-31T18:30:00Z", "2027-02-01", 0],
  ]) {
    const snapshot = publication(rows, approved, new Date(instant), true);
    assert.equal(snapshot.today, date);
    assert.equal(snapshot.listings.length, count);
  }
});

test("approval matches reviewed content, withdrawal overrides approval and renewals need review", () => {
  const visible = (config, record = example) => publication([record], config, day, true).listings.length;
  assert.equal(visible(settings), 0);
  assert.equal(visible(approved), 1);
  assert.equal(visible(approved, { ...example, endsOn: "2027-02-01" }), 0);
  assert.equal(visible(approved, { ...example, medium: ["ta"] }), 0);
  assert.equal(visible(approved, { ...example, bannerHash: "changed" }), 0);
  const removed = changePlacement(rows, approved, "withdraw", example.id, true);
  assert.equal(visible(removed), 0);
  assert.equal(visible({ ...removed, approved: approved.approved }), 0);
  assert.throws(() => changePlacement(rows, settings, "approve", "missing", true));
  assert.equal(approved.approved[example.id], revision(example));
});

test("production settings reject private fields, placeholders and missing active contact", () => {
  assert.throws(() => checkSettings(settings));
  assert.throws(() => checkSettings({ ...settings, contact: null, teacher: "name" }));
  assert.throws(() => checkSettings({ ...settings, contact: "https://example.com" }));
  assert.throws(() => publication(rows, { ...approved, contact: null }, day));
  assert.throws(() => changePlacement(rows, { ...settings, contact: null }, "approve", example.id));
  assert.doesNotThrow(() => checkSettings({ ...settings, contact: null }));
});

test("public listing text rejects disguised numbers, handles, social links and billing fields", () => {
  for (const changes of [
    { paymentProof: "private" },
    { enquiryId: "private" },
    { teacher: "private" },
    { id: "class-077-123-4567" },
    { schedule: { ...example.schedule, si: "０７７ １２３ ４５６７" } },
    ...[
      "077 12 34 567",
      "077-123-4567",
      "＠handle",
      "WhatsApp group",
      "name at host dot com",
      "host . lk",
    ].map((en) => ({ summary: { ...example.summary, en } })),
  ]) {
    const result = validateRecords("listings", [
      { file: "item.json", data: { ...example, ...changes } },
    ]);
    assert.ok(result.issues.length, JSON.stringify(changes));
  }
});
