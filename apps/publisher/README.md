
# Sisunena Admin

For production setup and changing publishers, follow the [Phase 9 handover guide](../../docs/09-handover.md). The practice and test steps below remain available.

## Open on Windows

Double-click **Sisunena Admin.cmd** in the project folder. Keep the console open while editing. The browser opens [the dashboard](http://127.0.0.1:4378/). To stop it, press Ctrl+C in that console. If the browser does not open automatically, visit the local link. The dashboard runs only on this computer. Practising needs no GitHub credentials.

On a new machine install Node.js 24.19 or later and run `npm.cmd ci --ignore-scripts` in the project root once. The launcher uses the same dependencies and validators as the website. You can also run `npm.cmd run admin`.

## Prepare a change

1. Choose **New draft** and select a past paper, provincial paper, lesson, tuition class or course. Edits save automatically. Wait for **Saved locally** before closing the window. Search your drafts by title, ID, year or type. Duplicate starts a separate draft and clears the ID.
2. Choose the exam level or provincial grade and subject. All papers need the official exam year. For example, a 2024 exam held in 2025 belongs in 2024. The provincial group follows the grade. Grades 6–11 map to O/L and 12–13 to A/L. Select a province, term and Sinhala or English medium.
3. Enter a unique lowercase ID such as `central-g7-maths-2024-t1-en`. Provide a title in the material's language and credit its source. Additional translations and search aliases are optional. For a lesson include a lowercase topic code.
4. Add each question paper, solution, marking scheme or lesson asset separately. If there are several files with one role, give each a distinct part code such as `part-1`. Use one location per file.
5. Open **Compare Website and Drive** under a PDF to compare the two storage options without changing the selection. The totals include the other PDFs in this draft. Check **Proposed change** for the selected paths and PDF byte count. Review the wording, rights, safety and privacy. The PDF checks are limited to structure, size, duplicates and selected active features. Scan files separately with trusted security software and review scanned pages visually.
6. Click **Prepare preview**. This generates the actual static student pages locally, which may take a few seconds. Compare English and Sinhala, desktop and phone, and the year archive for papers. The preview uses the main site templates. Only open external links you intend to visit. The local preview address lasts until the next preview or server shutdown.

[Example draft](../../output/previews/admin-draft.png) · [Storage comparison](../../output/previews/admin-comparison.png) · [Phone preview](../../output/previews/admin-preview.png)

### Choose a file location

| Location | What to do | Contents of the proposal |
| --- | --- | --- |
| Google Drive | Paste the public file-view URL. Add a verified `webContentLink` for the same file if available. Test access in a signed-out browser and confirm. The dashboard checks the link format and ID, and does not query Drive. | JSON only. Without the download URL, students use the download option in Drive. |
| Website | Choose Website first. Drop one or more PDFs onto the file area or click to browse. The current limits are 5 MB per PDF and 200 MB total across the site. | JSON and one PDF per selected website file. |
| YouTube | Choose Video on a lesson and enter an ID or YouTube link. Confirm signed-out access. | Only the video ID in JSON. |

Switching locations clears the previous selection for that asset. The next proposal excludes the previous source. Files already in the private draft cache or an earlier prepared snapshot remain local.

### Classes and courses

Supply both translations, dates, schedule, format and media, and add a reviewed poster. Follow the [customer artwork checklist](../../docs/04-listings.md). Use **Poster gallery** and **Details** in the local preview to see the card and full page in both languages. If a cached poster is missing, reopen the saved draft and select the artwork again. The preview uses a fictional contact. The proposal is for the future commercial host only. Preparing it does not approve the placement or place ads on GitHub Pages.

## Local files and repositories

- `private/publisher/drafts/` stores editable drafts. The shared file cache is in `private/publisher/blobs/`. Back up both privately to preserve drafts. The files are local and unencrypted. Use a trusted Windows account and keep the project off shared drives.
- `private/publisher/prepared/{operation}/files/` contains just the proposed source changes. The adjacent `plan.json` records file hashes, paths, destination and size. The separate `previews/` folder contains disposable local builds. Do not commit or deploy these folders. Old snapshots and dropped files are retained for local recovery.
- [Repository settings](repositories.json) record [website and admin source](https://github.com/tharindurathnayaka/sisunana-website-src) and [generated site hosting](https://github.com/tharindurathnayaka/sisunana-website-host). Only generated ad-free library output belongs in the initial hosting repository. Never publish dashboard files, drafts, credentials or private correspondence there.

## Practice publishing

When **Release history** shows **GitHub test deployment**, use **Prepare preview → Review release → Publish to test site**. This sends reviewed material to the public test repositories. Wait for **Verified online**. See the [online steps and local mode switch](../../docs/08-practice-publishing.md).

Choose **Review rehearsal → Run local rehearsal** from the paper or lesson preview. Open **Release history** to resume, withdraw or undo a change. Use the original draft and keep its ID when replacing files. The dashboard keeps practice builds in `private/publisher/rehearsal/` and a separate history per destination in `private/publisher/releases/`. Back up the whole private workspace for recovery. The local library starts empty. It stays separate from your source checkout and GitHub.

See the [beginner’s guide](../../docs/08-practice-publishing.md) for a walkthrough and the optional online test setup. Test releases use a GitHub App with one authorised user. Signing out clears the in-memory session. Classes and courses are preview-only in this dashboard until an approved commercial deployment is available.

## Checks

Run `npm.cmd run test:admin` for the proposal checks and `npm.cmd run test:admin:ui` for Chrome. Set `$env:SISUNENA_BROWSER="msedge"` to use Edge. Tests create isolated fixtures under `.astro/` and leave real drafts untouched.
