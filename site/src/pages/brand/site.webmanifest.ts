import { base } from "../../i18n";

export function GET() {
  return new Response(
    JSON.stringify({
      name: "Sisunena",
      short_name: "Sisunena",
      start_url: base,
      scope: base,
      display: "browser",
      background_color: "#ffffff",
      theme_color: "#102746",
      icons: [192, 512].map((size) => ({
        src: `${base}brand/${size}.png`,
        sizes: `${size}x${size}`,
        type: "image/png",
      })),
    }),
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
