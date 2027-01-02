# Phase 6 · Build the paid listings directory

**Phase 6.1 update** — Classes and Courses are part of the main website. Keep the initial Pages output free of ads and posters. Use the [integrated build](../04-listings.md) for the subsequent hosting stage. This replaces the original separate directory launch plan below.

**Requires** the shared interface from phase 2 and [listing rules](../04-listings.md). Run before connecting either publisher target.

## Codex prompt

> Implement only phase 6 of Sisunena using docs/phases/06-paid-listings.md. Read README.md, the shared rules in docs/07-codex-phases.md and the latest entry in docs/implementation-log.md. Complete the checklist and run the applicable regression checks. Record the evidence and any unfinished work in the implementation log. Keep the work local. Stop at the end of this task.

## Work checklist

- [x] Use the public listing schema and read the official contact from shared directory configuration.
- [x] Apply the paid label, eligibility dates and withdrawal rules. Keep teacher communications and payments private.
- [x] Verify expiry in Sri Lanka time and inspect the library and directory builds separately for unintended data.

## Scope and acceptance tests

**Task** Generate bilingual tuition and course pages from the separate listing schema. Use a paid label, offline payment workflow, private intake and only the centrally configured Sisunena contact. Isolate the directory from the library artifact. Add daily expiry builds in Asia/Colombo and immediate withdrawal support.

**Check** Simulate the day before, first day, last day and day after a placement. Reject unapproved fields and inspect generated output for teacher contact leaks. Confirm the public site includes no receipt, private enquiry or payment fields. An unavailable directory must leave library pages working.

## Handoff

Record the result in the [implementation log](../implementation-log.md). Include changed files, verification results and remaining dependencies. Keep the phase open if any required check is pending.

[All phases](../07-codex-phases.md) · [Next phase · Windows editor](07-windows-editor.md)
