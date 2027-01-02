# Paid tuition and course listings

## One website in two hosting stages

The main navigation, homepage and bilingual routes include Classes and Courses from the start. The two stages use the same URLs. No subdomain or separate visitor account is required.

| Stage | What to publish |
| --- | --- |
| Initial GitHub Pages site | Use only `site/dist/` or the path-aware `site/dist-project/`. Both show empty Classes and Courses pages. Neither build loads the listing catalog, posters, contact or paid inventory. Keep customer submissions outside public repositories. |
| Later host permitting paid placements | After selecting a suitable plan, use `npm.cmd run build:integrated` and deploy only `site/dist-integrated/` at the domain root. This contains the whole library plus eligible advertisements. Verify the domain, HTTPS, redirects and old resource URLs before switching. |
| Local rehearsal | Use `npm.cmd run preview:listings` at [the demo homepage](http://127.0.0.1:4325/en/). The standalone directory build is retained for checks only. |

The same JSON records generate `/{language}/classes/`, `/{language}/courses/` and the corresponding `/{id}/` detail pages on each integrated build. The selected language follows the visitor. No Node.js process runs on the public website.

## Poster and fee requirements

- Ask each customer for an approved portrait poster. A 4∶5 layout works best. Use a single JPEG, PNG or WebP image up to 5 MiB and 24 megapixels. Other aspect ratios fit without cropping. Use clear type, avoid tiny print and repeat all essential information in the bilingual JSON.
- Keep unreviewed submissions private. Check the image visually for direct contacts, names, social handles, QR codes, private details, children's images and rights issues. Request corrected artwork if needed. Automated checks verify the file and strip metadata but cannot approve visible content.
- Place the reviewed file at `content/banners/{id}/poster.jpg`, `poster.jpeg`, `poster.png` or `poster.webp`. Set the required `banner` field to its exact filename. The image is bound to approval along with the JSON. Changing either requires new approval. The integrated build generates a smaller card and a full poster for eligible listings only.
- To display the student's tuition fee, include both `feeLkr` (whole rupees, zero means free) and `feePeriod` (`month`, `session` or `course`). Omit both if unspecified. Keep the advertiser's own payment, receipts, communications and permission evidence private.
- The [example](catalog/listing.example.json) illustrates the public fields. Its ID is reserved for testing. After review use a permanent ID and matching filename.

## From private enquiry to public listing

> Sell an identified, time-limited placement. Label it “Paid advertisement” in the active interface language. A paid placement must never look like an official examination resource or imply an endorsement.

### Operating procedure
1. Receive details via the private Sisunena channel. Assign an enquiry ID. Agree on permitted wording, duration, placement, payment, corrections and removal terms. Confirm the advertised service and record the offline payment privately.
2. Recreate the advert from approved text in the dashboard. Use only the reviewed customer banner. Exclude teachers' names, personal contacts, payment proofs and children's images. No external links, QR codes, phone numbers, email addresses or social handles in ad fields.
3. Preview both language versions. Check for disguised contact details that validation can miss. Confirm level, subject, medium, delivery mode, location and dates. Review the copy for misleading claims. Publish only after moving the entire website to the approved host. Display a centrally configured Sisunena contact with the public listing ID.
4. Students or parents quote that ID to Sisunena. The admin handles enquiries privately. Do not send student details to a teacher as part of the website workflow. Keep a correction and removal route visible.

| Public listing contract | Rule |
| --- | --- |
| id, kind, audience | Immutable ID, tuition or course. Target grade5, ol or al. Courses can also use general. |
| title, summary, subject | Reviewed Sinhala and English copy plus subject or general course category. No free-form HTML. |
| medium, mode, area, schedule | One or more teaching media, online, in-person or hybrid, broad location where needed and a readable timetable. |
| startsOn, endsOn | Inclusive calendar dates in Asia/Colombo. Require start no later than end. Render the paid label and Sisunena contact from the template. |

### Expiry and withdrawal
Rebuild the directory at the local date boundary and after changes. Include only active entries in pages, indexes and sitemap. Check the live manifest for stale builds and hide expired cards on the client as a backup. Remove immediately on withdrawal and verify the old URL. For strict time guarantees use server-side expiry on the commercial host. Renew only after fresh approval.

### Local approval and withdrawal

Run these steps from the workspace root. Production settings live in [directory/publication.json](../directory/publication.json). Keep `contact` set to `null` until Sisunena approves one public email address or international telephone number beginning with + and containing digits without spaces. An active placement without this contact fails the build. There is no fallback to a teacher's contact.

1. Complete private review and offline settlement. Only use approved public wording in `content/listings/{id}.json`. Run `npm.cmd run validate`. Check both languages manually for names, private information, disguised links and unsupported claims. The validator detects common contact patterns but cannot verify identity or consent.
2. Replace `LISTING-ID` in `npm.cmd run directory:approve -- LISTING-ID` with the permanent public ID. This records a fingerprint of the reviewed JSON, clears any withdrawal for that ID, rebuilds and checks the local directory and integrated site. Treat this command as the admin's approval. Restrict repository writes to the admin before launch. Content or date edits require fresh approval. Restart a running development server after catalog or configuration changes.
3. Inspect the two language versions in the local build. A placement is eligible from the start through the end date in Sri Lanka. Only its detail page offers the centrally configured contact and a copyable public ID. The directory does not receive enquiry, registration or payment data.
4. To withdraw, run `npm.cmd run directory:withdraw -- LISTING-ID`. The command revokes approval and rebuilds immediately. Check that both old detail URLs return 404 and the ID is absent from `manifest.json` and `sitemap.xml`. A failed build must be fixed and rerun with `npm.cmd run build:integrated`. The settings file records the decision even if the rebuild fails.

Never publish demo folders, raw catalogs or the review settings file.

### Daily builds and live checks

The [directory workflow](../.github/workflows/directory.yml) requests a build at 18:30 UTC each day (midnight in Sri Lanka), on relevant pushes and on manual dispatch. It produces a checked artifact only. It has no deployment credentials. It requires a GitHub repository with Actions enabled and the workspace dependencies available. Keep this artifact out of GitHub Pages. The job stays disabled until the repository variable `SISUNENA_COMMERCIAL_HOST` is explicitly set to `enabled` after migration.

Before launch, connect a successful production-branch build to the approved commercial host. Replace the whole output on deployment, clear old caches and configure a real 404 response for missing paths. Revalidate HTML and `/manifest.json` on each request. Compare the deployed manifest day with today's Colombo date and its IDs with the approved active set after every release. Investigate any mismatch and trigger an immediate rebuild. For urgent removals, block both URLs at the host until replacement is verified.

A browser checks the manifest on opening, returning to the page and once a minute while visible. It removes withdrawn entries when a fresh manifest omits them. It also checks dates locally every 15 seconds. Scheduling delays, offline pages, disabled JavaScript and incorrect device clocks can affect this backup. The host must enforce any strict cutoff.

### Later expansion
Add district, stream, schedule and teaching-format filters to tuition. Add prerequisites, duration and outcomes for courses beyond the three exam groups. Revisit teacher portals, enrolment or payments only under a separate project brief.
