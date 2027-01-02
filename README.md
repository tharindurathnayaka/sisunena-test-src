# Sisunena website

**New developer or publisher?** Follow [Setup, publishing and recovery](docs/09-handover.md). Install Git and Node.js 24.19+ (24.x), then double-click **Setup.cmd**. The dashboard defaults to offline practice. Keep test and production in separate folders.

**Start here** · [Catalog guide](content/README.md) · [Admin guide](apps/publisher/README.md) · [Test publishing](docs/08-practice-publishing.md) · [Next phase](docs/phases/09-launch.md) · [All Codex tasks](docs/07-codex-phases.md) · [Progress log](docs/implementation-log.md) · [Delivery checklist](docs/05-delivery.md)

The Markdown plan and JSON contracts are current. The [original PDF](output/pdf/Sisunena-Implementation-Plan.pdf) is unchanged and predates the revised provincial grades, single-location publishing and Codex phases.

The confirmed brand is **Sisunena** and the planned production address is **www.sisunena.lk**. Phase 5 adds [lesson pages](output/previews/lesson-desktop.png), [library search](output/previews/search-library.png) and copyable reports for individual files. The root page opens in English and offers a Sinhala switch. Both languages read the same validated catalog. The [subject list](content/taxonomy/catalog.json) and [search aliases](content/taxonomy/search-aliases.json) need editorial review. Classes and Courses are built into the same website. The [gallery](output/previews/directory-desktop.png) and [detail page](output/previews/course-detail.png) examples show the later hosting stage. Both production catalogs are empty. The public test site is separate from production.

## Open the admin dashboard

