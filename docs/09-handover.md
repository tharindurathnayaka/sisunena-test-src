# Sisunena setup, publishing and recovery

Keep each environment in a separate folder. The website and dashboard share a Node.js installation. GitHub Pages serves the generated site. The account remains personal.

| Use | Source | Hosting |
| --- | --- | --- |
| Development | [sisunena-test-src](https://github.com/tharindurathnayaka/sisunena-test-src) | [test host](https://github.com/tharindurathnayaka/sisunena-test-host) |
| Approved releases | [sisunana-website-src](https://github.com/tharindurathnayaka/sisunana-website-src) | [production host](https://github.com/tharindurathnayaka/sisunana-website-host) |

## New computer

1. Install Git and Node.js 24.19 or a later 24.x release with npm 11. Use a short folder outside OneDrive.
2. Developers clone the test source. Publishers can use GitHub **Code > Download ZIP** on the appropriate source and extract it. This includes the dashboard. No copy of the old PC is needed for published items.
3. Double-click **Setup.cmd**. It installs the locked dependencies and validates the catalog. A terminal equivalent is `npm ci --ignore-scripts` followed by `npm run validate`.
4. **Start Website.cmd** opens a development server at http://127.0.0.1:4321/. **Sisunena Admin.cmd** opens the local editor at http://127.0.0.1:4378/. Close one editor before starting the other environment.
5. For dashboard updates, use a fresh download or pull a clean checkout, then rerun setup. Keep private drafts backed up before changing computers. Never add private/, tokens or keys to Git. Documents on Drive and videos on YouTube need separate account recovery.

## Developers

```powershell
git clone https://github.com/tharindurathnayaka/sisunena-test-src.git
cd sisunena-test-src
git switch -c feature/new-search
npm.cmd ci --ignore-scripts
npm.cmd run dev
```

Work in site/src for student pages, apps/publisher for the editor, packages for shared validation and scripts for tests. Run `npm.cmd run verify`. Use Chrome with `npm.cmd run build:project -- sisunena-test-host`, `npm.cmd run test:ui` and `npm.cmd run test:admin:ui`. Commit only intended files, push the branch and open a pull request to test main. Wait for validate. Review the diff and merge. Check [the test site](https://tharindurathnayaka.github.io/sisunena-test-host/) and its [release ID](https://tharindurathnayaka.github.io/sisunena-test-host/release.json).

## Active publisher

The owner keeps both hosting repositories owner-only. Developers work in test. Give only trusted publishers write access to the appropriate source. A personal repository collaborator has general write access. A dashboard role alone cannot provide a content-only GitHub account. Revoke former publisher access and review outstanding PRs when changing staff.

1. Owner finishes or closes pending publications, edits **publisher.json** in the corresponding **host** repository on main and changes activePublisher to the new GitHub login, without @. Leave the other environment alone. The copies under ops are recovery templates. No secret belongs here.
2. Use an expiring, device-flow GitHub App installed for the selected repositories. Source needs contents and pull requests read/write, Actions read and metadata read. Host must be readable. Only the owner needs host write for immediate dispatch. For a separate publisher, make sure their own account can authorise the app. Never give anyone a password or private key.
3. In the selected installation use **Connect GitHub Test.cmd** or **Connect GitHub Production.cmd** once. Enter the public app client ID. To disconnect, close the dashboard and move the target JSON from private/publisher to a safe local backup. A folder with both targets is refused.
4. Open **Release history**, verify the exact destination and sign in with GitHub. Check the device code directly on GitHub. A new paper or lesson needs a permanent ID. For an existing item use **Open from GitHub > Import editable copy**. This loads a single snapshot including website PDFs. Recheck external links signed out. The new draft takes over editing for this ID. Earlier drafts and prior local undo history stay on the previous PC.
5. Review in both languages, save, prepare the preview and confirm the destination. The public PR exposes submitted files immediately. Never submit confidential material. Only one publisher should operate at a time. Strict main checks reject stale changes. Close stale PRs and import again after a conflict. Wait for **Verified online**, or resume from history. After importing, rollback becomes available following the next change.
6. Refresh your clean checkout or ZIP periodically to update local preview lists and storage estimates. GitHub validation uses the current full repository. Publisher actions are recorded on PRs. Only website PDFs go to GitHub. Drive and YouTube stay external.

## Release a feature or undo it

1. The owner reviews test main and copies the complete 40-character commit from the live test release ID. It must match the current test main. Both source checks must be green.
2. In production source choose **Actions > Promote or roll back production > Run workflow** on main. For promote enter the test commit. For rollback leave it blank. Rollback returns to the code just before the last promotion. It requires at least one previous promotion.
3. Open the resulting PR. If GitHub blocks automated PR creation, use the comparison link in the workflow summary. If prompted, approve the validation run. Read the whole diff, especially dependencies. Only the owner should merge a code release. Wait for validate and merge through GitHub. Never bypass validation.
4. The code list in ops/promote.mjs covers application directories, scripts, selected assets, manifests and launchers. It never imports test records, website PDFs, banners, taxonomy, workflows or environment settings. Review schema, taxonomy, Node and operations changes separately for compatibility before promoting. The production receipt ops/release.json detects out-of-band code edits. Resolve those deliberately before continuing.
5. Source builds upload a short-lived checked artifact. The host polls at minutes 07, 22, 37 and 52 UTC. GitHub can delay scheduled jobs or disable inactive schedules. The owner may use **Receive verified site > Run workflow** for immediate delivery on an enabled host. The host checks the exact current commit, validation, artifact and release ID. If the artifact has expired rerun the source Pages build. Check the deployed release.json and both language pages.

## Production hold and recovery

Leave Pages disabled and LAUNCH_ENABLED unset until launch approval. On approval, verify the approved catalog, rights, language review, backups, branch rules and app access first. Configure GitHub Pages for Actions on the host and set the host Actions repository variable LAUNCH_ENABLED to true only for an approved launch. The current production workflow targets /sisunana-website-host/. A custom domain needs root build paths, a matching dashboard URL, host checks and separate DNS approval. No paid listings on Pages.

For recovery clone both source and host. Restore the host workflow from the matching ops folder if needed, preserve the current authorised publisher and reapply protection to source main with strict validate. Check account recovery separately. For failed deployments compare release.json with the last known good source revision. Fix a failed check before retrying. Use code rollback for application changes. Restore individual content from a known good Git revision via a reviewed PR if the previous editor history is unavailable. Withdrawals leave public Git history intact.
