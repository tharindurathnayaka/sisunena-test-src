# Sisunena implementation log

Phases 0–7 are verified locally. The [Phase 8 site](https://tharindurathnayaka.github.io/sisunena-test-host/) is online. Signed-in website PDF publishing passed the live rehearsal. The owner deferred the live Drive check. Keep credentials, private submissions and payment records out of this file.

| Phase | Task | Status |
| --- | --- | --- |
| 0 | [Project setup](phases/00-workspace.md) | Verified locally |
| 1 | [Catalog and validation](phases/01-catalog.md) | Verified locally |
| 2 | [Bilingual website](phases/02-interface.md) | Verified locally |
| 3 | [National past papers](phases/03-national-papers.md) | Verified locally |
| 4 | [Provincial papers](phases/04-provincial-papers.md) | Verified locally |
| 5 | [Lessons and search](phases/05-lessons-search.md) | Verified locally |
| 6 | [Paid listings](phases/06-paid-listings.md) | Verified locally |
| 7 | [Windows editor](phases/07-windows-editor.md) | Verified locally |
| 8 | [Publishing and rehearsal](phases/08-publishing.md) | Verified online for website PDFs · Live Drive check deferred by owner |
| 9 | [Launch and verification](phases/09-launch.md) | Handover and release checks in progress. Production launch on hold |
| 10 | [Post-launch improvements](phases/10-future.md) | Backlog |

## Phase 0 · 29 December 2026

- **Status** — Verified locally on Windows using Node 24.19.0, npm 11.17.0 and Astro 7.5.4. No Git repository was present, so there is no revision ID. No remote was created.
- **Changes** — Root npm workspaces and lockfile, TypeScript and Biome configuration, ignore rules, site and directory targets, a shared preview component, catalog version constants, fixture and build checks in scripts, a reserved publisher folder and [Windows commands](../README.md#run-locally-on-windows).
- **Evidence** — A clean `npm.cmd ci --offline --cache .npm-cache --ignore-scripts --no-audit --no-fund` installed 278 packages from the populated cache. `npm.cmd run verify` passed lint, both Astro checks, TypeScript, seven resource examples and one listing example, required-field rejection tests, three workspace tests and both static builds. `npm.cmd run build:project` verified links under /sisunena/ in site/dist-project. `python docs/catalog/check_examples.py` passed all 432 combinations and rejected 34 resource and nine listing variations using the existing temporary jsonschema dependency.
- **Preview** — Served site/dist and directory/dist separately using Python's static HTTP server on loopback ports 4321 and 4322. Inspected both pages in Edge and corrected logo clipping. Each root output contains index.html with inline CSS and a local JPEG. No Node runtime, account or provider credentials were used to serve them.
- **Release inputs** — Verify repository owner, repository name, hosting plan, domain access, Drive permissions, approved contact, pilot content and distribution rights before publishing. Confirm the directory's commercial host and hostname. No DNS or account changes made.
- **Next step** — [Phase 1 · Catalog and validation](phases/01-catalog.md). Confirm grade-specific subject lists before importing real records. The current example checks do not implement the full catalog.

## Phase 1 · 29 December 2026

- **Status** — Verified locally on Windows. No Git repository or remote deployment.
- **Changes** — Added a [catalog guide](../content/README.md), separate resource and listing folders, draft bilingual subject and province labels, and typed catalog APIs in packages/catalog. Both Astro configurations run the shared build hook. Updated the dependency lockfile, validation command and automated tests.
- **Evidence** — `npm.cmd run verify` passed lint, type checks, catalog validation, all 12 tests, static builds and output checks. `npm.cmd run build:project` passed under /sisunena/. The independent `python docs/catalog/check_examples.py` run accepted all 432 combinations and rejected 34 invalid resource and nine invalid listing variations. The application tests covered the same cases and additional cross-record and file checks.
- **Integration** — A temporary Astro build failed as intended for a missing local PDF, then succeeded using a Drive reference alone. Test output stays on the workspace drive because moving Astro assets across Windows drives failed during the initial rehearsal. Both publishable catalogs remain empty. No live media, accounts or provider access tested.
- **Open items** — The owner requested common subjects as a starting point. Review the 25 draft labels and per-grade mappings before importing real content. Confirm public sharing, rights and file safety separately.
- **Next step** — [Phase 2 · Bilingual website](phases/02-interface.md). Use the shared subject and province lookups for the interface. Keep fixtures out of production.

## Phase 2 · 29 December 2026

- **Status** — Verified locally on Windows. No Git revision or remote deployment.
- **Changes** — Added bilingual layouts, localized routes, subject and level links, collection entry pages, simple search, recent resources, reusable cards, empty states and a bilingual 404 in `site/src`. The root uses English with a Sinhala switch. The header uses the supplied logo. Added original illustrations in `site/public/art` and self-hosted fonts with their licenses. Updated the npm lockfile, catalog build integration and static output checks.
- **Evidence** — `npm.cmd run verify` passed lint, type checks, validation, all 12 tests, both root builds and local link checks. The isolated Astro test rendered a Drive-only paper in both languages and at the root. The public library generated 26 HTML pages with no examples. `npm.cmd run build:project -- sisunena` also passed.
- **Browser checks** — `npm.cmd run test:ui` used installed Chrome with temporary local servers at / and /sisunena/. Verified 320, 390, 720 and 1440 pixel layouts, keyboard focus, menu dismissal, search submission, Sinhala and Tamil fonts, a nested language switch with query and fragment, and missing-page recovery. Fixed header overflow and shortened the Sinhala search hint. Simulated 200% zoom using CSS scaling and a half-size viewport in separate runs.
- **Previews** — [English desktop](../output/previews/home-en-desktop.png) · [Sinhala desktop](../output/previews/home-si-desktop.png) · [English phone](../output/previews/home-en-mobile.png) · [Sinhala phone](../output/previews/home-si-mobile.png) · [Tamil query](../output/previews/search-ta-mobile.png)
- **Open items** — Both production catalogs remain empty. Confirm the public contact for corrections and rights requests, review translations and subject labels, and obtain authorized resources before launch. Physical phone testing, live hosting and external file access remain unverified.
- **Next step** — [Phase 3 · National past papers](phases/03-national-papers.md). The current collection pages and basic search provide entry points. Year archives and full search follow in their respective phases.

## Phase 3 · 30 December 2026

- **Status** — Verified locally on Windows. No remote deployment or Git revision.
- **Changes** — Added the shared `paperYears` grouping and measured PDF sizes in `packages/catalog`. Added national archive and resource routes under `site/src/pages/[lang]/`, the paper row, bilingual file actions, filter logic and styles. Updated level links, resource cards, breadcrumbs and mobile navigation without JavaScript. Documented the isolated preview and test commands in the README.
- **Regression checks** — `npm.cmd run verify` passed lint, type checks, validation, 12 tests, both builds and static link checks. The library produced 104 pages with no sample resources. `npm.cmd run build:project -- sisunena` and `npm.cmd run test:ui` passed at the site root and repository path. A temporary build verified a 2023 national paper held in 2024 with a site PDF and a Drive solution, including the resource key, file size, project path and absence of a 2024 archive for that record.
- **Example checks** — `npm.cmd run test:papers` passed in Chrome with and without JavaScript. The 2024 Grade 5 record counted once and exposed the same two part links in English and Sinhala. The two 2023 results were Tamil O/L Mathematics and English A/L Physics with a separate marking scheme. Provincial records stayed out. Direct page refreshes and year switching worked without scripts. Combined filters, recalculated counts, empty results, browser Back and language switching passed with scripts enabled.
- **Previews** — [Desktop archive](../output/previews/papers-en-desktop.png) · [Sinhala archive on mobile](../output/previews/papers-si-mobile.png) · [Grade 5 parts on mobile](../output/previews/paper-grade5-si-mobile.png). Run `npm.cmd run preview:papers` for the separate local example build at [port 4323](http://127.0.0.1:4323/sisunena/en/papers/). Its examples are isolated from the publishable catalog.
- **Open items** — No approved papers or live provider links were supplied. The preview uses fictional file links. Check the subject list, PDF contents, attribution, rights, signed-out access, approved contact and physical phones before publication.
- **Next step** — [Phase 4 · Provincial term papers](phases/04-provincial-papers.md). Reuse the official-year grouping and extend the paper template with provincial metadata.

## Phase 4 · 30 December 2026

- **Status** — Verified locally on Windows. No deployment or remote changes.
- **Changes** — Added static provincial routes, grouped grades, grade-specific subjects, term and medium controls, filter counts, shared URLs and a collapsible mobile filter panel. Both series use the same archive results, paper rows and detail template. Updated `site/src`, the catalog validator and schema, preview and regression scripts, README, file integration instructions and the Windows editor checklist.
- **Library downloads** — The shared FileActions component handles papers, answers and lesson documents. Website PDFs use the same file for Open and Download. Drive documents keep the supplied viewer URL and may include a verified public download link for the same file and key. Otherwise the viewer instructions explain how to download with permission. Videos link to YouTube. Storage is currently selected per asset in JSON.
- **Checks** — `npm.cmd run verify` passed lint, type checks, validation, all 13 tests and both static builds. The library generated 200 pages. `npm.cmd run build:project -- sisunena` and `npm.cmd run test:ui` passed at the root and repository paths. A generated Grade 13 record verified grade routing and Drive link rendering. Mismatched IDs, keys, hosts and extra URL parameters were rejected.
- **Browser evidence** — `npm.cmd run test:papers` passed with JavaScript enabled and disabled. The provincial archive showed two 2025 papers and one 2022 paper, with 2023 identified only as the sitting year. Checked the three supplied provincial examples, all nine province choices, Grade 11 to 12 subject reset, unsupported Tamil medium, empty results, All years, language switching, shared links and Back. Chrome downloaded the original Grade 6 practice PDF and the bytes matched the local file.
- **Previews** — [Desktop archive](../output/previews/provinces-desktop.png) · [Mobile results](../output/previews/provinces-mobile.png) · [Mobile filters](../output/previews/province-filters-mobile.png) · [PDF controls](../output/previews/site-download.png). The [Grade 6 test page](http://127.0.0.1:4323/sisunena/en/r/sample-g6/) is available during `npm.cmd run preview:papers`.
- **Open items** — No real Drive file was provided for signed-out download testing. External links in the demo are fictional. The generated sample PDF and examples stay outside the production catalog and both deployable builds. Physical phone checks, file permissions, subject approval and real contacts remain pending.
- **Next step** — [Phase 5 · Lessons and search](phases/05-lessons-search.md). Reuse the existing document controls.

## Phase 5 · 30 December 2026

- **Status** — Verified locally on Windows. No deployment or remote changes.
- **Lessons** — Added bilingual level, subject, topic and resource pages in `site/src`. Extended the resource schema and catalog types with optional lesson summaries and learning goals. Rendered related resources, PDF controls and deliberate YouTube watch links with available duration information.
- **Search** — Added `content/taxonomy/search-aliases.json`, shared catalog search functions, versioned JSON output and a bilingual search interface. URL filters support browser history, shared links, independent medium choices, exam year, syllabus and answer availability. Results paginate in groups of 20. The isolated sample index contains six papers and three lessons in 2,418 bytes. The publishable catalog remains empty.
- **Reporting** — The owner selected copyable reports. Each file has its own retry and report panel. Reports include the exact asset key and resource page. Students can copy text manually when clipboard access is unavailable. No external contact or automatic submission was added.
- **Evidence** — `npm.cmd run verify` passed lint, type checks, catalog validation, all 16 tests and both static builds. The library produced 272 HTML pages. `npm.cmd run build:project -- sisunena` and `npm.cmd run test:ui` passed both URL bases. `npm.cmd run test:papers` passed lesson browsing, the existing archives with and without JavaScript, mixed scripts, Tamil lesson access, year and syllabus filters, mobile controls, keyboard navigation, copied URLs and Back. Browser tests intercepted the clipboard and simulated Drive denial and an index failure. They verified the exact report, no upload, no unsolicited video request, archive fallback and retry.
- **Previews** — [Search](../output/previews/search-library.png) · [Mobile search](../output/previews/search-lesson-mobile.png) · [Combined lesson](../output/previews/lesson-desktop.png) · [Mobile lesson](../output/previews/lesson-mobile.png) · [Copyable report](../output/previews/lesson-report.png).
- **Open items** — Subject names and multilingual aliases need editorial sign-off. Live Drive access, YouTube availability, rights, caption quality and physical phone checks require approved materials. Demo provider links are fictional.
- **Next step** — [Phase 6 · Paid listings](phases/06-paid-listings.md).

## Phase 6 · 30 December 2026

- **Status** — Verified locally on Windows. No Git revision or deployment. The production directory has no placements or configured contact.
- **Changes** — `directory/src/` renders bilingual indexes and details, paid labels, a shared contact, copyable IDs, a 404, a sitemap and an active-ID manifest. `packages/ui/base.css` supplies shared styling. `packages/catalog/src/validation.ts` rejects additional contact patterns. `directory/publication.json`, `scripts/directory.mjs` and `scripts/placement.mjs` control exact-version approval, inclusive dates and withdrawals. The [admin guide](04-listings.md#local-approval-and-withdrawal) covers private intake and offline settlement. The [daily workflow](../.github/workflows/directory.yml) builds the commercial artifact only.
- **Evidence** — `npm.cmd run verify` passed 20 tests, type checks and output checks for 272 library pages and 8 empty-directory pages. The date tests cover the last instant before start, first instant, last instant and the day after in Asia/Colombo. `npm.cmd run test:listings` exposed three of seven synthetic records. Checks covered 320, 390 and 1366 pixel widths, both languages, ID copying, contact isolation, simulated manifest removal and midnight expiry in a browser set to New York time. After withdrawal both previous URLs returned 404. See [desktop](../output/previews/directory-desktop.png) and [phone](../output/previews/directory-mobile.png).
- **Isolation** — `npm.cmd run build:project -- sisunena` and `npm.cmd run test:ui` passed with the proposed directory origin blocked for both library base paths. `npm.cmd run preview:listings` served the demo on port 4324. English, Sinhala, course details and manifest returned 200. No fixture contact or IDs entered production.
- **External checks** — No real adverts, teacher details or payments were used. Confirm the public Sisunena email or phone number, bilingual copy, commercial host and domain. The workflow has not run on GitHub. Verify deployment, cache invalidation, daily start and expiry, live withdrawals and the manifest at the approved destination. Browser checks are a fallback for static hosting.
- **Next step** — [Phase 7 · Windows editor](phases/07-windows-editor.md).

## Phase 6.1 · 30 December 2026

- **Status** — Verified locally. Classes and Courses now use the main site header, navigation, homepage tiles, language switch and footer. The initial GitHub Pages build contains empty sections. The [later hosting stage](04-listings.md) adds reviewed customer posters, student fees, listing pages and a full-size image to this same site.
- **Changes** — Updated the listing contract, poster processing, approval checks, shared gallery and detail components, site routes, workflow and build commands. Changed banner bytes invalidate approval. Future editors should preview the public poster and both language versions before approving a placement.
- **Evidence** — All 20 tests passed in `npm.cmd run verify`. Root and project builds each produced 276 pages. `npm.cmd run test:ui` checked navigation, language paths and empty ad-free sections on both builds. `npm.cmd run build:integrated` passed with the empty production inventory. `npm.cmd run test:listings` displayed six of ten synthetic records, opened banners and checked mobile and desktop layouts, contact privacy, expiry, removal and 404s. The running [integrated preview](http://127.0.0.1:4325/en/) returned 200 for home, galleries and details. See the [class gallery](../output/previews/directory-desktop.png) and [course detail](../output/previews/course-detail.png).
- **Launch inputs** — No site deployed. Keep real customer artwork and contact details out of public source control until reviewed. Select the future host and approve the central Sisunena contact before publishing placements. Check banners manually for embedded contact details and rights.
- **Next step** — [Phase 7 · Windows editor](phases/07-windows-editor.md).

## Phase 7 · 30 December 2026

- **Status** — Verified locally on Windows. The approved choice of a browser dashboard lets the editor reuse the existing Node.js catalog validator, Astro templates and grade taxonomy. The [launcher](../Sisunena%20Admin.cmd) starts the loopback-only editor. See the [admin guide](../apps/publisher/README.md).
- **Changes** — `apps/publisher/` now provides searchable and restorable drafts, file selection and drops, location controls, metadata and poster checks, proposed source paths, PDF budget and local bilingual previews. Files remain under ignored `private/publisher/`. The dashboard creates private snapshots without editing the production catalog. The [repository settings](../apps/publisher/repositories.json) identify the supplied source and hosting targets. The project build now defaults to the hosting repository path.
- **Evidence** — `npm.cmd run verify` passed type checks, 20 existing tests, 7 editor tests and separate static output checks. The final lint check covered 96 files. `npm.cmd run test:admin:ui` exercised file drops, changing storage, draft save and reopening, the mixed-source proposal, Sinhala and English pages, phone archive, video controls and image selection in Chrome. A 2024 examination held in 2025 used the 2024 archive. The local server responded on port 4377. `npm.cmd run build:project` checked 276 static pages at `/sisunana-website-host/`.
- **Phase 7 follow-up** — Added the per-file [Website and Drive comparison](../output/previews/admin-comparison.png) and the bilingual poster gallery preview. The editor preserves the remaining fields when a saved poster cannot load. It locks the outgoing form while a draft change waits for autosave. A new test restores a national paper and checks that both language archives use the official year. The dashboard at port 4377 served the updated controls.
- **Examples** — [Dashboard](../output/previews/admin-home.png), [mixed-source draft](../output/previews/admin-draft.png) and [phone archive](../output/previews/admin-preview.png). All test data stayed outside the real drafts and public builds.
- **External checks** — No Git working tree or live release was created. Real repository access, branch names and hosting settings remain unverified. The local UI validates provider syntax and requires signed-out access confirmation. It makes no provider upload or automatic access query. The PDF inspection does not replace malware scanning or editorial review.
- **Next step** — [Phase 8 · Publishing and rehearsal](phases/08-publishing.md). Confirm permissions and test destinations before any remote write. Keep the Pages artifact ad-free and exclude the admin app from hosting.

## Phase 8 · 30 December 2026

- **Status** — Open. The [dashboard](http://127.0.0.1:4378/) defaults to a practice library on this PC. Production repositories are excluded. The new port avoids the previous editor process on 4377. Saved drafts use the same private folder.
- **Changes** — Added GitHub device sign-in, publishing history, local rehearsal and the [release panel](../output/previews/admin-release.png) under `apps/publisher/`. The publisher tracks one operation through validation, merge, build, hosting and page verification. `scripts/release.mjs` checks the artifact and release manifest. The source workflows are in `.github/workflows/`. The host template is in `ops/test-host/.github/workflows/`. Paid listings stay out of Pages.
- **Local evidence** — `npm.cmd run verify` passed 20 site and catalog tests and 12 dashboard tests. The isolated rehearsal used actual Astro builds and local HTTP responses. Drive created metadata only. A separate website publication delivered an identical PDF. Switching to Drive removed the old PDF, rollback restored the bytes and withdrawal removed the bilingual pages and PDF. The tests also covered duplicate clicks, reopening history and lost submission and merge responses.
- **Browser and build checks** — `npm.cmd run build:project` verified 276 pages at `/sisunana-website-host/`. `npm.cmd run test:ui` passed on both root and project paths. `npm.cmd run test:admin:ui` checked a local publication and confirmed that a poster preview offers no Pages release. The dashboard returned HTTP 200 and reported simulation mode. All four workflow files parsed as YAML. The manifest check passed on a temporary copy of the project build.
- **Simulated GitHub checks** — Mock responses covered a wrong user, device polling delays, cancellation, expired sessions, an interrupted branch creation, stale main, failed and skipped validation, an expected-head merge and separate source and host runs. These tests contacted no GitHub or Drive account.
- **Online checks pending** — No remote changes, live sign-in, release IDs or online test URLs. Obtain authorisation for two separate test repositories and their Pages URL. Confirm the public app client ID and one username. Configure the branch rule, GitHub App, Actions variables and scoped secrets as described in the [setup guide](08-practice-publishing.md). The commercial hosting provider is still undecided.
- **Next step** — Finish the [Phase 8 online acceptance test](08-practice-publishing.md#online-acceptance-test) and record its evidence before starting Phase 9.

## Phase 8 · 31 December 2026

- **Online deployment** — Owner approved the two public test repositories only. The [source commit](https://github.com/tharindurathnayaka/sisunena-test-src/commit/bced5979c447b5fc4a0174263acc075677bbd222) passed [validation](https://github.com/tharindurathnayaka/sisunena-test-src/actions/runs/52931512590) and [build](https://github.com/tharindurathnayaka/sisunena-test-src/actions/runs/52931512425). [Host commit f85335a](https://github.com/tharindurathnayaka/sisunena-test-host/commit/f85335a7e01753cc6ccabd99082919697c2eda3a) deployed the checked build [at 08:31 UTC](https://github.com/tharindurathnayaka/sisunena-test-host/actions/runs/52931754411). The first validation failed in the browser check and blocked publication. Pinning Chromium with Playwright resolved the failed check. No additional personal tokens were needed.
- **Live checks** — [Release manifest](https://tharindurathnayaka.github.io/sisunena-test-host/release.json) matched the source commit and had an empty catalog. Home, English and Sinhala entry points, papers, provincial papers, lessons, classes and courses returned 200. Private, admin and banner directories returned 404. No changes to production or DNS.
- **Dashboard** — The source and host workflows are restricted to the two authorised repositories. The host can install the initial release, receive signed-in dashboard requests or redeploy the current checked artifact manually. The dispatch and retry logic passed mocked tests. The local Windows helper `Connect GitHub Test.cmd` and `ops/connect-test.mjs` passed a temporary configuration test including invalid input and overwrite prevention.
- **Pending** — Source main was unprotected at last check. Protect main and require validate. Install the private GitHub App and complete device sign-in. Exercise the approved fictional test submissions, replacements, withdrawals and rollback through the dashboard. Follow the [updated instructions](08-practice-publishing.md). The initial successful deployment used the host workflow setup trigger. Dashboard publication has yet to be verified.

### Phase 8 · Test dashboard setup, 31 December 2026

- The owner confirmed app installation. GitHub’s public app record matched the account, app ID and required permissions. The local dashboard now uses the public client ID with the two authorised test repositories. The running server returned test mode. The public app record cannot verify which repositories were selected at installation.
- Two versions of a fictional mathematics practice paper passed local staging and PDF checks in an isolated fixture directory. Neither was submitted to GitHub.
- The source branch API still reported protection disabled and the dashboard had no signed-in session. Enable the required `validate` check and complete GitHub device sign-in before the online publishing rehearsal. The owner does not need to run the connection helper again.

### Phase 8 · Signed-in rehearsal, 31 December 2026

The dashboard authenticated the owner and GitHub reported that the test source required `validate` for everyone on `main`. [Pull request #1](https://github.com/tharindurathnayaka/sisunena-test-src/pull/1) failed the Sinhala layout check at 1161 px and was closed without merging. [Pull request #2](https://github.com/tharindurathnayaka/sisunena-test-src/pull/2) corrected header wrapping in `site/src/styles/site.css` and added wider-text coverage in `scripts/interface.mjs`. The protected check passed before the fix merged. Local `npm.cmd run verify` passed 20 project and 12 dashboard tests. The browser tests passed for both the root and test project paths.

The signed-in dashboard then ran four checked operations with the same fictional resource ID, `practice-linear-equations-ol-2026-en`. Each repeated submission returned the same operation ID. Each merged pull request contained one commit with only the paper metadata and website PDF. All times below are the completion times reported by the test hosting workflow on 31 December 2026, in UTC.

| Operation | Time | Review | Source release | Evidence |
| --- | --- | --- | --- | --- |
| Publish | 09:09:38 | [#3](https://github.com/tharindurathnayaka/sisunena-test-src/pull/3) | [`d3f5cf60696abefc3d0a145de96df9782047dd11`](https://github.com/tharindurathnayaka/sisunena-test-src/commit/d3f5cf60696abefc3d0a145de96df9782047dd11) | [Validation](https://github.com/tharindurathnayaka/sisunena-test-src/actions/runs/52936630563) · [Build](https://github.com/tharindurathnayaka/sisunena-test-src/actions/runs/52936853281) · [Pages](https://github.com/tharindurathnayaka/sisunena-test-host/actions/runs/52936962340) |
| Replace | 09:13:28 | [#4](https://github.com/tharindurathnayaka/sisunena-test-src/pull/4) | [`e8530d4503722b14e64bec592bbf724a8d0b04af`](https://github.com/tharindurathnayaka/sisunena-test-src/commit/e8530d4503722b14e64bec592bbf724a8d0b04af) | [Validation](https://github.com/tharindurathnayaka/sisunena-test-src/actions/runs/52937189487) · [Build](https://github.com/tharindurathnayaka/sisunena-test-src/actions/runs/52937389933) · [Pages](https://github.com/tharindurathnayaka/sisunena-test-host/actions/runs/52937517412) |
| Roll back | 09:16:51 | [#5](https://github.com/tharindurathnayaka/sisunena-test-src/pull/5) | [`3862f956fb4632a661f626e58bdca3e0de8ab865`](https://github.com/tharindurathnayaka/sisunena-test-src/commit/3862f956fb4632a661f626e58bdca3e0de8ab865) | [Validation](https://github.com/tharindurathnayaka/sisunena-test-src/actions/runs/52937719929) · [Build](https://github.com/tharindurathnayaka/sisunena-test-src/actions/runs/52937868707) · [Pages](https://github.com/tharindurathnayaka/sisunena-test-host/actions/runs/52938029619) |
| Withdraw | 09:20:21 | [#6](https://github.com/tharindurathnayaka/sisunena-test-src/pull/6) | [`a00e6d8e88725d023f5fc5952ba932110ba613f1`](https://github.com/tharindurathnayaka/sisunena-test-src/commit/a00e6d8e88725d023f5fc5952ba932110ba613f1) | [Validation](https://github.com/tharindurathnayaka/sisunena-test-src/actions/runs/52938197939) · [Build](https://github.com/tharindurathnayaka/sisunena-test-src/actions/runs/52938379136) · [Pages](https://github.com/tharindurathnayaka/sisunena-test-host/actions/runs/52938521802) |

The [test website](https://tharindurathnayaka.github.io/sisunena-test-host/) served the English and Sinhala detail pages and 2026 year archives. The download matched the first PDF (2,381 bytes), then the replacement (2,380 bytes), then the original byte for byte. Withdrawal removed both pages and the PDF (HTTP 404). Both paper indexes still loaded. The two language search indexes went from one matching entry each to zero. The [final manifest](https://tharindurathnayaka.github.io/sisunena-test-host/release.json) matched the withdrawal commit with zero entries at verification. Public Git history retains the fictional test material.

The owner explicitly deferred the online Drive test. Local tests covered metadata-only Drive delivery and removal of a prior website PDF. Future online checks need an approved public Drive fixture. No production repository, domain or commercial deployment changed. Phase 9 has not started.

## Handoff template

Copy the following section for each implementation session.

### Phase number and date

- **Status** — In progress, blocked, ready for review or verified
- **Changes** — Files and behaviour changed
- **Evidence** — Commands, results, local previews and tested revision when available
- **External checks** — Distinguish simulated checks from live verification
- **Open items** — Failed checks, missing inputs or outstanding approvals
- **Next step** — The next action and its phase file

## Phase 9 - 2 January 2027

- Added setup launchers, separate publisher targets, owner-managed host publisher.json, GitHub resource import and change checks. Source release receipts keep production documents separate from feature promotion and rollback.
- Local verification passed 24 project tests, 12 dashboard tests, type checks, static builds and Chrome checks for the website and dashboard. Tests cover local defaults, publisher reassignment, importing a website PDF and external link, promoting code and rolling back after a new content edit. See [handover](09-handover.md).
- Keep production Pages and DNS on hold. Check approved content, language copy, production app access, fresh signed-out previews and release checks before launch. The owner deferred live Drive testing.
