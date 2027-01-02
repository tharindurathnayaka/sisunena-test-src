import { readFile } from "node:fs/promises";
import { join } from "node:path";
import repositories from "./repositories.json" with { type: "json" };

export const destinations = {
  test: {
    source: "tharindurathnayaka/sisunena-test-src",
    hosting: "tharindurathnayaka/sisunena-test-host",
  },
  production: Object.fromEntries(
    Object.entries(repositories).map(([k, url]) => [k, new URL(url).pathname.slice(1, -4)]),
  ),
};
export function target(mode, clientId) {
  const { source, hosting } = destinations[mode];
  const [admin, folder] = hosting.split("/");
  return {
    mode,
    clientId,
    admin,
    source,
    hosting,
    site: "https://" + admin + ".github.io/" + folder + "/",
  };
}
export async function settings(storage) {
  const configured = [];
  for (const mode of ["test", "production"]) {
    const file = await readFile(join(storage, mode + "-target.json"), "utf8").catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
    if (file === undefined) continue;
    const record = JSON.parse(file);
    const expected = target(mode, record.clientId);
    if (
      !/^[A-Za-z0-9.-]{1,64}$/.test(record.clientId ?? "") ||
      Object.keys(expected).some((k) => k !== "mode" && record[k] !== expected[k]) ||
      (mode === "production" &&
        (record.mode !== "production" || !/^Iv[0-9][A-Za-z0-9.]{12,25}$/.test(record.clientId)))
    )
      throw new Error("Invalid publishing target. Reconnect in a clean installation.");
    configured.push(expected);
  }
  if (configured.length > 1)
    throw new Error("Use separate folders for production and test dashboards.");
  return (
    configured[0] ?? {
      mode: "simulation",
      source: "local/source",
      hosting: "local/pages",
    }
  );
}

