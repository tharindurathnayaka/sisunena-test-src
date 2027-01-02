# Sisunena catalog guide

Start with the [resource examples](../docs/catalog/examples.json) and [listing example](../docs/catalog/listing.example.json) for field names. The supplied examples are fictional. The build refuses their IDs and source placeholders. Keep drafts, rights evidence and private correspondence outside these folders.

## Add one item

1. Choose a unique lowercase ID using letters, numbers and hyphens, starting with a letter. Keep it when the title, year or host changes. Use one UTF-8 JSON object in a file named after the ID.
2. Pick the folder below. Fill in the required fields from the [learning schema v2](../docs/catalog/resource.schema.json) or [listing schema v1](../docs/catalog/listing.schema.json).
3. Run `npm.cmd run validate` from the workspace root. Each error identifies the file, field and suggested repair. Review warnings about possible duplicate editions. Use `npm.cmd run verify` to run tests and both static builds.
4. Confirm permission, attribution and access manually before release. File checks work offline. They do not check whether a Drive URL is shared or whether a video is playable. Check those links signed out.

| Path | Use |
| --- | --- |
| `content/resources/paper/{id}.json` | One national or provincial examination in one medium. Parts, schemes and worked answers are separate assets. |
| `content/resources/lesson/{id}.json` | One topic, with notes, a video or both. Use related IDs for practice papers. |
| `content/listings/{id}.json` | Reviewed bilingual advert with required banner filename and optional student fee. Keep contacts and billing private. |
| `content/banners/{id}/poster.jpg` | Customer-supplied banner. See [accepted formats and review](../docs/04-listings.md#poster-and-fee-requirements). |
| `site/public/files/{id}/{file}.pdf` | Website-hosted PDFs only. The JSON path starts with `files/`. |

The library reads resources and the directory reads listings. A valid listing requires [separate approval](../docs/04-listings.md#local-approval-and-withdrawal) and an active placement window before it is displayed.

## Choose a subject and year

[The subject and province list](taxonomy/catalog.json) is an editable **draft for review**. The initial 25 subjects are a practical starting set. The [Grade 6 Science guide](https://www.e-thaksalawa.moe.gov.lk/moodle/pluginfile.php/15668/mod_resource/content/1/EG6tim_Sci.pdf) and [Department of Examinations subject reference](https://www.doenets.lk/documents/statistics/V1_English.pdf) informed the starter labels. Have an editor review each grade and both language labels against the actual collection before import.

- Add a subject once under `subjects` with an ID and English and Sinhala labels. Put the ID in the appropriate national or lesson `levels` and the relevant individual `provincial` grade arrays. Reviewing a Grade 6 list does not change the national O/L list.
- National paper levels are `grade5`, `ol` and `al`. National papers and lessons support Sinhala, Tamil and English. A general course may use a separate category slug.
- Provincial Grades 6–11 use `ol` and Grades 12–13 use `al`. Select one of nine province codes, one term from 1 to 3 and medium `si` or `en`. A Tamil language subject and Tamil teaching medium are different fields.
- Enter the official paper year as an integer. For a 2022 exam held in 2023, set `year` to 2022 and `heldYear` to 2023. Only 2022 contributes to archive counts. Do not assign an exam year to a lesson.

## Choose one destination per file

For each question paper, part, solution, marking scheme or lesson document, set `assets[].source` when adding it. These choices also work in combination within one resource.

| File location | Catalog entry | Student controls |
| --- | --- | --- |
| Website | Set `provider` to `site` and `path` to `files/{id}/{filename}.pdf`. Place the PDF under `site/public/` at that path. | Open PDF and Download PDF both use that one file. |
| Google Drive | Set `provider` to `drive` and `url` to the approved HTTPS file-view link. Keep any resource key. | Open in Google Drive with instructions for downloading if the owner permits it. |
| Google Drive with a verified download link | In that same Drive source optionally supply the public `webContentLink` returned by Drive. | An additional Download PDF link for the same Drive file. |
| YouTube | Set `provider` to `youtube` and supply the approved `videoId`. | Watch on YouTube. |

Check the file and its download permissions signed out. Do not construct a download URL, add private credentials or upload a duplicate. Omit `webContentLink` if unavailable or unsupported. See the [integration guide](../docs/03-integration.md) for validation rules.

Each asset has a unique key and one `source` object. Use a Drive file-view URL, a site PDF path or a YouTube video ID as appropriate. Keep the file on the selected service. Drive files and YouTube videos need no local copies. Share an existing resource using `related` instead of duplicating it.

A local PDF must match the resource folder, begin with a PDF signature and match the optional `bytes` value. The current budget is 5 MB per PDF and 200 MB total. The validator flags unreferenced files under the public files folder, duplicate PDF contents and repeated provider IDs. Inspect actual PDF safety, readability and permissions separately.

## Lessons and search

Set `kind` to `lesson`, use an approved subject for the chosen level and give the lesson a stable lowercase `topic` slug. The build creates a subject page, a topic page and a permanent detail page. Supply a title in the material medium and any available translations. Add `notes`, `video` or both. Additional `practice` and `transcript` assets can use the same PDF controls. Record video length in seconds. Include only verified files.

The optional lesson fields `summary` and `goals` use language keys `en`, `si` or `ta`. Each summary is a string. Each goals list contains up to eight short statements. Use `related` for checked resource IDs and `aliases` for title variants. The page uses the interface language where available, then the material language. The original material title remains visible alongside a translation.

Review [shared search aliases](taxonomy/search-aliases.json) alongside the subject list. Keep the display spelling in each resource. The index uses normalized text for matching and omits file locations and video IDs. Rebuilding after catalog changes regenerates the index and affected HTML.

Each asset key anchors the copyable problem report. Keep these keys stable so reported links identify the right file even if the provider changes. The copy action includes the resource ID, asset key, clean page link and selected problem. It excludes the student's search history.

## Development interface

- `@sisunena/catalog` exposes schema versions, types, province and subject maps, `subjectsFor`, `provincialLevel` and `yearCounts`.
- `@sisunena/catalog/validation` exposes the supplied schemas and `validateRecords(kind, entries)` for checking the complete proposed catalog in memory. Each entry carries `file` and `data`. Never publish if any issues are returned.
- `@sisunena/catalog/loader` exposes `loadCatalog(kind, workspaceRoot)` for build-time use. It reads the selected records, verifies local files and returns records and warnings or throws an error. Use `resources` for the library and `listings` for the directory.
- The Astro build hook runs only the corresponding catalog check for each target. No server or runtime database is added.
