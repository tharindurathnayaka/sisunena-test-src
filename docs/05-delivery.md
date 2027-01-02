# Delivery and operations

## Phased implementation plan

> Launch the library with ad-free Classes and Courses pages on GitHub Pages. Enable approved poster listings after the whole site moves to a host that allows paid placements. See [hosting stages](04-listings.md).

| Phase | Deliverable | Completion evidence |
| --- | --- | --- |
| 0 · Workspace | Local build, test commands, config and release input checklist. | A clean local build needs no live credentials. |
| 1 · Catalog | Shared validation and grade-specific subject lists. | Test all 432 province, grade, medium and term combinations. |
| 2 · Interface | Bilingual responsive layouts, home and navigation. | Phone, desktop and keyboard checks pass. |
| 3 · Past papers | National Grade 5, O/L and A/L archives by year. | Year links show correct counts across all three media. Parts and answers count once per paper. |
| 4 · Provincial papers | Year archives for nine provinces, Grades 6–13, subjects, two media and three terms. | Combine year with grade and term. Restore the filters on Back. |
| 5 · Lessons and search | Video, notes, unified search, related resources and reporting. | Search works in both interfaces and HTML archives work when search fails. |
| 6 · Paid listings | Integrated Classes and Courses, with separate ad-free and commercial builds. | Only the Sisunena contact appears. Expiry, poster and privacy checks pass. |
| 7 · Windows editor | Local drafts, validation, drag and drop, destination selection and previews. | One target per file. Drive selections stage zero PDF bytes in Git. |
| 8 · Publishing | GitHub sign-in, automatic checks, merge and deployment to test destinations. | Rehearse both destinations, retries, conflicts and rollback. |
| 9 · Launch | Bilingual pilot, permissions, accessibility, domain and release checks. | Production smoke tests and recovery procedure verified. |
| 10 · Later improvements | Drive upload automation and expanded class and course features. | Choose one improvement based on observed usage. |

### Progress tracking
Use passing tests and working previews to mark a phase complete. A local preview can proceed with fixtures while domain access, ad hosting or publication rights are pending. Track those dependencies separately. The earlier PDF effort estimate predates this Codex workflow.

## First build and launch checklist

> The first end-to-end test should start in the editor and end on a phone. It should prove that adding one resource updates the right pages without hand-editing navigation or search.

### First implementation tickets
1. Configure the production origin, preview base, si and en dictionaries, medium selector and logo. Add the shared schema validator and two independent build targets. Keep the first test offline using fictional data.
2. Generate /en/r/sample-ol/ and /si/r/sample-ol/ using the single Drive link in the fixture. Use sample-g6 for a separate local PDF test. Generate the Mathematics and Central Province lists from the same entry. Use approved test destinations before making live network requests.
3. Add a Tamil-medium lesson. Review Sinhala and English titles around the original Tamil name. Test search by script, subject alias, exam year, held year and level. Keep Tamil material discoverable from both interfaces.
4. Add a trial listing and confirm the directory build cannot write into the educational site. Connect the Windows publisher to test repositories and exercise failed checks and recovery.

### Year archive acceptance
In both collections, test two years of the same subject. Check newest-first ordering, year labels and counts. Add a paper for a new year, correct its year and withdraw it. Confirm that both interfaces reflect the changes, the paper URL stays stable during correction and no empty year remains listed.

### Release acceptance
| Test | Pass condition |
| --- | --- |
| Coverage | National papers cover all three levels and media. Provincial fixtures cover nine provinces, Grades 6–13, Sinhala and English, Terms 1–3 and subject filtering. Verify Grade 5 parts and both lesson formats. Empty public categories display an honest message. |
| Usability | At least four of five representative pilot users find a requested paper within 45 seconds without coaching. Obtain appropriate guardian involvement for younger users. |
| Publication | A new item reaches both language pages, expected lists and search. Duplicate IDs, wrong grade, unsafe link, missing local file and stale edit all block release. |
| Directory | Check dates before, on and after the placement window. Verify only the approved Sisunena contact in cards, details, metadata and generated files. |
| Operations | Test HTTPS, 404, direct reload, broken file link, external outage, login expiry, lost connection, rollback and a withdrawn record. No open critical issues. |

