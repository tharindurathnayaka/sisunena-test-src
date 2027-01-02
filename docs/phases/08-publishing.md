# Phase 8 · Connect publishing and test deployments

A single checked submission reaches its intended test destination without duplicate uploads.

**Requires** phase 7, approved test repositories and [GitHub integration](../03-integration.md).

## Codex prompt

> Implement only phase 8 of Sisunena using docs/phases/08-publishing.md. Read README.md, the shared rules in docs/07-codex-phases.md and the latest entry in docs/implementation-log.md. Complete the checklist and run the applicable regression checks. Record the evidence and any unfinished work in the implementation log. Use only explicitly authorised test destinations. Stop at the end of this task.

## Work checklist

- [x] Implement admin sign-in, destination routing and one change per publication.
- [x] Connect checks, automatic merge, deployment status, conflict handling and recovery.
- [x] Test with simulated GitHub responses and actual local builds.
- [x] Deploy the initial [test site](https://tharindurathnayaka.github.io/sisunena-test-host/) and verify its public manifest and routes.
- [x] Verify signed-in dashboard publishing, replacement, withdrawal and rollback against the authorised test targets and record each release ID.

The signed-in website PDF rehearsal passed on 31 December 2026. The owner deferred the additional live Google Drive check. Drive metadata and source switching were tested locally. See the [release evidence](../implementation-log.md#phase-8--signed-in-rehearsal-31-december-2026).

Use the [practice publishing guide](../08-practice-publishing.md) for local steps and test setup. No production destination is enabled.

## Scope and acceptance tests

**Task** Add device sign-in for one admin, repository routing, a single commit per submission, protected checks and automatic merge after checks. Show release progress through live verification. Support retry, stale edit detection, source replacement and withdrawal. Prepare separate workflows for Pages and the commercial directory. Test with simulated provider responses before any authorised test deployment.

**Check** A Drive submission commits metadata only. Verify the built artifact excludes the Drive PDF. Publish a site PDF separately. Simulate interrupted requests, stale branches, expired login, check failure and rollback. Confirm repeated clicks cannot create a second publication. Record test URLs and release IDs for authorised live rehearsals.

## Handoff

Record the result in the [implementation log](../implementation-log.md). Include changed files, verification results and remaining dependencies. Keep the phase open if any required check is pending.

[All phases](../07-codex-phases.md) · [Next phase · Launch and verification](09-launch.md)
