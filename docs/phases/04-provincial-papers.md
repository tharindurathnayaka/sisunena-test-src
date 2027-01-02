# Phase 4 · Add provincial term papers

Students can filter all nine provinces by year, grade, subject, medium and term.

**Requires** phase 3. Reuse the resource template and grade taxonomy.

## Codex prompt

> Implement only phase 4 of Sisunena using docs/phases/04-provincial-papers.md. Read README.md, the shared rules in docs/07-codex-phases.md and the latest entry in docs/implementation-log.md. Complete the checklist and run the applicable regression checks. Record the evidence and any unfinished work in the implementation log. Keep the work local. Stop at the end of this task.

## Work checklist

- [x] Reuse the year list and paper pages. Cover O/L Grades 6–11 and A/L Grades 12–13.
- [x] Limit provincial materials to English and Sinhala, and require exactly one of the three terms per record.
- [x] Verify two provincial papers in 2025 and one in 2022 using the examples. Check grade changes and restoring a shared filtered view.
- [x] Apply the owner's download request across national papers, provincial papers and lesson documents. Use one provider per file and expose its available viewing and download options.

## Scope and acceptance tests

**Task** Implement province and grade browsing across all nine provinces. Under O/L show Grades 6, 7, 8, 9, 10 and 11. Under A/L show Grades 12 and 13. Update subjects when grade changes. Support English and Sinhala, Terms 1, 2 and 3, and year. Recalculate counts and remove incompatible filters from the URL. Never relabel a Tamil selection silently.

**Year listing** Reuse the archive component for /provinces/year/{year}/. Keep provincial counts independent of national results. Combine year with every provincial filter. Verify that “All years” leaves those filters intact.

**Check** In 2025 locate sample-g6 in Western, Grade 6, Science, Sinhala, Term 1 and sample-g12 in Southern, Grade 12, Physics, English, Term 2. In 2022 locate sample-ol in Central, Grade 11, Mathematics, English, Term 3. Its 2023 sitting date must not create a second entry. Test Grade 13 with a generated fixture. Check empty combinations, sharing, Back and the transition from Grade 11 to 12. No Grade 5 or Tamil provincial result is valid.

## Handoff

Record the result in the [implementation log](../implementation-log.md). Include changed files, verification results and remaining dependencies. Keep the phase open if any required check is pending.

[All phases](../07-codex-phases.md) · [Next phase · Lessons and search](05-lessons-search.md)
