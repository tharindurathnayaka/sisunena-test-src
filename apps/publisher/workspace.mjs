import { randomUUID, createHash } from "node:crypto";
import { mkdir, readFile, writeFile, rename, readdir, lstat } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument, PDFDict, PDFName } from "pdf-lib";
import sharp from "sharp";
import { provincialLevel, subjectsFor, subjects, provinces } from "@sisunena/catalog";
import { loadCatalog } from "@sisunena/catalog/loader";
import { validateRecords } from "@sisunena/catalog/validation";
import { colomboDay } from "../../directory/src/calendar.ts";
import { commercial, isPaper, types, nameOf, videoCode } from "./model.mjs";
import repositories from "./repositories.json" with { type: "json" };

export const project = fileURLToPath(new URL("../../", import.meta.url));
export const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const json = (obj) => `${JSON.stringify(obj, null, 2)}\n`;
const translations = (data) =>
  Object.fromEntries(
    Object.entries(data)
      .filter(([, value]) => value.trim())
      .map(([key, value]) => [key, value.trim()]),
  );
const list = (text) =>
  text
    ?.split(",")
    .map((x) => x.trim())
    .filter(Boolean) ?? [];
const windowsName = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

function requireValue(ok, message) {
  if (!ok) throw new Error(message);
}

async function normalFile(path) {
  const stats = await lstat(path);
  requireValue(stats.isFile() && stats.nlink === 1, "Choose a regular local file.");
  return readFile(path);
}

async function checkPDF(bytes) {
  requireValue(
    bytes.length <= 5_000_000,
    "Website PDFs must be 5 MB or smaller. Choose a verified Drive link instead.",
  );
  requireValue(
    bytes.subarray(0, 5).toString() === "%PDF-" && bytes.subarray(-1024).includes("%%EOF"),
    "Choose a valid PDF file.",
  );
  try {
    const doc = await PDFDocument.load(bytes, { throwOnInvalidObject: true, updateMetadata: false });
    if (!doc.getPageCount()) throw new Error();
    for (const [, obj] of doc.context.enumerateIndirectObjects()) {
      if (!(obj instanceof PDFDict)) continue;
      const action = obj.get(PDFName.of("S"))?.toString();
      if (
        ["/JavaScript", "/Launch", "/SubmitForm"].includes(action) ||
        ["OpenAction", "EmbeddedFiles", "JS", "AA"].some((key) => obj.has(PDFName.of(key)))
      )
        throw new Error();
    }
  } catch {
    throw new Error("Use a readable, unencrypted PDF without active content or embedded files.");
  }
}

