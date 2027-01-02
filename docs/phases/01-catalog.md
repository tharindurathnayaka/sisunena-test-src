# Phase 1 · Build the catalog and validator

One shared validator checks learning resources and paid listings before either build.

**Requires** phase 0 and the [catalog contract](../catalog/resource.schema.json).

## Codex prompt

> Implement only phase 1 of Sisunena using docs/phases/01-catalog.md. Read README.md, the shared rules in docs/07-codex-phases.md and the latest entry in docs/implementation-log.md. Complete the checklist and run the applicable regression checks. Record the evidence and any unfinished work in the implementation log. Keep the work local. Stop at the end of this task.

## Work checklist

- [x] Use the supplied schema versions and keep test fixtures separate from publishable records.
- [x] Build the subject and province lookups, validate relationships and individual source locations, and require the official year for every paper.
- [x] Run the Python reference checks and equivalent application tests. Cover 432 provincial combinations and reject invalid national and provincial records.

## Scope and acceptance tests

**Task** Load one JSON record per item. Share the versioned schemas between the build and future editor. Implement cross-record checks, grade-specific subject lists, province codes, stable IDs and source validation. Derive O/L for Grades 6–11 and A/L for Grades 12–13 in provincial mode. Keep national levels independent. Reject invalid data with a filename, field and repair suggestion.

**Check** Run [the offline examples](../catalog/check_examples.py). Test the implementation with the same cases. Reject missing terms, unsupported media, mismatched grades, duplicate keys, dangling links and two destinations for one file. Test missing local files in a separate build fixture. Confirm a Drive reference needs no file in the site folder.

## Handoff

Record the result in the [implementation log](../implementation-log.md). Include changed files, verification results and remaining dependencies. Keep the phase open if any required check is pending.

[All phases](../07-codex-phases.md) · [Next phase · Bilingual website](02-interface.md)
