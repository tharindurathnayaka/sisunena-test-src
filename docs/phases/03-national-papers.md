# Phase 3 · Release national past papers in preview

Students can browse Grade 5, O/L and A/L past papers by year, subject and medium.

**Requires** phase 2 and [file actions](../03-integration.md).

## Codex prompt

> Implement only phase 3 of Sisunena using docs/phases/03-national-papers.md. Read README.md, the shared rules in docs/07-codex-phases.md and the latest entry in docs/implementation-log.md. Complete the checklist and run the applicable regression checks. Record the evidence and any unfinished work in the implementation log. Keep the work local. Stop at the end of this task.

## Work checklist

- [x] Build national archives and reusable year grouping from distinct paper IDs.
- [x] Render paper details with one link per file, clearly labelled paper parts and available answers.
- [x] Using the supplied fixtures, verify that 2024 lists one national paper and 2023 lists two. Confirm switching language preserves the selected year.

## Scope and acceptance tests

**Task** Create the national Grade 5 Scholarship, O/L and A/L archives by subject, year and medium. Generate resource pages for each language with separate actions for parts, schemes and solutions. Show exam year and sitting year accurately. Use the same file reference on both language pages.

**Year listing** Build the shared [year archive rules](../02-architecture.md#year-archives). Add newest-first year headings, counts and an “All years” control. Generate /papers/year/{year}/ for each available national year. Display the year on every paper row and card.

**Check** sample-g5 has two parts but counts once in 2024. In 2023, sample-national-ol appears in Tamil medium and sample-al has a separate scheme. Confirm no provincial paper appears in national results. Neither province nor term is required or shown here. Refresh deep links directly and browse with JavaScript disabled.

## Handoff

Record the result in the [implementation log](../implementation-log.md). Include changed files, verification results and remaining dependencies. Keep the phase open if any required check is pending.

[All phases](../07-codex-phases.md) · [Next phase · Provincial papers](04-provincial-papers.md)