Run tests against the actual production builds. Replace or remove all fixtures. Confirm the person responsible for corrections and the last working release before sharing links.

## Language, accessibility and trust

> The interface is bilingual. Study materials can be in Sinhala, Tamil or English. An English menu must be able to show a Tamil-medium document without suggesting that its contents have been translated.

### Bilingual release rules
Maintain matching Sinhala and English message keys for menus, buttons, dates, errors, policies and paid labels. Require both dictionaries in the build. Use the title in the selected interface when reviewed, otherwise show the original with its language indicated. Make medium a visible badge. Preserve the current page, query and filters when switching language.

Test Sinhala and Tamil vowel signs, combined characters and mixed-script line wrapping on Android, iOS and Windows. Review the sample translations with fluent speakers. Use text labels alongside icons and avoid flags as language selectors.

### Accessibility and speed [20] [21]
Target WCAG 2.2 AA. Check keyboard order, skip links, visible focus, labelled fields, contrast, reduced motion, screen-reader feedback and zoom. Aim for 44 px touch controls. Test at 320, 360, 768 and 1366 px on Chrome, Edge, Safari and Firefox where supported.

Check that PDFs open in reading order with selectable text when available. Mark scans clearly and offer a text summary or accessible alternative. Provide captions or equivalent lesson text. Test a slow connection with media disabled.

Aim for LCP at or below 2.5 seconds, INP at or below 200 ms and CLS at or below 0.1 at the 75th percentile when sufficient field data exists. Use lab tests and real phones initially. Record synthetic results separately from field metrics.

### Rights, privacy and safety [22] [23]
Record owner, permitted use, licence or permission evidence, attribution, review date and any expiry privately per asset. Public availability alone does not demonstrate permission to redistribute a work. Restrict publication to authorised uses. Request local advice for unresolved copyright, child privacy and paid advertising questions.

Avoid student accounts, identifying analytics, tracking pixels, public comments and ad network scripts at launch. Explain provider handoffs, what the admin receives privately and how to request correction or removal. Keep personal information out of URLs, issue trackers and Git history.

## Running the service after launch

> The admin should be able to add one item, correct a mistake and restore the previous release without needing to edit generated pages. Keep a manual publication route for desktop outages.

| When | Action and responsibility |
| --- | --- |
| Each publication | Admin checks rights, labels, both interface previews and signed-out provider access. Verify live ID and update the private register. |
| Daily | Admin reviews ad starts, expiry, withdrawals and reports. Confirm directory rebuild and respond to urgent safety or rights complaints. |
| Weekly | Review broken-link reports, recheck suspicious responses by hand, sample signed-out access and review category gaps. Treat timeouts as uncertain. |
| Monthly | Developer reviews build size, transfer estimates, access grants, provider ownership, dependency updates and release failures. Review content gaps with the admin. |
| Quarterly | Restore a trial record and external file from backup. Test Windows reinstall and account recovery. Recheck host and provider policies before expansion. |

### Incident playbook
For a wrong paper, remove or correct the source, rebuild, verify indexes and check the live file. For a rights or privacy incident, restrict the external file immediately, remove all public references and verify the deployed output. Escalate exposed history, caches and provider copies separately. A revert alone cannot remove historical copies.

If the desktop app fails, a maintainer can prepare the same JSON and asset changes on a branch and use the checked pull request workflow. If the admin loses access, use secured recovery codes and revoke old app sessions. Back up originals, the repository, configuration and editorial records separately with access controls.

### Costs and growth decisions
Budget for domain renewal, the commercial directory plan, storage upgrades, Windows signing and editorial time. Confirm provider pricing and currency before procurement. No monthly cost is assumed. Measure output size and search latency before adding infrastructure.

Automate Drive upload when repeated copying becomes burdensome. Add filters for larger teaching directories only after sufficient listings exist. Reassess managed search if metadata partitions exceed the budget. Consider a database or authenticated service only if future workflows require private submissions, individual access or transactions.