Double-click **Sisunena Admin.cmd** in this folder. It opens [Sisunena Admin](http://127.0.0.1:4378/) in your browser. Drafts and preview builds stay on this PC. See the [Windows guide](apps/publisher/README.md) and [dashboard screenshot](output/previews/admin-draft.png). On a fresh checkout install the dependencies below first.

**Phase 8** has a [public test website](https://tharindurathnayaka.github.io/sisunena-test-host/). Connect the test installation using **Connect GitHub Test.cmd**. Check **Release history** before publishing. Open a paper or lesson and choose **Prepare preview → Review release → Publish to test site**. A fresh installation defaults to local practice. See the [beginner’s guide](docs/08-practice-publishing.md) for both modes. Production uses a separate installation and an explicit connection.

For Phase 8 use the [test source](https://github.com/tharindurathnayaka/sisunena-test-src) and [test host](https://github.com/tharindurathnayaka/sisunena-test-host). Run `npm.cmd run build:project -- sisunena-test-host` to reproduce the test project path. The [production source](https://github.com/tharindurathnayaka/sisunana-website-src) and [production host](https://github.com/tharindurathnayaka/sisunana-website-host) are reserved for launch.

## Run locally on Windows

Use PowerShell in the workspace root. Tested with Node.js 24.19.0 and npm 11.17.0. No account or hosting credentials are required. Install once from the lockfile, then check and build the two sites.

```powershell
npm.cmd ci --ignore-scripts
npm.cmd run verify
```

| Command | Purpose |
| --- | --- |
| `npm.cmd run admin` | Start the local Windows dashboard. |
| `npm.cmd run test:admin:ui` | Check draft restoration, file drops, source changes and bilingual previews in Chrome. |
| `npm.cmd run dev` | Edit the library at http://127.0.0.1:4321/ with automatic reload. |
| `npm.cmd run dev:directory` | Edit the directory at http://127.0.0.1:4322/. |
| `npm.cmd run lint` | Check scripts, components and configuration with Biome. |
| `npm.cmd run typecheck` | Run TypeScript and both Astro checks. |
| `npm.cmd run validate` | Check the actual resource and listing folders, references and local PDFs. |
| `npm.cmd test` | Test both schemas, temporary build fixtures, grade and year rules, and project URL handling. |
| `npm.cmd run build` | Generate separate root builds in `site/dist/` and `directory/dist/`. |
| `npm.cmd run preview` | Serve the built study library on port 4321. |
| `npm.cmd run preview:directory` | Serve the built directory on port 4322. |
| `npm.cmd run preview:listings` | Browse the [integrated demo](http://127.0.0.1:4325/en/) with fictional posters under `.astro/integrated-demo/`. |
| `npm.cmd run test:listings` | Check static pages, bilingual navigation, contact privacy, expiry and withdrawal with local fixtures in Chrome. |
| `npm.cmd run build:integrated` | Generate and audit the entire site for the later commercial host in `site/dist-integrated/`. Never send this folder to GitHub Pages. |
| `npm.cmd run build:directory` | Build and audit only the directory. See [approval and withdrawal](docs/04-listings.md#local-approval-and-withdrawal). |
| `npm.cmd run build:project` | Generate `site/dist-project/` for the configured sisunana-website-host repository and check asset paths. |
| `npm.cmd run preview:project` | Preview the project build at http://127.0.0.1:4321/sisunana-website-host/. |
| `npm.cmd run test:ui` | After `verify` and `build:project`, test both static outputs in installed Chrome and refresh [screenshots](output/previews/). For Edge set `$env:SISUNENA_BROWSER="msedge"`. |
| `npm.cmd run preview:papers` | Run the isolated [example archive](http://127.0.0.1:4323/sisunena/en/provinces/). Installed Chrome or Edge generates one test PDF. The output stays under `.astro/papers-demo/`. |
| `npm.cmd run test:papers` | Build the sample library separately. Check archives, lesson formats, search, blocked Drive access, offline search recovery and copyable reports. Save desktop and phone previews. |

Use separate terminals for simultaneous previews. Stop the current server with Ctrl+C before reusing a port. The project build and preview use the hosting repository name by default. For a different test path, append `-- repository-name` to both commands. For the planned custom domain use the root build. Only the generated library folder belongs on Pages. Node.js runs during development and building. The generated HTML and local assets can be served by a plain file server.

## Lessons and search

Run `npm.cmd run preview:papers` to try the isolated catalog. Start with [Physics](http://127.0.0.1:4323/sisunena/en/search/?subject=physics), open the [Tamil motion lesson](http://127.0.0.1:4323/sisunena/si/r/sample-lesson/) or compare the [three lesson formats](http://127.0.0.1:4323/sisunena/en/lessons/al/physics/). The example links to external media are fictional.

Search supports combinations such as `O/L maths 2022 Central`, `සා/පෙ கணிதம்` and `A/L இயக்கம்`. Text queries consider sitting years. The year filter selects only official exam years. Select multiple media or formats to include any of those values. Combine different filters to narrow results. Use the language switch, the browser Back button or a copied address to return to the same selection.

Lesson and paper archives are static HTML. Interactive search reads a local index only on the search page. If loading fails, retry or follow a collection link. YouTube opens only when a student follows the watch link. Expand **Report a problem** at a specific file and choose **Copy report**. Students share the text themselves. The website sends nothing.

## Current paper categories

| Collection | Groups | Required filters and metadata |
| --- | --- | --- |
| National past papers | Grade 5 Scholarship, O/L, A/L | Subject, year and Sinhala, Tamil or English medium |
| Provincial papers · O/L | Grades 6–11 | Province, grade, subject, year, Sinhala or English, Term 1, 2 or 3 |
| Provincial papers · A/L | Grades 12–13 | Province, grade, subject, year, Sinhala or English, Term 1, 2 or 3 |

**National archive** — Visit `/en/papers/` or `/si/papers/`. Static pages cover levels, level/subject pairs, media and each populated exam year. A paper with multiple parts counts once. The sitting year is displayed separately. Open a paper at `/{language}/r/{id}/` to access individual files. JavaScript combines filters, preserves them across languages and restores the selected results. Without JavaScript the primary archive links and paper files remain available.

**Provincial archive** — Visit `/en/provinces/` or `/si/provinces/`. Choose a province, year, grade group or individual grade first. Subjects follow the selected grade. “All years” retains the other filters. The [mobile view](output/previews/provinces-mobile.png) shows the selected filters above the results.

**Example walkthrough** — Run `npm.cmd run preview:papers`. Choose [2024](http://127.0.0.1:4323/sisunena/en/papers/year/2024/) to see one Grade 5 paper with two parts. Compare [2025 provincial papers](http://127.0.0.1:4323/sisunena/en/provinces/year/2025/) and try the [Grade 6 sample download](http://127.0.0.1:4323/sisunena/en/r/sample-g6/). External file links are fictional. Only the normal `site/dist/` or matching project build is suitable for deployment.

Cover all nine provinces. Lessons continue to support all three media. At publish time the admin selects **one location per file**. Google Drive is recommended for documents. A small PDF may be stored on the website instead. Use YouTube for videos. The catalog keeps the location and never requires a second copy.

## Read by role

| Reader | Start here |
| --- | --- |
| Owner and admin | [Scope, student journeys, page map and visual design](docs/01-product.md) and [delivery phases, acceptance tests and operations](docs/05-delivery.md) |
| Developer | [Architecture, file layout and catalog](docs/02-architecture.md) and [Windows, GitHub, Drive, YouTube and DNS integration](docs/03-integration.md) |
| Advertising admin | [Private intake, public listing rules, hosting and expiry](docs/04-listings.md) |
| Research reviewer | [24 numbered references and supporting links](docs/06-sources.md) |

## System boundaries

```mermaid
flowchart TD
  A[One Windows admin] --> B[Local draft and preview]
  T[Teacher enquiry and offline payment] --> P[Private admin register]
  P -->|Only reviewed ad copy| B
  B -->|Metadata and only site-selected PDFs| C[Library repository]
  B -->|Reviewed JSON and banners| D[Approved listings]
  C --> E[Ad-free static build]
  C --> F[Integrated build with daily expiry]
  D --> F
  E --> G[Initial GitHub Pages website]
  F --> H[Later commercial host for all of Sisunena]
  H -->|Enquiry with listing ID| J[Sisunena contact only]
```

The same navigation and URLs work in both stages. Only the later integrated build includes paid ads. See [hosting stages and poster requirements](docs/04-listings.md).

## Testable contracts

- [Resource schema](docs/catalog/resource.schema.json) and [seven sample resources](docs/catalog/examples.json). Each array element represents one future JSON record. Version 2 requires a single source object per asset. The first example has a Drive question paper and a distinct Drive solution.
- [Public listing schema](docs/catalog/listing.schema.json) and [fictional tuition placement](docs/catalog/listing.example.json). Supply the paid label and approved Sisunena contact centrally. Discard expired records before generating public pages. Reject unapproved fields and review all copy manually, including possible disguised contact details.
- [Offline test script](docs/catalog/check_examples.py). It checks 432 provincial combinations, positive and negative cases, example ID references and date ordering. Production still needs the build and editorial checks in the architecture chapter. Example URLs, names and file locations are deliberately fictitious.

For local verification with Python 3.10 or newer, install the test dependency in a development environment. The PDF generator is part of the earlier edition and is outside this revision.

```powershell
python -m pip install "jsonschema>=4.18,<5"
python docs/catalog/check_examples.py
```

## Before release

Verify control of the domain and any existing website, GitHub owner and plan, Drive account, commercial directory hosting, official Sisunena contact, pilot files and redistribution permissions. Confirm subject lists for each grade with the editor. Keep all credentials and private contact details outside the builds.