export function github(config, request = fetch, now = Date.now) {
  let pending,
    session,
    generation = 0;
  const api = "https://api.github.com";
  const repo = `/repos/${config.source}`;
  const signOut = () => {
    generation++;
    session = null;
    pending = null;
  };
  function identity() {
    if (session && session.expires <= now()) signOut();
    return session?.login ?? null;
  }
  async function auth(path, values) {
    const response = await request(`https://github.com/login/${path}`, {
      method: "POST",
      body: new URLSearchParams({ client_id: config.clientId, ...values }),
      headers: { Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error("GitHub sign-in failed. Check device flow settings.");
    return response.json();
  }
  async function call(path, { method = "GET", body, optional = false, raw = false, access } = {}) {
    const token = access ?? (identity() && session.token);
    if (!token) throw new Error("Sign in again, then resume this operation.");
    const r = await request(api + path, {
      method,
      redirect: "error",
      signal: AbortSignal.timeout(30000),
      headers: {
        Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2026-03-10",
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (r.status === 401) {
      if (session?.token === token) signOut();
      throw new Error("GitHub session expired. Sign in again and resume.");
    }
    if (optional && r.status === 404) return null;
    if (!r.ok)
      throw new Error(
        `GitHub returned ${r.status} during ${method} ${path.split("?")[0]}. Check access and branch rules before retrying.`,
      );
    if (r.status === 204) return null;
    return raw ? Buffer.from(await r.arrayBuffer()) : r.json();
  }
  async function login() {
    signOut();
    const id = generation;
    const code = await auth("device/code", {});
    if (generation !== id || !code.device_code || !code.user_code || !code.expires_in)
      throw new Error("Device sign-in unavailable or cancelled.");
    const interval = Math.max(5, code.interval || 5);
    pending = {
      secret: code.device_code,
      id,
      expires: now() + code.expires_in * 1000,
      interval,
      next: now() + interval * 1000,
    };
    return {
      code: code.user_code,
      link: "https://github.com/login/device",
      interval,
      expires: pending.expires,
    };
  }
  async function checkPublisher(login, access) {
    if (!config.mode && !Object.values(destinations).some(d=>d.source===config.source)) {
      if (login.toLowerCase() !== config.admin.toLowerCase())
        throw new Error("Only the configured administrator can publish.");
      return;
    }
    const data = await call("/repos/" + config.hosting + "/contents/publisher.json?ref=main", {
      access,
      raw: true,
    });
    const { activePublisher } = JSON.parse(data);
    if (
      !/^[a-z0-9-]{1,39}$/i.test(activePublisher ?? "") ||
      login.toLowerCase() !== activePublisher.toLowerCase()
    )
      throw new Error(
        "Only the active publisher can publish. Ask the owner to check publisher.json on the host.",
      );
  }
  async function poll() {
    const p = pending;
    if (!p || now() >= p.expires)
      throw new Error("Sign-in expired or cancelled. Request a new code.");
    if (p.next > now()) return { interval: Math.ceil((p.next - now()) / 1000) };
    p.next = now() + p.interval * 1000;
    const answer = await auth("oauth/access_token", {
      device_code: p.secret,
      grant_type: "urn:ietf:params:oauth:grant-type:device_code",
    });
    if (pending !== p) throw new Error("Sign-in cancelled.");
    if (["authorization_pending", "slow_down"].includes(answer.error)) {
      if (answer.error === "slow_down") p.interval = Math.max(p.interval + 5, answer.interval || 0);
      p.next = now() + p.interval * 1000;
      return { interval: p.interval };
    }
    pending = null;
    const access = answer.access_token;
    if (!access || !(answer.expires_in > 0))
      throw new Error("Sign-in declined or expired. Enable expiring GitHub App tokens.");
    const user = await call("/user", { access });
    await checkPublisher(user.login, access);
    let canDispatch = false;
    for (const name of [config.source, config.hosting]) {
      const target = await call(`/repos/${name}`, { access });
      if (
        target.full_name.toLowerCase() !== name.toLowerCase() ||
        !target.permissions?.pull ||
        (name === config.source && !target.permissions.push)
      )
        throw new Error("Check the GitHub App installation on both repositories.");
      if (name === config.hosting) canDispatch = target.permissions.push;
    }
    if (generation !== p.id) throw new Error("Sign-in cancelled.");
    session = {
      canDispatch,
      login: user.login,
      token: access,
      expires: now() + answer.expires_in * 1000,
    };
    return { login: user.login };
  }
  const get = (path, options) => call(repo + path, options);
  const post = (path, body) => get(path, { method: "POST", body });
  async function head() {
    if (config.mode) await checkPublisher(identity());
    const branch = await get("/branches/main");
    if (!branch.protected)
      throw new Error("Protect main and require the validate job before publishing.");
    return branch.commit.sha;
  }
  const read = (path, sha) => get(`/contents/${path}?ref=${sha}`, { optional: true, raw: true });
  async function submit(job, files, save) {
    const branch = `publish/${job.id}`;
    const ref = await get(`/git/ref/heads/${branch}`, { optional: true });
    if (ref && ref.object.sha !== job.commit)
      throw new Error("Unexpected publication branch head. Review before retrying.");
    if (!ref) {
      if (!job.commit) {
        const parent = await get(`/git/commits/${job.base}`);
        const tree = [];
        job.blobs ??= {};
        for (const [path, data] of files) {
          if (data && !job.blobs[path]) {
            job.blobs[path] = (
              await post("/git/blobs", {
                encoding: "base64",
                content: data.toString("base64"),
              })
            ).sha;
            await save();
          }
          tree.push({
            path,
            mode: "100644",
            type: "blob",
            sha: data ? job.blobs[path] : null,
          });
        }
        const next = await post("/git/trees", {
          base_tree: parent.tree.sha,
          tree,
        });
        const author = {
          name: identity(),
          email: `${identity()}@users.noreply.github.com`,
          date: job.created,
        };
        const commit = await post("/git/commits", {
          tree: next.sha,
          parents: [job.base],
          message: `Sisunena ${job.action} ${job.resource} (${job.id})`,
          author,
          committer: author,
        });
        job.commit = commit.sha;
        await save();
      }
      await post("/git/refs", { ref: `refs/heads/${branch}`, sha: job.commit });
    }
    const query = encodeURIComponent(`${config.source.split("/")[0]}:${branch}`);
    const prs = await get(`/pulls?state=all&base=main&head=${query}`);
    const pr =
      prs[0] ??
      (await post("/pulls", {
        title: `Sisunena ${job.action} · ${job.resource}`,
        head: branch,
        base: "main",
        body: `Operation ${job.id}`,
      }));
    if (pr.head.sha !== job.commit || pr.base.ref !== "main")
      throw new Error("Unexpected pull request revision.");
    job.pr = pr.number;
    job.link = pr.html_url;
  }
  async function workflow(name, sha, event) {
    const list = await get(
      `/actions/workflows/${name}.yml/runs?event=${event}&head_sha=${sha}&per_page=20`,
    );
    return list.workflow_runs.find(
      (run) =>
        run.head_sha === sha &&
        run.event === event &&
        run.head_repository?.full_name.toLowerCase() === config.source.toLowerCase(),
    );
  }
  async function merge(job) {
    const pr = await get(`/pulls/${job.pr}`);
    if (pr.head.sha !== job.commit || pr.base.ref !== "main") {
      job.failedCheck = true;
      throw new Error("Pull request changed. Review the branch.");
    }
    if (pr.merged) return pr.merge_commit_sha;
    if (pr.state === "closed") {
      job.failedCheck = true;
      throw new Error("Pull request was closed without merging.");
    }
    if ((await head()) !== job.base) {
      job.failedCheck = true;
      throw new Error("Main changed. Close the stale pull request and prepare a new preview.");
    }
    const run = await workflow("validate", job.commit, "pull_request");
    if (run?.status !== "completed") return null;
    job.check = run.html_url;
    const checked =
      run.conclusion === "success" &&
      (await get(`/actions/runs/${run.id}/jobs?filter=latest`)).jobs.some(
        (job) => job.name === "validate" && job.conclusion === "success",
      );
    if (!checked) {
      job.failedCheck = true;
      throw new Error("Validation failed. Inspect the checks and rerun or correct the draft.");
    }
    delete job.failedCheck;
    if (pr.mergeable === null) return null;
    if (!pr.mergeable || pr.mergeable_state !== "clean")
      throw new Error("Merge blocked by conflicts or repository rules. Inspect the pull request.");
    const result = await get(`/pulls/${job.pr}/merge`, {
      method: "PUT",
      body: { sha: job.commit, merge_method: "squash" },
    });
    if (!result.merged || !result.sha) throw new Error("Merge was not confirmed.");
    return result.sha;
  }
  async function deploy(job) {
    const run = await workflow("pages", job.merge, "push");
    if (!run) return null;
    job.run = run.html_url;
    if (run.status !== "completed") return null;
    if (run.conclusion !== "success")
      throw new Error("Pages build or handoff failed. Rerun the workflow before retrying.");
    if (!session?.canDispatch) {
      // The host checks for new approved releases independently.
      return config.site;
    }
    const received = await call(
      "/repos/" +
        config.hosting +
        "/actions/workflows/receive.yml/runs?event=repository_dispatch&per_page=50",
    );
    const deployment = received.workflow_runs.find(
      (row) => row.display_title === `Sisunena ${job.merge}` && row.head_branch === "main",
    );
    if (!deployment) {
      // Recheck existing runs before a retry, including after a lost dispatch response.
      if (!job.dispatched || now() - job.dispatched > 180000) {
        if ((await head()) !== job.merge)
          throw new Error("Main changed before deployment. Review the latest build.");
        await call(`/repos/${config.hosting}/dispatches`, {
          method: "POST",
          body: {
            event_type: "sisunena-pages",
            client_payload: { run: run.id, commit: job.merge },
          },
        });
        job.dispatched = now();
      }
      return null;
    }
    job.hostRun = deployment.html_url;
    if (deployment.status !== "completed") return null;
    if (deployment.conclusion !== "success")
      throw new Error("Hosting deployment failed. Inspect the hosting run and retry.");
    return config.site;
  }
  async function newer(base, sha) {
    if (!/^[a-f0-9]{40}$/.test(sha)) return false;
    return (await get(`/compare/${base}...${sha}?per_page=1`)).status === "ahead";
  }
  async function catalog() {
    const sha = await head();
    const tree = await get("/git/trees/" + sha + "?recursive=1");
    if (tree.truncated) throw new Error("GitHub returned an incomplete file list.");
    return tree.tree
      .filter(
        (f) =>
          f.type === "blob" &&
          /^content\/resources\/(paper|lesson)\/[a-z0-9-]+\.json$/.test(f.path),
      )
      .map((f) => f.path);
  }
  return {
    identity,
    login,
    poll,
    signOut,
    head,
    read,
    submit,
    merge,
    deploy,
    newer,
    catalog,
  };
}
