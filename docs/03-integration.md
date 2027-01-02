# Integration guide

## Connect documents and videos

> At publication, the admin chooses exactly one location per file. The site uses that source for viewing and downloading each document. Apply this to papers, solutions, lesson notes and every other PDF. Videos keep the YouTube watch action.

### Publish-time location selector
| Admin choice | What the publisher does | What reaches GitHub |
| --- | --- | --- |
| Google Drive · PDF | Reuse an authorised Drive link. For a new PDF, upload once to Drive and paste the link until direct uploads are added. Check access signed out. | One Drive source with its viewer URL and optional verified download link. Keep the PDF out of the repository and build output. |
| Website · PDF | Check the remaining size budget, then stage the file under its resource ID. | The selected PDF and its relative path in the same change. No Drive upload. |
| YouTube · video | Validate the video ID and preview the watch link. | The ID in JSON. No video file. |

Use a single-choice field for each asset. Display the proposed host and total bytes to commit before Publish. Block a missing or incompatible choice. If a site file exceeds the budget, offer Drive and wait for the admin to select it. Never silently switch hosts or write to two services.

When changing hosts, verify the new target, replace the asset's source and remove any unreferenced local file from the same release. Keep the resource URL and asset key. After verifying the live update, retire the old public link where the admin controls it. Keep recovery backups private.

### Site-hosted PDFs
Use a relative path such as files/sample-ol/questions-v1.pdf. Resolve it through the configured site base. Verify the file type, size, scan quality and asset ownership before committing it. Show “Open PDF” and its size. Offer download only when the chosen source permits it. Use a normal link as the fallback to any viewer.

### Google Drive [11]
1. Use an owner-controlled account. Keep originals and private evidence separate. Check permissions before sharing the chosen file. Share it as Viewer with anyone holding the link if allowed by the account and the rights holder.
2. Copy the provided sharing URL, retaining any required resource key. Accept only supported HTTPS Drive file-view links. Show a corrective message for folders or other formats. Never manufacture a download URL or promise a quota-free service.
3. Open it signed out on a phone. Check title, pages, access and download behaviour. Save the approved URL and test again after deployment. If public sharing is blocked, use an authorised alternative or withhold the item.
4. Add automated uploads later using desktop OAuth, the narrow drive.file scope and resumable transfers [12]. Obtain explicit confirmation before making a file public. Retain manual linking if the API cannot access an existing item.

