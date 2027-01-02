import sharp from "sharp";
import logo from "../../referaces/logo.jpeg?inline";

// Only the pictorial part of the original logo stays legible at tab sizes.
export async function brandIcon(size: number) {
  const edge = size <= 32 ? size : Math.round(size * 0.91);
  const source = Buffer.from(logo.split(",")[1], "base64");
  const emblem = await sharp(source)
    .extract({ left: 84, top: 63, width: 704, height: 534 })
    .resize(edge)
    .png()
    .toBuffer();
  const png = await sharp({
    create: { width: size, height: size, channels: 3, background: "white" },
  })
    .composite([{ input: emblem, gravity: "centre" }])
    .png()
    .toBuffer();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
}
