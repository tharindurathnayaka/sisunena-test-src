import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { once } from "node:events";
import { workspace, project } from "./workspace.mjs";
import { renderPreview } from "./preview.mjs";
import { releases } from "./releases.mjs";

const assets = new Map([
  [
    "/font.woff2",
    [
      "node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
      "font/woff2",
    ],
  ],
  ["/", ["apps/publisher/index.html", "text/html"]],
  ["/editor.mjs", ["apps/publisher/editor.mjs", "text/javascript"]],
  ["/release-ui.mjs", ["apps/publisher/release-ui.mjs", "text/javascript"]],
  ["/release.css", ["apps/publisher/release.css", "text/css"]],
  ["/model.mjs", ["apps/publisher/model.mjs", "text/javascript"]],
  ["/editor.css", ["apps/publisher/editor.css", "text/css"]],
  ["/logo.jpeg", ["referaces/logo.jpeg", "image/jpeg"]],
]);

async function body(req, max) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > max) throw new Error("File or draft is too large.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export async function start({ storage, port = 4378 } = {}) {
  const store = await workspace(storage);
  const publisher = await releases(store);
  let busy = false,
    preview,
    origin;
  const server = createServer(async (req, res) => {
    const send = (status, data, type = "application/json") => {
      res.writeHead(status, {
        "Content-Type": type,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy":
          "default-src 'self'; img-src 'self' blob:; frame-src http://127.0.0.1:*; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
        "Referrer-Policy": "no-referrer",
      });
      res.end(type === "application/json" ? JSON.stringify(data) : data);
    };
    try {
      if (`http://${req.headers.host}` !== origin)
        return send(403, { error: "Local connections only." });
      if (req.method === "GET" && assets.has(req.url)) {
        const [path, type] = assets.get(req.url);
        return send(200, await readFile(join(project, path)), type);
      }
      if (
        req.method !== "POST" ||
        req.headers.origin !== origin ||
        req.headers["x-sisunena"] !== "editor"
      )
        return send(403, { error: "Use the local admin window." });
      if (req.url === "/poster" || req.url === "/pdf") {
        const kind = req.url.slice(1);
        return send(
          200,
          await store.upload(await body(req, kind === "pdf" ? 5_000_000 : 5242880), kind),
        );
      }
      const draft = JSON.parse(await body(req, 256000));
      if (req.url.startsWith("/release/")) {
        const action = req.url.slice("/release/".length);
        if (busy && (action === "step" || action === "submit"))
          throw new Error("Finish preparing the preview first.");
        if (action !== "step") return send(200, await publisher.command(action, draft));
        busy = true;
        try {
          return send(200, await publisher.command(action, draft));
        } finally {
          busy = false;
        }
      }
      switch (req.url) {
        case "/init":
          return send(200, await store.init());
        case "/drafts":
          return send(200, await store.drafts());
        case "/restore":
          return send(200, await store.restore(draft.key));
        case "/save":
          return send(200, await store.save(draft));
        case "/thumbnail": {
          const { default: sharp } = await import("sharp");
          const image = await sharp(await store.blob(draft.token), { limitInputPixels: 24_000_000 })
            .autoOrient()
            .resize({ width: 540 })
            .webp()
            .toBuffer();
          return send(200, image, "image/webp");
        }
        case "/check":
          return send(200, (await store.inspect(draft)).report);
        case "/prepare": {
          if (busy) return send(409, { error: "Another preview is being prepared." });
          busy = true;
          try {
            const result = await store.prepare(draft);
            const next = await renderPreview(store, result);
            preview?.server.close();
            preview = next;
            const release = await publisher.bind(result, draft);
            return send(200, { ...result, release, preview: next.root });
          } finally {
            busy = false;
          }
        }
        default:
          return send(404, { error: "Unknown editor action." });
      }
    } catch (error) {
      send(400, { error: error.message });
    }
  });
  server.on("close", () => {
    preview?.server.close();
    publisher.close();
  });
  server.listen(port, "127.0.0.1");
  try {
    await once(server, "listening");
  } catch (error) {
    publisher.close();
    throw error;
  }
  origin = `http://127.0.0.1:${server.address().port}`;
  return { server, origin };
}