export async function workspace(storage = join(project, "private/publisher"), root = project) {
  const file = (...parts) => join(storage, ...parts);
  for (const dir of ["drafts", "blobs", "prepared", "previews"]) {
    await mkdir(file(dir), { recursive: true });
    requireValue((await lstat(file(dir))).isDirectory(), "Local storage must use regular folders.");
  }
  async function upload(bytes, kind) {
    let ext = "pdf";
    if (kind === "poster") {
      const image = sharp(bytes, { limitInputPixels: 24_000_000 });
      const meta = await image.metadata();
      requireValue(
        bytes.length <= 5 * 1024 * 1024 &&
          ["jpeg", "png", "webp"].includes(meta.format) &&
          (meta.pages ?? 1) === 1,
        "Choose a single JPEG, PNG or WebP up to 5 MiB.",
      );
      await image.clone().resize(1, 1).toBuffer();
      ext = meta.format === "jpeg" ? "jpg" : meta.format;
    } else await checkPDF(bytes);
    const token = hash(bytes);
    await writeFile(file("blobs", token), bytes, { flag: "wx" }).catch((error) => {
      if (error.code !== "EEXIST") throw error;
    });
    return { token, ext, size: bytes.length };
  }
  async function blob(token) {
    requireValue(typeof token === "string" && /^[a-f0-9]{64}$/.test(token), "Choose a file first.");
    const bytes = await normalFile(file("blobs", token));
    requireValue(hash(bytes) === token, "Staged file changed. Select it again.");
    return bytes;
  }
  function draftPath(key) {
    requireValue(typeof key === "string" && uuid.test(key), "Invalid draft key.");
    return file("drafts", `${key}.json`);
  }
  async function restore(key) {
    return JSON.parse(await normalFile(draftPath(key)));
  }
  async function save(draft) {
    requireValue(
      Object.hasOwn(types, draft.type) && draft.data?.title && Array.isArray(draft.assets),
      "Invalid draft.",
    );
    const path = draftPath(draft.key);
    const temp = `${path}.${randomUUID()}`;
    await writeFile(temp, json({ ...draft, saved: new Date().toISOString() }), { flag: "wx" });
    await rename(temp, path);
    return { key: draft.key };
  }
  async function drafts() {
    const rows = [];
    for (const name of await readdir(file("drafts"))) {
      if (!name.endsWith(".json") || !uuid.test(name.slice(0, -5))) continue;
      const draft = await restore(name.slice(0, -5));
      rows.push({
        key: draft.key,
        type: draft.type,
        title: nameOf(draft),
        saved: draft.saved,
        id: draft.data.id,
        year: draft.data.year,
      });
    }
    return rows.sort((a, b) => b.saved.localeCompare(a.saved));
  }
  let ownsRecord = () => false;
  async function existing(draft, id) {
    const { records: catalog } = await loadCatalog("resources", root);
    const records =
      draft && ownsRecord(draft.key, id) ? catalog.filter((row) => row.id !== id) : catalog;
    const hashes = new Set();
    let used = 0;
    for (const row of records)
      for (const a of row.assets)
        if (a.source.provider === "site") {
          const bytes = await normalFile(join(root, "site/public", a.source.path));
          hashes.add(hash(bytes));
          used += bytes.length;
        }
    return { records, hashes, used };
  }
  async function init() {
    const groups = ["grade5", "ol", "al", 6, 7, 8, 9, 10, 11, 12, 13];
    const { used } = await existing();
    return {
      repositories,
      today: colomboDay(),
      drafts: await drafts(),
      used,
      provinces: [...provinces.values()],
      subjects: {
        ...Object.fromEntries(groups.map((group) => [group, subjectsFor(group)])),
        general: [...subjects.values()],
      },
    };
  }

  async function inspect(draft) {
    const { data: d, type } = draft;
    const ad = commercial(type),
      provincial = type === "provincial";
    requireValue(Object.hasOwn(types, type), "Select a content type.");
    const id = d.id.trim();
    const errors = [],
      files = new Map();
    const kind = ad ? type : isPaper(type) ? "paper" : "lesson";
    const catalog = ad ? "listings" : "resources";
    const metadata = ad ? `content/listings/${id}.json` : `content/resources/${kind}/${id}.json`;
    const record = { version: ad ? 1 : 2, id, kind, title: translations(d.title), subject: d.subject };
    if (windowsName.test(id) || id.startsWith("sample-"))
      errors.push("Choose a permanent, non-reserved ID.");
    const { records, hashes, used } = ad
      ? { records: (await loadCatalog("listings", root)).records, used: 0 }
      : await existing(draft, id);
    let pdfBytes = 0;
    if (ad) {
      Object.assign(record, {
        audience: d.level,
        medium: d.languages,
        mode: d.mode,
        summary: translations(d.summary),
        schedule: translations(d.schedule),
        startsOn: d.startsOn,
        endsOn: d.endsOn,
      });
      if (d.mode !== "online") record.area = translations(d.area);
      if (d.feeLkr?.trim()) Object.assign(record, { feeLkr: Number(d.feeLkr), feePeriod: d.feePeriod });
      if (!draft.banner) errors.push("Add a reviewed customer poster.");
      else {
        const bytes = await blob(draft.banner.token);
        const info = await upload(bytes, "poster");
        record.banner = `poster.${info.ext}`;
        files.set(`content/banners/${id}/${record.banner}`, bytes);
      }
    } else {
      const grade = Number(d.grade);
      Object.assign(record, {
        level: provincial ? provincialLevel(grade) : d.level,
        medium: d.medium,
        credit: d.credit?.trim(),
        updated: d.updated,
        assets: [],
      });
      for (const field of ["aliases", "related"])
        if (list(d[field]).length) record[field] = list(d[field]);
      if (isPaper(type)) {
        record.series = type;
        if (d.year) record.year = Number(d.year);
        else errors.push("Enter the official exam year.");
        if (d.heldYear) record.heldYear = Number(d.heldYear);
        if (provincial) Object.assign(record, { grade, term: Number(d.term), province: d.province });
      } else {
        record.topic = d.topic?.trim();
        const summary = translations(d.summary);
        if (Object.keys(summary).length) record.summary = summary;
      }
      for (const [index, a] of draft.assets.entries()) {
        const label = `File ${index + 1}`;
        const key = a.part ? `${a.role}-${a.part}` : a.role;
        const item = { role: a.role, key };
        if (a.part) item.part = a.part;
        const s = a.source;
        if (s.provider === "site") {
          const path = `files/${id}/${key}.pdf`;
          item.source = { provider: "site", path };
          if (!s.file) errors.push(`${label} — Choose a website PDF.`);
          else {
            const bytes = await blob(s.file.token);
            await checkPDF(bytes);
            if (hashes.has(s.file.token))
              errors.push(`${label} — This PDF is already in the catalog or draft.`);
            hashes.add(s.file.token);
            pdfBytes += bytes.length;
            item.bytes = bytes.length;
            files.set(`site/public/${path}`, bytes);
          }
        } else {
          if (!s.checked)
            errors.push(`${label} — Verify public access signed out, including any download link.`);
          if (s.provider === "drive") {
            item.source = { provider: "drive", url: s.url.trim() };
            if (s.download?.trim()) item.source.webContentLink = s.download.trim();
          } else if (s.provider === "youtube") {
            item.source = { provider: "youtube", videoId: videoCode(s.video) };
            if (!item.source.videoId) errors.push(`${label} — Paste a valid YouTube URL or video ID.`);
          } else errors.push(`${label} — Choose one location.`);
        }
        record.assets.push(item);
      }
      if (pdfBytes + used > 200_000_000)
        errors.push("Website PDF budget exceeded. Choose Drive for one or more files.");
    }
    const clean = JSON.parse(JSON.stringify(record));
    if (/EXAMPLE_ONLY_|EXAMPLE0001|Illustration only/.test(JSON.stringify(clean)))
      errors.push("Remove placeholder values.");
    const checked = validateRecords(catalog, [
      ...records.map((data) => ({ data, file: data.id })),
      { data: clean, file: metadata },
    ]);
    for (const issue of checked.issues) {
      const path = issue.field;
      const friendly = {
        "/id": "Use an ID with lowercase letters, digits and single hyphens, starting with a letter.",
        "/year": d.year
          ? "Use an official year from 1900 through 2099."
          : "Enter the official exam year.",
        "/heldYear": "Enter a sitting year from 1900 through 2099.",
        "/credit": "Enter the source or attribution.",
        "/subject": "Select an available subject.",
        "/province": "Choose a province.",
        "/topic": "Enter a topic code in lowercase letters, numbers and hyphens.",
        "/banner": "Add a reviewed customer poster.",
        "/startsOn": "Choose the placement start date.",
        "/endsOn": "Choose an end date on or after the start.",
      };
      if (path === "/id" && issue.message.startsWith("Already used")) errors.push(issue.message);
      else if (path.startsWith("/assets/")) {
        const [, , i, ...rest] = path.split("/");
        errors.push(`File ${Number(i) + 1} · ${rest.join(" / ")} — ${issue.message}`);
      } else errors.push(friendly[path] ?? `${path.slice(1).replaceAll("/", " · ")} — ${issue.message}`);
    }
    if (!draft.review) errors.push("Confirm rights, privacy and file review before preparing.");
    const archive =
      isPaper(type) && record.year
        ? `${provincial ? "provinces" : "papers"}/year/${record.year}/`
        : null;
    const path = `${(ad ? (type === "course" ? "courses/" : "classes/") : "r/") + id}/`;
    const report = {
      record: clean,
      metadata,
      archive,
      path,
      pdfBytes,
      used,
      errors: [...new Set(errors)],
      warnings: checked.warnings.map((w) => w.message),
      paths: [metadata, ...files.keys()],
    };
    return { report, files };
  }

  async function prepare(draft) {
    const { report, files } = await inspect(draft);
    requireValue(!report.errors.length, report.errors.join("\n"));
    const key = randomUUID();
    const folder = file("prepared", key, "files");
    files.set(report.metadata, Buffer.from(json(report.record)));
    for (const [name, bytes] of files) {
      const path = join(folder, name);
      await mkdir(join(path, ".."), { recursive: true });
      await writeFile(path, bytes, { flag: "wx" });
    }
    const plan = {
      key,
      repository: repositories.source,
      paths: report.paths,
      pdfBytes: report.pdfBytes,
      target: commercial(draft.type) ? "future-commercial" : "library",
      hashes: Object.fromEntries([...files].map(([name, bytes]) => [name, hash(bytes)])),
    };
    await writeFile(file("prepared", key, "plan.json"), json(plan));
    return { ...report, key, folder };
  }
  return {
    init,
    drafts,
    save,
    restore,
    upload,
    blob,
    inspect,
    prepare,
    storage,
    root,
    setOwnership(check) {
      ownsRecord = check;
    },
  };
}
