# Practice publishing a paper

**This PC is connected to the public GitHub test site.** Double-click **Sisunena Admin.cmd** in the project folder. Open [Release history in the dashboard](http://127.0.0.1:4378/) and check the destination. The connection helper is for first-time setup only.

## Publish to the online test site

1. Check that **Release history** shows **GitHub test deployment** with `sisunena-test-src` and `sisunena-test-host`. If prompted, sign in and enter the one-time code only on GitHub.
2. Create a paper or lesson with a unique ID. Only use fictional material cleared for public testing. Review your file, title, language and year. Choose **Prepare preview**. This step stays on this PC.
3. Check the English and Sinhala previews. Choose **Review release**, review the files, then **Publish to test site**. Confirm the displayed test address. The pull request and its files become public at submission, even if the checks subsequently fail.
4. Leave the dashboard open. After **Verified online**, choose **View test page**. Check the title and download. If the window was interrupted, open **Release history** and select **Resume** for that operation.
5. To replace a paper, reopen the original draft and keep the same ID. Publish the revised file. **Roll back** restores the previous release. **Withdraw** removes the paper from the site. Earlier versions remain in GitHub history. Sign out when you finish.

## Switch to local practice

To practise without publishing, stop the dashboard with Ctrl+C, rename `private/publisher/test-target.json` to `test-target.disabled.json` and restart. Confirm the **Local rehearsal** label. Restore the original filename and restart to reconnect. Local and online release histories are separate.

## Try it on this computer

1. Open a paper or lesson in the [editor](../apps/publisher/README.md). Use a fictional title, a unique ID and a file you have permission to use.
2. Choose **Website** and select a PDF, or choose **Google Drive** and paste a public link you have checked. A Drive file stays in Drive. The dashboard saves only its link. A website PDF goes into the site build.
3. Finish the review and click **Prepare preview**. Check both languages. Click **Review rehearsal**, then **Run local rehearsal**.
4. Wait for **Rehearsal passed**. Click **View local page** to see what a student would see. No changes were sent to GitHub.
5. To replace the file, reopen the same draft, keep the same ID and change the file or location. Repeat the preview and rehearsal. Check the list of files to remove.
6. Open **Release history**. **Roll back** restores the version before the selected change. Rolling back the very first publication removes the paper. **Withdraw** removes the paper and its website PDFs. Neither action deletes a file from Drive or YouTube.

[Example of a successful rehearsal](../output/previews/admin-release.png)

If the window closes, reopen the dashboard and choose **Release history** → **Resume**. Keep the console and the browser tab open until the checks finish. While offline you can prepare drafts. Keep a private backup of the whole `private/publisher/` folder. The original draft, prepared files and recorded history are needed to make changes later. The practice library starts empty and is separate from the website catalog. Old versions still use local disk space.

## Your online test site

[Open Sisunena on GitHub Pages](https://tharindurathnayaka.github.io/sisunena-test-host/). The [source repository](https://github.com/tharindurathnayaka/sisunena-test-src) and [host repository](https://github.com/tharindurathnayaka/sisunena-test-host) are public. Only upload fictional or approved material that anyone may see. The production repositories and domain have separate settings and remain excluded.

### 1. Protect the source branch

The dashboard checks for a protected branch before creating a publication. Use the [source repository branch settings](https://github.com/tharindurathnayaka/sisunena-test-src/settings/branches).

1. Click **Add classic branch protection rule**. Enter `main` as the branch name pattern.
2. Select **Require a pull request before merging**. Leave **Require approvals** off for one administrator.
3. Select **Require status checks to pass before merging**. Search for and select **validate** from GitHub Actions. Select **Require branches to be up to date before merging**.
4. Select **Do not allow bypassing the above settings**. Leave force pushes and deletion disabled. Click **Create** and confirm if prompted. In the repository’s General settings keep **Allow squash merging** on.
5. In the hosting repository keep **Settings → Pages → GitHub Actions**. Restrict the `github-pages` environment to `main`. Avoid granting additional people write access to either project.

See [GitHub branch protection](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule).

### 2. Create the sign-in app once

If you already created the app, open [your GitHub Apps](https://github.com/settings/apps) and check its settings. Otherwise open [New GitHub App](https://github.com/settings/apps/new).

- Choose a unique name such as `Sisunena Test Publisher TR`. For Homepage URL use `https://github.com/tharindurathnayaka/sisunena-test-src`.
- Enable **Device Flow** and keep expiring user tokens enabled. Leave callback URLs blank. Under Webhook, clear **Active**.
- Under **Repository permissions** set **Contents** and **Pull requests** to **Read and write** and **Actions** to **Read-only**. Keep default Metadata read access. No workflow editing or administration permission is needed.
- Choose **Only on this account**, then **Create GitHub App**.
- If the registration banner asks for a private key, click **generate a private key** or go to **Credentials → Key pairs → New key**. GitHub downloads a `.pem` file. Store it securely outside the project. Never send it in chat, commit it or load it into the dashboard. See [GitHub’s private key instructions](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/managing-private-keys-for-github-apps).
- On the app settings page choose **Install App → Install → Only select repositories**. Select just `sisunena-test-src` and `sisunena-test-host`, and install.
- On the app’s General page copy the **Client ID**. This is the public label for your sign-in app. The App ID is a different number. Never share or paste a client secret, token, private key, password or device code into the setup tool or chat.

See [registering a GitHub App](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/registering-a-github-app) and [installing your own app](https://docs.github.com/en/apps/using-github-apps/installing-your-own-github-app).

### 3. Connect the dashboard

1. Stop any running dashboard by pressing Ctrl+C in its console. Double-click **Connect GitHub Test.cmd** in the original project folder. Enter the public Client ID and press Enter. This saves the two fixed test destinations in `private/publisher/test-target.json`. It will not overwrite existing settings.
2. The dashboard opens. Choose **Release history → Sign in with GitHub**. Confirm the displayed repositories, open the GitHub link and enter the one-time code only on GitHub. Use the account `tharindurathnayaka`. Sign out after use.
3. Later, double-click **Sisunena Admin.cmd** normally. To return to local mode, stop the dashboard, rename `test-target.json` to `test-target.disabled.json` and restart.

The signed-in dashboard requests a deployment after the source build passes. The host verifies the source commit and the results of both workflows, then downloads the checked build using its own temporary GitHub Actions token. No additional personal access tokens or repository variables are required for this pair. To redeploy the latest successful build while the artifact is still available, use **Actions → Receive verified site → Run workflow** on the host. Never enable paid listings on this Pages site.

## Online acceptance test

Use **Review release** and **Publish to test site** only with explicit authorisation. The dashboard opens a pull request, waits for validation, requests a squash merge and follows the source build and hosting deployment. A release is verified only after the website reports the expected revision and the English and Sinhala pages and relevant PDF checks pass. The dashboard must be running to request the merge. A deployment already triggered on GitHub can continue after the dashboard closes.

- Publish a Drive paper and verify the test artifact contains only its metadata and generated pages. Publish a separate website PDF and check its download. Replace that PDF with a Drive link and verify the old website PDF is gone.
- Roll back, confirm the same PDF is restored, then withdraw and check both language URLs and the PDF return HTTP 404. Withdrawal cannot erase Git history or copies already downloaded.
- If a request pauses, check the linked workflow, sign in again if needed and use **Resume**. After a conflict, inspect the changed fields and close the obsolete pull request before preparing a new proposal. Never force a merge. Only the original locally tracked draft can replace its publication.
- Record the test site URL, pull requests, release identifiers, both workflow links, timestamp and outcomes in the [implementation log](implementation-log.md). Do not record any secrets. The owner deferred the live Drive check. Keep that check separate from the website PDF results.
