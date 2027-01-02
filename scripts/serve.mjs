import { once } from "node:events";
import { readFile, readdir } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join } from "node:path";

const mime = {
  ".html": "text/html; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
  ".webp": "image/webp",
  ".js": "text/javascript",
  ".json": "application/json",
  ".xml": "application/xml",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
};

export async function serve(dir, base, port = 0) {
  const files = new Set((await readdir(dir, { recursive: true })).map((f) => f.replaceAll("\\", "/")));
  const server = createServer(async (req, res) => {
    const pathname = new URL(req.url, "http://localhost").pathname;
    const path = pathname.slice(base.length) + (pathname.endsWith("/") ? "index.html" : "");
    const found = pathname.startsWith(base) && files.has(path) && extname(path);
    const file = found ? path : "404.html";
    try {
      const data = await readFile(join(dir, file));
      res.writeHead(found ? 200 : 404, {
        "Content-Type": mime[extname(file)] ?? "application/octet-stream",
        "Cache-Control": "no-store",
      });
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  server.listen(port, "127.0.0.1");
  await once(server, "listening");
  const root = `http://127.0.0.1:${server.address().port}${base}`;
  return { server, root };
}
