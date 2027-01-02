# Phase 0 · Create the development workspace

A clean local build produces separate library and directory previews.

**Requires** the [architecture](../02-architecture.md) and [hosting decision](../04-listings.md).

## Codex prompt

> Implement only phase 0 of Sisunena using docs/phases/00-workspace.md. Read README.md, the shared rules in docs/07-codex-phases.md and the latest entry in docs/implementation-log.md. Complete the checklist and run the applicable regression checks. Record the evidence and any unfinished work in the implementation log. Keep the work local. Stop at the end of this task.

## Work checklist

- [x] Inspect the existing files and preserve the planning materials, example records and logo.
- [x] Scaffold the static web targets and shared TypeScript package. Configure separate preview and production paths.
- [x] Document the commands that work on Windows and record any outstanding account or hosting decisions.

## Scope and acceptance tests

**Task** Set up the library's Astro and TypeScript workspace, a shared catalog package and a separate directory build target. Add a dependency lockfile, project-path preview configuration, documented local commands and ignored paths for credentials, build output and private drafts. Keep the publisher directory ready for phase 7. Inventory existing repositories before deciding where any remote changes belong.

**Check** Run a clean install, local build and preview without credentials. Verify both output directories are distinct. Document commands for lint, type checks, tests, content validation, build and preview. Record outstanding account, hosting, contact and rights inputs without blocking the local build.

## Handoff

Record the result in the [implementation log](../implementation-log.md). Include changed files, verification results and remaining dependencies. Keep the phase open if any required check is pending.

[All phases](../07-codex-phases.md) · [Next phase · Catalog and validation](01-catalog.md)
