# Sisunena implementation with Codex

Start with [Phase 0 · Project setup](phases/00-workspace.md). Work through phases 0–9 to launch, then use phase 10 for improvements based on actual usage. Each linked task includes a copyable prompt, prerequisites, a work checklist and acceptance tests.

## Phase index

| Phase | Codex task | Expected result |
| --- | --- | --- |
| 0 | [Project setup](phases/00-workspace.md) | A clean local build produces separate library and directory previews. |
| 1 | [Catalog and validation](phases/01-catalog.md) | One shared validator checks learning resources and paid listings before either build. |
| 2 | [Bilingual website](phases/02-interface.md) | A student can open the home page and switch languages on a phone or desktop. |
| 3 | [National past papers](phases/03-national-papers.md) | Students can browse Grade 5, O/L and A/L past papers by year, subject and medium. |
| 4 | [Provincial papers](phases/04-provincial-papers.md) | Students can filter all nine provinces by year, grade, subject, medium and term. |
| 5 | [Lessons and search](phases/05-lessons-search.md) | One search finds lessons and papers across supported scripts and media. |
| 6 | [Paid listings](phases/06-paid-listings.md) | Classes and Courses share main navigation. The future commercial build displays approved posters and detail pages. |
| 7 | [Windows editor](phases/07-windows-editor.md) | The admin can prepare and preview a complete change locally. |
| 8 | [Publishing and rehearsal](phases/08-publishing.md) | A single checked submission reaches its intended test destination without duplicate uploads. |
| 9 | [Launch and verification](phases/09-launch.md) | Both production destinations are verified, with a documented way to restore the previous release. |
| 10 | [Post-launch improvements](phases/10-future.md) | Each improvement has its own evidence, scope and test before development begins. |

## How to run a phase

1. Open the phase file and copy its Codex prompt into a task in this workspace. For the first task, use the prompt below.
2. Review the changed files, local preview and test evidence against that phase’s checklist.
3. Update the [implementation log](implementation-log.md). Follow the next link after the required checks pass. Keep simulated checks separate from live verification.

> Implement phase 0 using docs/phases/00-workspace.md. Follow its checklist, run the checks and update docs/implementation-log.md. Keep this task local and stop before phase 1.

## Delivery rules

- Follow the current Markdown chapters, learning schema v2 and listing schema v1. The original PDF is historical.
- Build the library for www.sisunena.lk. The Sinhala and English interfaces must access the same resources without duplicating files. Public users do not sign in.
- Give every asset one source. A paper and its solution may use different hosts. Keep Drive documents and YouTube media out of Git and the static output.
- Use test fixtures for missing inventory. Exclude examples, placeholder contact details and sample IDs from production. Keep the GitHub Pages build ad-free. Use the integrated commercial build only after changing hosts.
- End each phase with a working local result. Where external access is missing, finish local work and record the unverified integration separately.

See the [delivery and operations checklist](05-delivery.md) for release criteria.
