# Phase 5 · Add lessons and integrated search

One search finds lessons and papers across supported scripts and media.

**Requires** phases 3–4 and the search specification in [student experience](../01-product.md).

## Codex prompt

> Implement only phase 5 of Sisunena using docs/phases/05-lessons-search.md. Read README.md, the shared rules in docs/07-codex-phases.md and the latest entry in docs/implementation-log.md. Complete the checklist and run the applicable regression checks. Record the evidence and any unfinished work in the implementation log. Keep the work local. Stop at the end of this task.

## Work checklist

- [x] Build the lesson pages with document, video and combined layouts.
- [x] Connect the home search to a compact index. Combine aliases and filters while preserving the official exam year.
- [x] Test the two language interfaces, Tamil material, empty results and unavailable resources. Verify that ordinary archive links still work without search.

## Scope and acceptance tests

**Task** Build subject and topic pages for video, document and combined lessons. Generate a compact search index, reviewed multilingual aliases, filters, related resources and contextual issue reporting. Include series, province, grade, subject, term, years and medium in search records. Load a video only on deliberate action.

**Check** Open the Tamil lesson from either interface. Test syllabus and year disambiguation, mixed-script text, copied URLs, keyboard controls, an unavailable Drive link and a failed search index. Verify a problem report identifies the exact asset and that no fallback upload occurs.

## Handoff

Record the result in the [implementation log](../implementation-log.md). Include changed files, verification results and remaining dependencies. Keep the phase open if any required check is pending.

[All phases](../07-codex-phases.md) · [Next phase · Paid listings](06-paid-listings.md)
