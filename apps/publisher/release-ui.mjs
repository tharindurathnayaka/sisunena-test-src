const el = (id) => document.getElementById(id);
const stages = {
  imported: "Imported from source",
  queued: "Checking source",
  checks: "Checking pull request",
  deploy: "Preparing deployment",
  verify: "Checking published pages",
  verified: "Verified",
};
const text = (tag, s) => {
  const node = document.createElement(tag);
  node.textContent = s;
  return node;
};
function link(label, url) {
  const a = text("a", `${label} ↗`);
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.href = url;
  return a;
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export function releaseControls(api, onImport) {
  const dialog = el("release"),
    pending = el("pending-release"),
    error = el("release-error"),
    status = el("release-status");
  const call = (action, body) => api(`release/${action}`, body);
  let state,
    proposal,
    working = false,
    authAttempt = 0;
  const local = () => state.mode === "simulation";
  const fail = (e) => {
    error.textContent = e.message;
  };
  function button(label, fn, primary = false) {
    const b = text("button", label);
    b.type = "button";
    if (primary) b.className = "primary";
    b.disabled = working;
    b.addEventListener("click", () => Promise.resolve().then(fn).catch(fail));
    return b;
  }
  async function account() {
    const attempt = ++authAttempt;
    const box = el("account");
    box.textContent = "Requesting a GitHub code…";
    try {
      const info = await call("login");
      if (attempt !== authAttempt) return;
      box.replaceChildren(
        text("p", "Sign in on GitHub and enter this one-time code. Do not share it."),
        text("code", info.code),
        link("Open GitHub", info.link),
        button("Cancel", logout),
      );
      let wait = info.interval;
      while (attempt === authAttempt) {
        await sleep(wait * 1000);
        if (attempt !== authAttempt) return;
        const answer = await call("poll");
        if (answer.login) break;
        wait = answer.interval;
      }
    } finally {
      if (attempt === authAttempt) render(await call("state"));
    }
  }
  async function logout() {
    authAttempt++;
    render(await call("logout"));
  }
  function render(data) {
    state = data;
    el("release-mode").textContent = local()
      ? "Local rehearsal · Nothing leaves this PC"
      : state.mode === "production"
        ? "PRODUCTION - Live content"
        : "GitHub test deployment";
    el("destination").textContent = local()
      ? "Practice publishing here. Your website and both GitHub repositories stay unchanged."
      : `${state.source} → ${state.hosting}`;
    const access = el("account");
    access.replaceChildren();
    if (!local()) {
      if (state.login) access.append(text("span", state.login), button("Sign out", logout));
      else access.append(button("Sign in with GitHub", account));
    }
    if (!local() && state.login && !proposal) {
      access.append(
        button("Open from GitHub", async () => {
          const paths = await call("catalog");
          if (!paths.length) {
            status.textContent = "No published resources found.";
            return;
          }
          const select = document.createElement("select");
          select.setAttribute("aria-label", "Published paper or lesson");
          for (const path of paths) select.add(new Option(path.slice(18, -5), path));
          const box = document.createElement("div");
          box.append(
            select,
            button(
              "Import editable copy",
              async () => {
                if (
                  !window.confirm(
                    "Open a fresh copy from GitHub? Older drafts remain saved. Only the new copy can replace this record.",
                  )
                )
                  return;
                const { key } = await call("import", {
                  metadata: select.value,
                });
                await onImport(key);
                dialog.close();
              },
              true,
            ),
          );
          access.replaceChildren(box);
        }),
      );
    }
    pending.replaceChildren();
    pending.hidden = !proposal;
    if (proposal) {
      const { release, record, paths, pdfBytes } = proposal;
      pending.append(
        text("h3", release.action === "replace" ? `Replace ${record.id}` : `Publish ${record.id}`),
        text(
          "p",
          pdfBytes
            ? `${paths.length - 1} website PDF(s) · ${pdfBytes.toLocaleString()} bytes`
            : "Links only. No PDF will be uploaded.",
        ),
      );
      for (const path of paths) pending.append(text("code", path));
      for (const path of release.removed) pending.append(text("code", `Remove ${path}`));
      if (release.blocked) pending.append(text("p", release.blocked));
      else {
        const b = button(
          local()
            ? "Run local rehearsal"
            : state.mode === "production"
              ? "Publish to PRODUCTION"
              : "Publish to test site",
          () => run({ action: release.action, key: proposal.key }),
          true,
        );
        b.disabled = working || !state.login;
        pending.append(b);
      }
    }
    const history = el("history");
    history.replaceChildren();
    if (!state.jobs.length && !proposal)
      history.append(
        text(
          "p",
          `Open a paper or lesson, select Prepare preview, then choose ${local() ? "Review rehearsal" : "Review release"}.`,
        ),
      );
    for (const job of state.jobs) {
      const item = document.createElement("article");
      const heading = text("h3", `${job.resource} · ${job.action}`);
      const badge = text(
        "span",
        job.superseded
          ? "Superseded"
          : job.error
            ? "Needs attention"
            : job.stage === "verified"
              ? local()
                ? "Rehearsal passed"
                : "Verified online"
              : stages[job.stage],
      );
      badge.className = "tag";
      heading.append(badge);
      if (job.publisher) heading.append(text("small", " by " + job.publisher));
      item.append(heading, text("small", new Date(job.created).toLocaleString()));
      const technical = document.createElement("details");
      technical.append(text("summary", "Technical details"), text("code", `Operation ${job.id}`));
      if (job.commit) technical.append(text("code", `Commit ${job.commit}`));
      if (job.merge) technical.append(text("code", `Release ${job.merge}`));
      const links = document.createElement("div");
      for (const [label, url] of [
        ["Pull request", job.link],
        ["Validation", job.check],
        ["Build", job.run],
        ["Deployment", job.hostRun],
        [local() ? "View local page" : "View published page", job.current && job.url],
      ]) {
        if (url) links.append(link(label, url));
      }
      item.append(links);
      if (job.error) item.append(text("p", job.error));
      if (
        !job.superseded &&
        job.stage !== "imported" &&
        job.stage !== "verified" &&
        (!job.merge || job.current)
      )
        item.append(button("Resume", () => run({ id: job.id })));
      if (job.current && (job.stage === "verified" || job.stage === "imported" || job.error)) {
        if (!job.removed)
          item.append(button("Withdraw", () => run({ action: "withdraw", key: job.id })));
        if (job.action !== "import")
          item.append(button("Roll back", () => run({ action: "rollback", key: job.id })));
      }
      item.append(technical);
      history.append(item);
    }
  }
  async function run(input) {
    if (working) return;
    if (input.action && (["rollback", "withdraw"].includes(input.action) || !local())) {
      const resource =
        state.jobs.find((job) => job.id === input.key)?.resource ?? proposal?.record.id;
      if (
        !window.confirm(
          `${input.action.toUpperCase()} ${resource} on ${local() ? "this computer only" : state.site}? This creates a new checked change.`,
        )
      )
        return;
    }
    working = true;
    error.textContent = "";
    status.textContent = "Starting…";
    render(state);
    try {
      const first = input.id ? { id: input.id } : await call("submit", input);
      proposal = null;
      for (let count = 0; count < 300; count++) {
        const result = await call("step", { id: first.id });
        const job = result.jobs.find((row) => row.id === first.id);
        render(result);
        if (job.error || job.stage === "verified") {
          status.textContent = job.error
            ? "Paused. Check the message below."
            : local()
              ? "Local verification complete. Nothing was uploaded."
              : "Verified online.";
          return;
        }
        status.textContent = `${stages[job.stage]}…`;
        await sleep(local() ? 200 : 6000);
      }
      status.textContent = "Still waiting. Resume to check again.";
    } finally {
      working = false;
      render(await call("state"));
    }
  }
  async function open(next = null) {
    if (!working) {
      proposal = next;
      status.textContent = "";
      error.textContent = "";
    }
    render(await call("state"));
    dialog.showModal();
  }
  el("release-close").onclick = () => dialog.close();
  dialog.addEventListener("close", () => {
    if (!local() && !state.login) logout().catch(fail);
  });
  el("releases").onclick = () => open().catch((e) => window.alert(e.message));
  return {
    preview(prepared) {
      el("release-open").hidden = !prepared.release;
      el("release-open").textContent =
        prepared.release?.mode === "simulation" ? "Review rehearsal" : "Review release";
      el("release-open").onclick = () => open(prepared).catch((e) => window.alert(e.message));
    },
  };
}
