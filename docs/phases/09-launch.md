# Phase 9 · Verify and launch

Both production destinations are verified, with a documented way to restore the previous release.

**Requires** successful rehearsals, confirmed production access, approved content, reviewed language copy and the [launch checklist](../05-delivery.md).

## Codex prompt

> Implement only phase 9 of Sisunena using docs/phases/09-launch.md. Read README.md, the shared rules in docs/07-codex-phases.md and the latest entry in docs/implementation-log.md. Complete the checklist and run the applicable regression checks. Record the evidence and any unfinished work in the implementation log. Do not publish or change DNS without explicit authorisation. Stop at the end of this task.

## Work checklist

- [ ] Review the approved content, host terms, domain configuration and current backups. Complete the launch checklist.
- [ ] Verify the exact artifacts being released. Only carry out production changes covered by explicit authorisation.
- [ ] Check live URLs, language switching, file access, ad expiry and rollback readiness. If deployment has not occurred, record the release as pending.

## Scope and acceptance tests

**Task** Run the full regression suite and inspect the actual build artifacts. Check host terms for the intended configuration, protect existing DNS records and prepare rollback. With explicit production authorisation, deploy the reviewed builds, configure the approved domains and verify HTTPS. Leave any unauthorised remote actions documented as pending.

**Check** Verify signed-out access from a phone and desktop, deep links, download targets, no duplicate files, both language versions, all grade boundaries, ad expiry, contact details and recovery. Confirm the public manifest matches the intended release. Record the known-good revision and any outstanding issues.

## Handoff

Record the result in the [implementation log](../implementation-log.md). Include changed files, verification results and remaining dependencies. Keep the phase open if any required check is pending.

[All phases](../07-codex-phases.md) · [Next phase · Post-launch improvements](10-future.md)
