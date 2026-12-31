import type { APIContext } from "astro";
import { link, pages } from "../snapshot";

export function GET({ site }: APIContext) {
  const urls = ["/", ...pages.map(({ lang, section, id }) => link(lang, section, id))];
  const xml = urls.map((path) => `<url><loc>${new URL(path, site).href}</loc></url>`).join("\n");
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      xml +
      "</urlset>",
    {
      headers: { "Content-Type": "application/xml" },
    },
  );
}
