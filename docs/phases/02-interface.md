# Phase 2 · Build the bilingual site shell

A student can open the home page and switch languages on a phone or desktop.

**Requires** phases 0–1 and the [product design](../01-product.md).

## Codex prompt

> Implement only phase 2 of Sisunena using docs/phases/02-interface.md. Read README.md, the shared rules in docs/07-codex-phases.md and the latest entry in docs/implementation-log.md. Complete the checklist and run the applicable regression checks. Record the evidence and any unfinished work in the implementation log. Keep the work local. Stop at the end of this task.

## Work checklist

- [x] Create the shared navigation, typography, blue-and-white theme and reusable resource cards.
- [x] Build both language layouts and show meaningful empty states for collections that have no published records.
- [x] Capture [mobile and desktop previews](../../output/previews/). Verify keyboard navigation, text wrapping and the language switch on a nested page.

## Scope and acceptance tests

**Task** Build the root language entry, /si/ and /en/ layouts, shared header and footer, home search and separate Past papers and Provincial papers entry points. Add level tiles, recent resources, help, privacy, rights, error and empty states. Use the supplied logo, blue actions, white surfaces and grey dividers.

**Check** Verify narrow phone and desktop layouts, keyboard focus, 200% zoom and Sinhala and Tamil text rendering. Ensure the language switch retains route and query parameters. Check assets under a repository preview path and at the site root.

## Handoff

Record the result in the [implementation log](../implementation-log.md). Include changed files, verification results and remaining dependencies. Keep the phase open if any required check is pending.

[All phases](../07-codex-phases.md) · [Next phase · National past papers](03-national-papers.md)
