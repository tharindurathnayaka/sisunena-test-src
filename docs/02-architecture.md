# Architecture and catalog

## How the library fits together

> Editors maintain small JSON records. A build turns those records into HTML pages and searchable indexes. Readers can follow normal links even when search scripts or external providers are unavailable.

### Recommended components
| Component | Responsibility and trade-off |
| --- | --- |
| Astro in static mode and TypeScript [07] | Generate a page for each record and curated collection at build time. Rebuilding after edits trades immediate updates for simple hosting and readable HTML. |
| Shared JSON Schema and validation | Use one versioned contract in the dashboard and build. Add cross-record rules for taxonomy, rights workflow, duplicates and assets. |
| Browser search | Fetch compact, versioned metadata only on search intent. Start with deterministic field matching to support exam abbreviations and multiple scripts. |
| GitHub repository and Actions [08] | Store approved public metadata and only PDFs explicitly assigned to the site. Validate changes, build one release and publish its static output to Pages. |
| Desktop publisher [09] | Proposed Tauri shell with a TypeScript form and narrow native commands. Target Windows and one administrator. Pilot a signed installer and device sign-in before committing to the stack. |

### Trust boundaries
Only the desktop's native process needs write access to GitHub or Drive. Public pages receive no provider credentials. Privileged work runs outside the website. Keep a private editorial register and off-site originals separate from the public catalog.

The browser contacts external providers only when the reader selects a file or video. The build uses stored metadata and local assets. Provider outages should not prevent publishing a correction to another record.

## Repository and build design

> Keep one editable record per resource. Derive indexes, counts, navigation, alternate language links and sitemaps from the same records. Avoid asking administrators to update several lists after every upload.

| Proposed path | Owner and purpose |
| --- | --- |
| content/resources/{kind}/{id}.json | Editor. One paper or lesson record. IDs are immutable and independent of folder names. |
| content/taxonomy/ | Curriculum editor. Levels, grade-to-subject mappings, topic IDs, approved aliases, province codes and labels per language. |
| site/src/pages/ and site/src/components/ | Web team. Route templates, accessible cards, filters, breadcrumbs and file actions. |
| site/public/files/{id}/ | Publisher. Approved small PDFs, versioned filenames, no drafts or symlinks. |
| packages/catalog/ | Shared schema, fixtures, validation, search normalisation and migration tests. Start with the contract accompanying this plan. |
| apps/publisher/ | Desktop editor, local draft manager and native provider adapters. No sign-in tokens in source. |
| .github/workflows/ | Validation, release and scheduled link review. Keep workflow edits separate from content updates. |
| site/dist/ | Generated HTML, assets, indexes, sitemap, release manifest and 404 page. Deploy only this folder. |

### Build in a fixed order
1. Install locked dependencies in a clean runner. Load learning schema v2 or listing schema v1 for the target, then its taxonomy and records. Fail with file path, field and repair advice for invalid entries.
2. Validate uniqueness and references across the full catalog. Verify local files, approved URL formats and output size. Reject sample IDs, private notes, unsupported versions and unrecognised fields.
3. Generate routes with Astro getStaticPaths, HTML and lightweight search data. Escape untrusted text. Use one base-aware link helper for site files, pages, search shards and images.
4. Check built links and accessible names, then emit a release manifest with commit, schema version, record counts and byte totals. Attach a build report to the run. Publish the exact tested artifact.

Repository paths describe the proposed implementation. The supplied workspace contains planning materials and references. Confirm the actual repository before creating one.

## Catalog rules for Sri Lankan exams

> A paper is one examination in one medium. Parts, official schemes and worked solutions are assets of that paper. Each asset has exactly one publication location. For example, Part I can be on Drive and the marking scheme on the website.

### What the fields mean
| Fields | Required behaviour |
| --- | --- |
| version, id, kind | Learning schema version 2, permanent URL-safe ID, paper or lesson. Generate a stable ID once. Retain it after title edits. |
| level, subject, medium | al, ol or grade5. Validate subjects against the grade for provincial papers and level otherwise. National papers and lessons support si, ta and en. Provincial papers allow only si and en. |
| title, aliases, credit, updated | Require a title in the material's language. Additional titles and aliases help discovery. Use public attribution and a real ISO date. |
| year, heldYear, series | Require official exam year and national or provincial series for papers. Keep a separate sitting year only when known. |
| grade, province, term | Require a province, grade and one term (1, 2 or 3) for provincial papers. Grades 6–11 use the ol grouping and 12–13 use al. Hold uncertain terms for review. National papers have no province or term. |
| syllabus, topic, related | Keep syllabus variants distinct. Lessons require a topic. Link related items by ID and verify medium before recommending them. |
| assets[].source | Each asset has a stable key, role, optional part and a single source object. Choose drive or site for a PDF and youtube for a video. Record measured bytes for PDFs or seconds for videos when known. |

