import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

async function readPoster(root, row) {
  const base = join(root, "content", "banners");
  const folder = join(base, row.id);
  const path = join(folder, row.banner);
  const message = `content/banners/${row.id}/${row.banner}`;
  try {
    const file = await lstat(path);
    if (
      !(await lstat(base)).isDirectory() ||
      !(await lstat(folder)).isDirectory() ||
      !file.isFile() ||
      file.size > 5 * 1024 * 1024
    )
      throw new Error("Use a regular image up to 5 MiB.");
    const bytes = await readFile(path);
    const image = sharp(bytes, { limitInputPixels: 24_000_000, failOn: "warning" });
    const meta = await image.metadata();
    if (
      meta.format !== row.banner.split(".")[1].replace(/^jpg$/, "jpeg") ||
      (meta.pages ?? 1) !== 1 ||
      !["jpeg", "png", "webp"].includes(meta.format)
    ) {
      throw new Error("Use a single JPEG, PNG or WebP matching the filename.");
    }
    const hash = createHash("sha256").update(bytes).digest("hex");
    return { hash, image };
  } catch (error) {
    throw new Error(`${message} — ${error.message}`);
  }
}

export async function withBanners(root, records) {
  const checked = [];
  for (const row of records) {
    const { hash, image } = await readPoster(root, row);
    await image.clone().resize(1, 1).toBuffer();
    checked.push({ ...row, bannerHash: hash });
  }
  return checked;
}

export async function exportBanners(root, output, listings) {
  if (!listings.length) return;
  const folder = join(output, "banners");
  await mkdir(folder, { recursive: true });
  for (const row of listings) {
    const { hash, image } = await readPoster(root, row);
    if (hash !== row.bannerHash)
      throw new Error(`Poster changed during build for ${row.id}. Review again.`);
    const name = `${row.id}-${hash.slice(0, 16)}`;
    for (const [suffix, width] of [
      ["-card", 540],
      ["", 1400],
    ]) {
      const data = await image
        .clone()
        .autoOrient()
        .resize({ width, height: width * 2, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 88 })
        .toBuffer();
      await writeFile(join(folder, `${name}${suffix}.webp`), data);
    }
  }
}