For direct downloads, use only a public [Drive webContentLink](https://developers.google.com/workspace/drive/api/guides/manage-downloads) returned for that same file. Store it as the optional `source.webContentLink` in the Drive object. The validator accepts HTTPS links on `drive.google.com/uc` or `drive.usercontent.google.com/download` with a matching `id`, `export=download` and the same optional `resourcekey`. It rejects repeated and extra parameters. When a suitable link is unavailable, omit this field. The site directs students to [Drive’s download controls](https://support.google.com/drive/answer/2423534?hl=en). Owners can restrict downloads.

### YouTube [13]
Start with a labelled outbound watch link built from a validated video ID. Confirm availability and rights. Show duration, captions or transcript availability and related notes. Upload videos through the channel's own workflow.

For optional embeds, review child-directed site requirements, including self-designation where applicable. Load the privacy-enhanced player on deliberate interaction, preserve required referrer identification, disable autoplay and keep an external link. If the review is pending, leave embedding off.

### Failure behaviour
Each document and video has a “Report a problem” panel. Retry opens the original URL. The student can choose a reason and copy the resource ID, asset key, page address and reason to share privately. They can select the text manually if clipboard access fails. No reports are sent by the site. A signed-in provider page may appear healthy to an automated check. Have the admin verify access signed out, fix permissions or replace the source, then republish. Other assets on the page remain independent.

## Desktop publishing workflow

The [Windows editor](../apps/publisher/README.md) uses Node.js and a local browser window. The launcher opens port 4378 on the loopback interface. Separate local servers show the generated preview and the latest practice release. The same catalog validator checks drafts and builds. [Phase 8 practice mode](08-practice-publishing.md) runs without GitHub. Test publishing is enabled only by a local test configuration and requires sign-in.

The [production targets](../apps/publisher/repositories.json) are `tharindurathnayaka/sisunana-website-src` for project code, dashboard and reviewed catalog changes, and `tharindurathnayaka/sisunana-website-host` for ad-free static site output. Both are excluded from Phase 8 testing. Keep all local draft files and commercial builds out of the hosting repository.

> The Publish button starts a checked release. Keep “Saved locally”, “Running checks”, “Deploying” and “Live” visibly distinct. A successful upload alone is insufficient.

### Editor screens
| Screen | Actions and feedback |
| --- | --- |
| Sign in | Authenticate with GitHub in the system browser. Display account, approved repository, branch and connection status. Connect Drive separately only for automated uploads. |
| Library | Search, edit, duplicate as a new record or withdraw. Filter papers by official year, level and subject. Track last update and link issues separately. Keep unpublished drafts private. |
| Add resource | Drop one or more PDFs, paste a Drive link or YouTube URL. Assign each file a role and choose its single location. Warn on repeat file selection. |
| Metadata | Require official exam year for every national and provincial paper. Allow a separate sitting year. Never substitute the upload date. For provincial papers require province, grade, subject, Sinhala or English and Term 1, 2 or 3. Derive the group from grade. Check duplicates, parts, attribution and permission. |
| Preview | Render mobile and desktop cards, final URL, all file actions and a change summary. Highlight public visibility and size impact. |
| Publish | Freeze a validated snapshot, submit a single change, show run progress, then provide a live URL or a specific repair action. |

### File handling and safety
The native layer accepts only selected files in the staging area. Reject links outside it, executables, invalid PDFs and unsupported formats. Scan attachments, check for embedded personal information, and require a review for scanned pages. Never execute content from a PDF or render raw user HTML in the privileged window.

Use a trusted Windows account. Keep drafts outside static outputs. The dashboard accepts same-origin requests and keeps the expiring GitHub user token only in server memory. Sign in again after expiry or restart. The browser receives a one-time code and the verified username. Cross-repository secrets stay in GitHub Actions.

### Offline and repeated clicks
Allow local drafts while offline. Queue only the intent to publish and require a fresh conflict check on reconnect. Assign an operation ID and reuse it after a timeout. Disable a second Publish action while an operation is in flight.

## GitHub sign-in and publishing

> Recommended integration for trusted editors with repository access. If future contributors must be limited to individual fields or folders, use a mediated submission service with server-side validation before granting access.

### Establish access [14]
Register a GitHub App, enable device flow and restrict installation to the approved repositories. Route by resource type, with no free-form repository picker. Request Contents and Pull requests read/write for publication, Actions read for progress, and no workflow editing or administrator permission. Configure branch rules separately using the owner's account [15].

Request a device code using the app client ID. Show the verification address and user code, open GitHub in the system browser and poll at the returned interval. Honour slow-down, cancellation and expiry. Verify the returned identity, repository access and intended target. Use an expiring user token and sign in again when needed. Never bundle a client secret or private key.

### One submission, one commit [16]
1. Read the main reference, parent commit and base tree. Compare the latest resource with the draft's base revision. Stop for a field-level comparison when both have changed.
2. Create blobs for the approved JSON and only PDFs assigned to the website. Create a tree using base_tree and only the intended paths. Create one commit with the observed parent. Create a new branch such as publish/{operation-id} at that commit.
3. Open a pull request targeting main. Record its URL and commit ID locally. Require the validation job and an up-to-date branch. Never force-push main. A public branch or pull request is already visible, so finish any confidential review beforehand.
4. Use one Windows admin and no second reviewer. After the required checks pass, the desktop app requests a merge using that admin’s token. Verify the expected head SHA at merge and revalidate any update.
5. Track the main deployment run by merge commit. Check the public release manifest and the final resource page. If a newer release supersedes this one, verify that it contains the intended revision before displaying “Live”.

### Recovery
On an expired token, sign in again and inspect the recorded branch or pull request before retrying. If a Drive upload succeeded but GitHub failed, reuse the stored file ID. Revoke public access to abandoned release copies after verifying that no live item depends on them.

## Build and deploy to GitHub Pages

Phase 8 separates the source and host workflows. [Validation](../.github/workflows/validate.yml) checks pull requests and pushes to main. [The source build](../.github/workflows/pages.yml) creates an ad-free project build, verifies its PDFs and adds `release.json`. The signed-in dashboard dispatches the successful run ID and commit to the test host. [The receiver](../ops/test-host/.github/workflows/receive.yml) verifies both successful source workflows and current main, downloads the corresponding artifact using its temporary Actions token and deploys it to Pages. The initial host setup and manual workflow runs select the latest main. The [commercial build](../.github/workflows/directory.yml) is separate and disabled by default. The following deployment requirements also apply when preparing for production.

> Build once in a clean environment and deploy only the validated output. Rehearse on the repository URL before changing DNS. Verify repository visibility, domain access and the deployment account with the owner.

### Set up the repository [08] [15] [17]
1. Confirm the account, plan and repository visibility. For GitHub Free, plan around a public Pages source repository. A private repository alone does not make a student site private. Use public-safe fixtures even in a public test branch.
2. Select GitHub Actions as the Pages source. Protect main, disallow force pushes, require validation and require a pull request with passing checks and no second person. Restrict deployment to main in the github-pages environment.
3. Pin runtime and dependencies, commit the lockfile, and pin third-party actions to reviewed commit SHAs. Keep validation read-only. Never run untrusted pull request code with deployment credentials.

| Trigger | Job and permissions | Expected result |
| --- | --- | --- |
| Pull request to main | Validate with contents read. Run schema, semantic, link, layout, accessibility and size tests. | Report actionable failures. No production upload. |
| Push to main | Repeat deterministic checks, build site/dist and package with upload-pages-artifact. | Immutable Pages artifact and release manifest from the tested commit. |
| Successful main build | Deploy with deploy-pages using pages write and id-token write. Serialize production deployments. | Public release passes smoke tests. Show run link in publisher. |
| Weekly or manual audit | Check external sources at low rate with bounded retries. Human-check ambiguous results. | Private maintenance list with resource ID, asset, error, time and owner. |

### Release checks
Test a deep link on refresh, root, the Sinhala and English versions, search, a site PDF, Drive signed out, a YouTube watch link and a nonexistent path. Confirm the release ID. Record the previous known-good commit.

### When deployment fails
Leave the last healthy version serving. Fix validation failures on the submission branch. For a bad live change, revert through a new checked commit and redeploy. Restore external file permissions or versions separately. Rehearse this sequence with a test resource before opening the site.

## Domain, indexing and migration

> Use https://www.sisunena.lk for Sisunena. Confirm domain ownership, DNS control and any existing deployment before cutover. No DNS change is needed to test the catalog.

### Domain cutover [18]
1. Export current DNS records, identify any existing site and mail services, and record rollback values. Get the domain owner's approval for cutover. Keep unrelated MX and TXT records intact.
2. Verify the domain for the correct GitHub owner using GitHub's TXT challenge. Keep the verification record. Configure the approved custom hostname in Pages settings before pointing traffic there.
3. For the library on Pages, point the www CNAME directly to the owner's github.io hostname without a repository path. Configure the apex with GitHub's current supported records if both names are required. Avoid wildcard DNS. Check for conflicts before replacing records.
4. For project previews use the repository path as Astro's base. For production use the confirmed HTTPS origin and root base. Rebuild, verify the certificate, enforce HTTPS when available and test both the apex and www routes.
5. If cutover fails, restore the previous DNS values. When retiring Pages, remove or repoint its DNS entries before disconnecting the site. Check that no dangling hostname remains.

### Discoverability [19]
Render useful HTML titles with exam, subject, year and medium. Include a unique description, one H1, breadcrumb links, canonical URL, social preview and sitemap. Exclude filtered search, duplicate and empty collections from indexing. Do not rely on robots directives to protect private information.

Set the correct page language and mark titles in a different script with the correct language. Give distinct translated pages self-canonicals and reciprocal hreflang links. Only advertise translations that exist. A change of interface must keep the selected paper and its actual medium.

### Existing links and future migration
If an older library exists, inventory its most important links before cutover. Map them to permanent resource IDs. Keep static compatibility pages with clear destination links where needed. Use redirects at a capable host when HTTP redirects are required. Keep the same URL structure and run the smoke suite against any replacement host.