### Year archives
At build time, select published papers and group them by series and official year. Sort years numerically descending and count distinct resource IDs. Parts, answers, interface translations and sitting years never add extra entries. Generate one static page per populated series and year in each interface language. Point rows to the existing resource URLs and reuse the same file references.

Keep the year lists data-driven. Adding the first paper for a year creates its link and archive. Correcting a year or withdrawing the last paper updates both counts and removes any empty archive from navigation and the sitemap. Use query parameters for additional filters. Keep the official year separate from heldYear and updated.

### Geographic coverage
Central, Eastern, North Central, Northern, North Western, Sabaragamuwa, Southern, Uva and Western each get one canonical code [01]. Localised names and common spellings resolve to those same codes. Show coverage by province and level, including gaps.

### Special cases
Use a reviewed “general” subject for a combined Scholarship paper and attach its parts. Split different media into separate records and associate equivalents explicitly. An English subject paper can have Sinhala instructions. Never infer medium from subject. Verify year, syllabus and grade-specific subjects before import. Grades 6–11 are a provincial browsing group. A Grade 6 term test must never appear as a national O/L paper.

## What validation can prove

> The companion schema checks one object at a time. Its seven examples include all three national examinations, provincial papers in Grades 6, 11 and 12, and a Tamil video lesson with notes. Their URLs and names are test values only.

### Apply checks in layers
| Layer | Reject or flag |
| --- | --- |
| Form and schema | Missing required fields, incompatible grades, unsupported provider URLs, unsafe local paths, paper without questions or lesson without notes or video. Enable date format validation. |
| Full-catalog build | Duplicate IDs, duplicate asset keys, self-links, missing related items, unknown subjects, inconsistent syllabus, missing files, unapproved file types or orphaned pages. |
| Editorial review | Wrong cover page, wrong medium, inaccurate attribution, incomplete scans, mismatch between answer and paper, personal information, missing rights or inaccessible public sharing. |
| After publication | Broken links, login prompts, unavailable videos, incorrect file versions and stale translations. Track reports by resource and asset key. |

### Prevent duplicates and accidental replacement
Compare series, level, grade, subject, medium, exam year, province, term and syllabus. Use the combined key as a duplicate warning. Resolve possible variants with the editor. Compare local file digests and sizes to spot repeated files. Flag repeated provider IDs or paths and prevent uploading the same file again as another asset.

For a correction, change the record and use a new filename when file content changes. Verify the selected location signed out. Retain the public ID. If two records merge, maintain a static page linking from the retired address and remove the old entry from search.

### Version changes
For any old v1 draft, convert a single sources entry into source. If several entries exist, require the admin to pick one. Verify missing grade or term against the paper and hold unsupported entries for review. Set version to 2 and validate before publishing. Keep a human-readable diff. Upgrade the reader and dashboard before accepting new records. Reject unknown versions with an upgrade message. Keep a reversible snapshot before bulk changes.

## Performance and storage limits

> GitHub recommends a repository of up to 1 GB for Pages. The published site has a 1 GB limit and a soft monthly bandwidth limit of 100 GB. Deployment times out after 10 minutes. A custom workflow does not raise the published size limit. [10]

### Proposed budgets to validate in the pilot
| Measure | Initial threshold and action |
| --- | --- |
| Local files | Recommend Drive. Allow the admin to choose website storage within budget. Limit individual local PDFs to 5 MB and all local PDFs to 200 MB. Never store video binaries here. |
| Deployed output | Warn at 500 MB and fail above 700 MB. Identify largest directories and reduce local PDFs or unnecessary pages before retrying. |
| Bandwidth | At 60 GB estimated monthly usage or repeated download issues, review offloading. A 3 MB file opened 20,000 times transfers about 60 GB before page traffic. |
| Home and detail | Target 250 KB compressed initial transfer per page before optional media. Measure on a cold mobile load. Keep initial JavaScript below 60 KB compressed. |
| Search data | Aim for 150 KB compressed per first query. If exceeded, partition by level and kind, cache by build fingerprint and merge global results progressively. |

### Index strategy
Generate a small manifest and compact records with ID, title, aliases, level, subject, medium, years, series, region, grade, term and flags. Omit full file URLs and PDF contents. Build HTML archives in parallel. Move filtering to a worker if typing becomes sluggish. Show a partial-results notice if a shard fails.

### Capacity planning
Estimate release size as page count times measured HTML bytes, plus indexes, shared assets and local PDFs. For example, 5,000 records in two interface languages at 20 KB per HTML page use about 200 MB for detail pages alone. This is a scenario, not an inventory estimate.

Measure actual output and Git history separately. Moving a PDF out of the latest release does not shrink prior commits. Before repeated limit breaches evaluate object storage with a CDN for files or migrate the same static build to a larger host. Preserve the public domain and routes.
