# Phase 7 · Build the Windows editor locally

The admin can prepare and preview a complete change locally.

**Requires** phases 1–6 and the [desktop workflow](../03-integration.md).

## Codex prompt

> Implement only phase 7 of Sisunena using docs/phases/07-windows-editor.md. Read README.md, the shared rules in docs/07-codex-phases.md and the latest entry in docs/implementation-log.md. Complete the checklist and run the applicable regression checks. Record the evidence and any unfinished work in the implementation log. Keep the work local. Stop at the end of this task.

## Work checklist

- [x] Implement local draft creation, editing and restoration with grade-aware fields and a required exam year.
- [x] Support file drops and one publication location per asset, including an existing approved Drive link. Preview the website download button or Drive download options for each PDF, including the optional verified webContentLink. Clear obsolete location fields when switching providers.
- [x] Compare the proposed changes for site and Drive selections. Show bilingual and year archive previews without sending content.

## Scope and acceptance tests

**Task** Add the double-click Windows launcher and local web app with local drafts, drag-and-drop, type-specific fields and bilingual preview. Derive the provincial group from grade. Show a single-choice location per asset. Recommend Drive for documents, allow site PDFs within budget and require YouTube for videos. Allow an existing approved Drive link at launch. Show the exact paths and total PDF bytes that would enter Git. Prepare a publication change without sending it.

**Check** Block papers missing an official year in both collections. Show the destination year archive in preview. Selecting Drive after staging a local PDF removes the PDF from the proposed commit. Selecting site creates one file and no Drive upload. A mixed record can contain a Drive question paper and a distinct site solution. Block duplicate file submissions, incompatible media and unresolved links. Reopen a saved draft and compare its preview.

## Handoff

Record the result in the [implementation log](../implementation-log.md). Include changed files, verification results and remaining dependencies. Keep the phase open if any required check is pending.

[All phases](../07-codex-phases.md) · [Next phase · Publishing and rehearsal](08-publishing.md)
