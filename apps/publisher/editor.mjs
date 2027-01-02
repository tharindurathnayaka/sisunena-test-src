import {
  types,
  levels,
  media,
  roles,
  blank,
  blankSource,
  asset,
  commercial,
  isPaper,
  nameOf,
  videoCode,
} from "./model.mjs";
import { releaseControls } from "./release-ui.mjs";

const $ = (selector) => document.querySelector(selector);
const esc = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const bytes = (n) => `${n.toLocaleString("en-US")} bytes`;
let config,
  draft,
  language = "en",
  dirty = false,
  revision = 0,
  checkTimer,
  saveTimer,
  posterUrl = "",
  busy = false;
let write = Promise.resolve();
const status = (text) => {
  $("#status").textContent = text;
};
function warn(message = "") {
  $("#alert").textContent = message;
  $("#alert").hidden = !message;
  if (message) $("#alert").scrollIntoView({ block: "nearest" });
}
async function api(route, body = {}) {
  const response = await fetch(`/${route}`, {
    method: "POST",
    headers: { "X-Sisunena": "editor" },
    body: body instanceof File ? body : JSON.stringify(body),
  });
  if (!response.ok) throw new Error((await response.json()).error);
  return route === "thumbnail" ? response.blob() : response.json();
}
function get(path) {
  return path.split(".").reduce((item, key) => item?.[key], draft);
}
function put(path, value) {
  const keys = path.split(".");
  const key = keys.pop();
  keys.reduce((item, k) => item[k], draft)[key] = value;
}
function field(path, label, placeholder = "", type = "text", wide = false) {
  return (
    '<label class="field ' +
    (wide ? "wide" : "") +
    '">' +
    label +
    '<input data-field="' +
    path +
    '" type="' +
    type +
    '" placeholder="' +
    esc(placeholder) +
    '" value="' +
    esc(get(path)) +
    '"></label>'
  );
}
function area(path, label) {
  return (
    '<label class="field wide">' +
    label +
    '<textarea data-field="' +
    path +
    '">' +
    esc(get(path)) +
    "</textarea></label>"
  );
}
function select(path, label, options, first = "") {
  const entries = Array.isArray(options)
    ? options.map((item) => [item.id, item.en])
    : Object.entries(options);
  if (first) entries.unshift(["", first]);
  return (
    '<label class="field">' +
    label +
    '<select data-field="' +
    path +
    '">' +
    entries
      .map(
        ([key, value]) =>
          '<option value="' +
          esc(key) +
          '" ' +
          (get(path) === key ? "selected" : "") +
          ">" +
          esc(value) +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
function check(path, label) {
  return (
    '<label class="check wide"><input type="checkbox" data-field="' +
    path +
    '" ' +
    (get(path) ? "checked" : "") +
    ">" +
    label +
    "</label>"
  );
}
function drop(target, file) {
  const poster = target === "poster";
  return (
    '<label class="drop wide" data-drop="' +
    target +
    '"><input type="file" aria-label="' +
    (poster ? "Choose poster" : "Choose PDF") +
    '" accept="' +
    (poster ? ".jpg,.jpeg,.png,.webp" : ".pdf") +
    '" ' +
    (poster ? "" : "multiple") +
    ">" +
    (file
      ? `${esc(file.name)} · ${bytes(file.size)}`
      : poster
        ? "Drop a customer poster or browse"
        : "Drop PDF files or browse") +
    "<small>" +
    (file
      ? "Click to replace"
      : poster
        ? "JPEG, PNG or WebP · Up to 5 MiB"
        : "Website storage · Up to 5 MB per file") +
    "</small></label>"
  );
}
const heading = (num, title) => `<h2><i>${num}</i>${title}</h2>`;
function panel(number, title, body) {
  return (
    '<section class="panel">' +
    heading(number, title) +
    '<div class="fields">' +
    body +
    "</div></section>"
  );
}
function assets() {
  const paper = isPaper(draft.type);
  const available = Object.fromEntries(
    (paper
      ? ["questions", "solutions", "scheme"]
      : ["notes", "video", "practice", "transcript"]
    ).map((k) => [k, roles[k]]),
  );
  return (
    '<section class="panel">' +
    heading(3, "Files & locations") +
    '<p class="muted">Choose one location per file. Drive is recommended for PDFs.</p>' +
    draft.assets
      .map(({ source: s, role }, i) => {
        const p = `assets.${i}.`;
        const video = role === "video";
        return (
          '<div class="asset"><div class="row"><b>File ' +
          (i + 1) +
          '</b><button class="text" data-remove="' +
          i +
          '">Remove</button></div><div class="fields">' +
          select(`${p}role`, "File role", available) +
          field(`${p}part`, "Part or version (optional)", "e.g. part-1") +
          select(
            `${p}source.provider`,
            "Location",
            video ? { youtube: "YouTube" } : { drive: "Google Drive", site: "Website" },
          ) +
          (video
            ? field(`${p}source.video`, "Video URL or ID", "YouTube link")
            : s.provider === "site"
              ? drop(i, s.file)
              : field(
                  `${p}source.url`,
                  "Drive viewer link",
                  "https://drive.google.com/file/d/…/view",
                ) +
                field(
                  `${p}source.download`,
                  "Verified Drive download link (optional)",
                  "webContentLink returned by Drive",
                  "url",
                  true,
                )) +
          (s.provider === "site"
            ? ""
            : check(
                `${p}source.checked`,
                video
                  ? "I checked that this video opens signed out."
                  : "I tested the viewer and any download link signed out.",
              )) +
          "</div>" +
          (video
            ? ""
            : `<details class="compare"><summary>Compare Website and Drive</summary><div data-compare="${i}"></div></details>`) +
          "</div>"
        );
      })
      .join("") +
    '<button id="add" ' +
    (draft.assets.length >= 12 ? "disabled" : "") +
    ">＋ Add file</button></section>"
  );
}
function draw() {
  const { type, data: d } = draft;
  const ad = commercial(type),
    prov = type === "provincial",
    paper = isPaper(type);
  const group = prov ? d.grade : d.level;
  const allowed = config.subjects[group];
  if (!allowed.some((row) => row.id === d.subject)) d.subject = "";
  const lang = ad ? ["en", "si"] : ["en", "si", "ta"];
  $("#heading").textContent = d.id || draft.saved ? "Edit draft" : "New draft";
  $("#types").innerHTML = Object.entries(types)
    .map(
      ([key, label]) =>
        `<button data-type="${key}" aria-pressed="${key === type}">${label}</button>`,
    )
    .join("");
  const classification =
    (prov
      ? select(
          "data.grade",
          "Grade",
          Object.fromEntries(
            Array.from({ length: 8 }, (_, i) => [String(i + 6), `Grade ${i + 6}`]),
          ),
        ) +
        '<label class="field">Exam group<input disabled value="' +
        (+d.grade > 11 ? "A/L" : "O/L") +
        ' · Automatic"></label>' +
        select("data.province", "Province", config.provinces, "Select province") +
        select("data.term", "Term", { 1: "Term 1", 2: "Term 2", 3: "Term 3" })
      : select(
          "data.level",
          "Level",
          type === "course" ? { ...levels, general: "General" } : levels,
        )) +
    select("data.subject", "Subject", allowed, "Select subject") +
    (ad
      ? select("data.mode", "Delivery", {
          online: "Online",
          "in-person": "In person",
          hybrid: "Hybrid",
        })
      : select("data.medium", "Study medium", prov ? { si: "Sinhala", en: "English" } : media)) +
    (paper
      ? field("data.year", "Official exam year", "YYYY", "number") +
        field("data.heldYear", "Sitting year (optional)", "YYYY", "number")
      : "") +
    (ad
      ? '<div class="wide"><span class="label">Teaching media</span><div class="inline">' +
        Object.entries(media)
          .map(
            ([k, v]) =>
              '<label class="check"><input type="checkbox" data-medium="' +
              k +
              '" ' +
              (d.languages.includes(k) ? "checked" : "") +
              ">" +
              v +
              "</label>",
          )
          .join("") +
        "</div></div>"
      : "");
  const titles =
    field("data.id", "Permanent ID", "e.g. ol-maths-2025-si", "text", ad) +
    (ad ? "" : field("data.updated", "Updated", "", "date")) +
    lang
      .map((k) =>
        field(
          `data.title.${k}`,
          `${media[k]} title${ad || k === d.medium ? " *" : ""}`,
          "",
          "text",
          true,
        ),
      )
      .join("") +
    (ad ? "" : field("data.credit", "Source or attribution", "Original source", "text", true)) +
    (type === "lesson" ? field("data.topic", "Topic code", "e.g. motion", "text", true) : "") +
    (ad || type === "lesson"
      ? lang.map((k) => area(`data.summary.${k}`, `${media[k]} description`)).join("")
      : "") +
    (ad
      ? ""
      : field("data.aliases", "Search aliases (optional)", "Comma separated") +
        field("data.related", "Related IDs (optional)", "Comma separated"));
  const adFields = ad
    ? panel(
        3,
        "Placement & poster",
        field("data.startsOn", "Starts on", "", "date") +
          field("data.endsOn", "Ends on", "", "date") +
          lang.map((k) => field(`data.schedule.${k}`, `${media[k]} schedule`)).join("") +
          (d.mode === "online"
            ? ""
            : lang.map((k) => field(`data.area.${k}`, `${media[k]} location`)).join("")) +
          field("data.feeLkr", "Student fee in LKR (optional)", "e.g. 1500", "number") +
          select("data.feePeriod", "Fee period", {
            month: "Monthly",
            session: "Per session",
            course: "Full course",
          }) +
          drop("poster", draft.banner) +
          '<p class="muted wide">Future commercial host only. Check for names, phone numbers, links and QR codes in the artwork. No teacher or payment details.</p>',
      )
    : "";
  $("#fields").innerHTML =
    panel(1, ad ? "Listing details" : paper ? "Exam details" : "Lesson details", classification) +
    panel(2, "Catalog information", titles) +
    (ad ? adFields : assets()) +
    panel(
      4,
      "Review",
      check(
        "review",
        ad
          ? "I checked both languages, poster rights, dates and privacy. No direct customer contacts appear."
          : "I checked usage rights, public wording, file safety, personal details and scan quality.",
      ),
    );
}
function listDrafts() {
  const q = $("#search").value.trim().toLowerCase();
  const matches = config.drafts.filter((d) =>
    [d.title, d.id, d.year, types[d.type]].join(" ").toLowerCase().includes(q),
  );
  $("#count").textContent = config.drafts.length;
  $("#drafts").innerHTML =
    matches
      .map(
        (row) =>
          '<button data-key="' +
          esc(row.key) +
          '" aria-current="' +
          (draft.key === row.key) +
          '">' +
          esc(row.title) +
          "<small>" +
          types[row.type] +
          (row.year ? ` · ${esc(row.year)}` : "") +
          "</small></button>",
      )
      .join("") ||
    `<p class="muted">${q ? "No matching drafts" : "Your saved drafts will appear here."}</p>`;
}
function card() {
  const { data: d, type } = draft;
  const ad = commercial(type),
    si = language === "si";
  const level = type === "provincial" ? (+d.grade > 11 ? "al" : "ol") : d.level;
  const subject = config.subjects[type === "provincial" ? d.grade : level].find(
    (s) => s.id === d.subject,
  );
  const title = d.title[language] || d.title[d.medium] || nameOf(draft);
  const line = [
    d.year && isPaper(type) ? d.year : "",
    type === "provincial" ? `Grade ${d.grade}` : "",
    subject?.[language],
    ad ? d.languages.map((k) => media[k]).join(", ") : media[d.medium],
  ]
    .filter(Boolean)
    .join(" · ");
  const rolesSi = {
    questions: "ප්‍රශ්න පත්‍රය",
    solutions: "විසඳුම්",
    scheme: "ලකුණු දීමේ පටිපාටිය",
    notes: "සටහන්",
    practice: "අභ්‍යාස",
    video: "වීඩියෝව",
    transcript: "පිටපත",
  };
  $("#card").innerHTML =
    '<div class="mock">' +
    (posterUrl ? `<img src="${posterUrl}" alt="Staged poster">` : "") +
    '<span class="tag">' +
    esc(levels[level] ?? "General") +
    " · " +
    types[type] +
    "</span><h3>" +
    esc(title) +
    "</h3><p>" +
    esc(line) +
    "</p>" +
    (ad || type === "lesson" ? `<p>${esc(d.summary[language])}</p>` : "") +
    (ad
      ? "<p>" +
        esc(
          [
            d.schedule[language],
            d.mode !== "online" ? d.area[language] : "",
            d.feeLkr ? `LKR ${d.feeLkr}` : "",
          ]
            .filter(Boolean)
            .join(" · "),
        ) +
        "</p>"
      : "") +
    "</div>" +
    draft.assets
      .map((a) => {
        const s = a.source;
        const text =
          s.provider === "drive"
            ? !s.url
              ? "Add a Drive viewer link"
              : s.download
                ? si
                  ? "Drive වෙතින් බාගන්න"
                  : "Open in Drive · Download"
                : si
                  ? "Drive තුළ විවෘත කර බාගන්න"
                  : "Open in Drive · Download in Drive"
            : s.provider === "site"
              ? s.file
                ? si
                  ? "PDF විවෘත කරන්න · බාගන්න"
                  : "Open PDF · Download"
                : "Select a PDF"
              : videoCode(s.video)
                ? "Watch on YouTube"
                : "Add YouTube link";
        return (
          '<div class="linkrow"><strong>' +
          esc((si ? rolesSi : roles)[a.role]) +
          " " +
          esc(a.part) +
          "</strong><span>" +
          text +
          "</span></div>"
        );
      })
      .join("");
}
function compareLocations(report) {
  for (const box of document.querySelectorAll("[data-compare]")) {
    const file = report.record.assets[Number(box.dataset.compare)];
    const onSite = file.source.provider === "site";
    const otherBytes = report.pdfBytes - (file.bytes ?? 0);
    const path = report.record.id
      ? `site/public/files/${report.record.id}/${file.key}.pdf`
      : "Enter a permanent ID to see the path.";
    const selected = '<span class="tag">Selected</span>';
    const siteTotal = file.bytes
      ? bytes(otherBytes + file.bytes)
      : `${bytes(otherBytes)} + this PDF`;
    box.innerHTML = `<div class="compare-grid">
      <section class="${onSite ? "current" : ""}">
        <strong>Website</strong> ${onSite ? selected : ""}
        <p>JSON and the PDF. Students download directly from Sisunena.</p>
        <code>${esc(path)}</code>
        <p>Draft PDF total</p><b>${siteTotal}</b>
      </section>
      <section class="${onSite ? "" : "current"}">
        <strong>Google Drive</strong> ${onSite ? "" : selected}
        <p>Only the link goes into JSON. Students can download in Drive or use a verified download link.</p>
        <p>Draft PDF total</p><b>${bytes(otherBytes)}</b>
      </section>
    </div>
    <p>Other files stay unchanged. Switching location clears this file’s previous selection.</p>`;
  }
}
function update(report) {
  compareLocations(report);
  $("#plan").innerHTML =
    '<p class="muted">' +
    (commercial(draft.type)
      ? "Future commercial site only"
      : "Source repository · " +
        report.paths.length +
        (report.paths.length === 1 ? " file" : " files")) +
    "</p>" +
    (report.record.id
      ? report.paths.map((path) => `<code>${esc(path)}</code>`).join("")
      : "<p>Enter a permanent ID to see exact file paths.</p>") +
    '<p class="row"><span>PDFs to commit</span><strong>' +
    bytes(report.pdfBytes) +
    "</strong></p>" +
    (commercial(draft.type)
      ? ""
      : '<progress max="200000000" value="' +
        (report.used + report.pdfBytes) +
        '"></progress><small>' +
        ((report.used + report.pdfBytes) / 1e6).toFixed(2) +
        " of 200 MB used after change</small>") +
    (report.archive ? `<p>Year archive</p><code>/${language}/${esc(report.archive)}</code>` : "") +
    (report.record.id
      ? `<p>Student URL</p><code>www.sisunena.lk/${language}/${esc(report.path)}</code>`
      : "");
  $("#json").textContent = JSON.stringify(report.record, null, 2);
  const errors = [...report.errors, ...report.warnings];
  if (!dirty && !draft.saved && !draft.data.id) {
    $("#checks").innerHTML =
      '<h2>Before you prepare</h2><p class="muted">Complete each section and review the files. Your work saves on this computer.</p>';
    return;
  }
  const count = report.errors.length;
  const summary = count
    ? `${count} ${count === 1 ? "check" : "checks"} remaining`
    : "Review before preparing";
  $("#checks").innerHTML = errors.length
    ? `<h2>${summary}</h2><ul>${errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>`
    : '<h2 class="ok">Ready to prepare</h2><p class="muted">Nothing will be uploaded.</p>';
}
function refresh() {
  card();
  for (const box of document.querySelectorAll("[data-compare]")) box.textContent = "Calculating…";
  const seq = ++revision;
  clearTimeout(checkTimer);
  $("#checks").textContent = "Checking draft…";
  $("#plan").textContent = "Calculating…";
  $("#json").textContent = "";
  checkTimer = setTimeout(async () => {
    try {
      const result = await api("check", draft);
      if (seq === revision) update(result);
    } catch (e) {
      if (seq === revision) $("#checks").textContent = e.message;
    }
  }, 170);
}
async function save() {
  clearTimeout(saveTimer);
  const copy = structuredClone(draft);
  status("Saving…");
  write = write.catch(() => {}).then(() => api("save", copy));
  await write;
  config.drafts = await api("drafts");
  listDrafts();
  if (draft.key === copy.key && JSON.stringify(draft) === JSON.stringify(copy)) {
    dirty = false;
    status("Saved locally");
    draft.saved = config.drafts.find((item) => item.key === draft.key)?.saved;
    $("#heading").textContent = "Edit draft";
    localStorage.setItem("lastDraft", copy.key);
  }
}
function changed(redraw = false, review = false) {
  warn();
  dirty = true;
  if (!review) {
    draft.review = false;
    const field = $('[data-field="review"]');
    if (field) field.checked = false;
  }
  if (redraw) draw();
  refresh();
  status("Unsaved edits");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => save().catch((e) => warn(e.message)), 850);
}
async function activate(next) {
  if (dirty) await save();
  draft = next;
  warn();
  if (posterUrl) URL.revokeObjectURL(posterUrl);
  posterUrl = "";
  if (draft.banner) {
    try {
      posterUrl = URL.createObjectURL(await api("thumbnail", draft.banner));
    } catch {
      warn("The saved poster could not be loaded. Select it again to prepare this draft.");
      draft.review = false;
    }
  }
  draw();
  listDrafts();
  refresh();
  status(draft.saved ? "Saved locally" : "New draft");
  if (draft.saved) localStorage.setItem("lastDraft", draft.key);
  window.scrollTo(0, 0);
}
function lock(value) {
  busy = value;
  $("main").inert = value;
  $("#save").disabled = value;
  $("#prepare").disabled = value;
}
async function attach(target, files) {
  if (busy || !files.length) return;
  const poster = target === "poster";
  if (poster && files.length !== 1) throw new Error("Select one poster.");
  if (!poster && draft.assets.length + files.length - 1 > 12)
    throw new Error("Use up to 12 files per resource.");
  const staged = [];
  lock(true);
  try {
    for (const item of files) {
      if (!poster && !/\.pdf$/i.test(item.name)) throw new Error("Choose a PDF.");
      if (item.size > (poster ? 5242880 : 5000000))
        throw new Error(
          poster ? "Choose a smaller poster." : "Use Google Drive for a PDF over 5 MB.",
        );
      const file = await api(poster ? "poster" : "pdf", item);
      file.name = item.name;
      if (
        staged.some((f) => f.token === file.token) ||
        draft.assets.some((a, i) => i !== Number(target) && a.source.file?.token === file.token)
      )
        throw new Error("This PDF is already attached.");
      staged.push(file);
    }
    if (poster) {
      const thumb = await api("thumbnail", staged[0]);
      if (posterUrl) URL.revokeObjectURL(posterUrl);
      posterUrl = URL.createObjectURL(thumb);
      draft.banner = staged[0];
    } else {
      draft.assets[Number(target)].source = {
        provider: "site",
        file: staged.shift(),
      };
      for (const file of staged) {
        const next = asset(isPaper(draft.type) ? "solutions" : "practice", "site");
        next.source.file = file;
        draft.assets.push(next);
      }
    }
    changed(true);
  } finally {
    lock(false);
  }
}
function edit(el) {
  if (el.dataset.medium) {
    draft.data.languages = Array.from(
      document.querySelectorAll("[data-medium]:checked"),
      (c) => c.dataset.medium,
    );
    changed();
    return;
  }
  const path = el.dataset.field;
  if (!path) return;
  const value = el.type === "checkbox" ? el.checked : el.value;
  const fields = path.split(".");
  if (path.endsWith(".provider")) draft.assets[fields[1]].source = blankSource(value);
  else {
    if (path.endsWith(".role") && (get(path) === "video") !== (value === "video"))
      draft.assets[fields[1]].source = blankSource(value === "video" ? "youtube" : "drive");
    put(path, value);
    if (fields[0] === "assets" && ["video", "url", "download"].includes(fields.at(-1))) {
      draft.assets[fields[1]].source.checked = false;
      $(`[data-field="assets.${fields[1]}.source.checked"]`).checked = false;
    }
  }
  changed(el.tagName === "SELECT", path === "review");
}
$("#fields").addEventListener("input", (event) => edit(event.target));
$("#fields").addEventListener("change", (event) => {
  if (event.target.type === "file")
    attach(event.target.closest(".drop").dataset.drop, [...event.target.files]).catch((e) =>
      warn(e.message),
    );
});
for (const name of ["dragover", "dragleave", "drop"])
  document.addEventListener(name, (event) => {
    event.preventDefault();
    const zone = event.target.closest(".drop");
    if (!zone) return;
    zone.classList.toggle("drag", name === "dragover");
    if (name === "drop")
      attach(zone.dataset.drop, [...event.dataTransfer.files]).catch((e) => warn(e.message));
  });
let prepared,
  page = "path",
  size = "desktop",
  locale = "en";
function view() {
  const gallery = commercial(draft.type);
  const target = page === "archive" && gallery ? `${prepared.path.split("/")[0]}/` : prepared[page];
  const url = `${prepared.preview + locale}/${target}`;
  $("iframe").className = size;
  if ($("iframe").src !== url) $("iframe").src = url;
  $("#external").href = url;
  $("#yearButton").hidden = !prepared.archive && !gallery;
  $("#yearButton").textContent = gallery ? "Poster gallery" : "Year archive";
  for (const [key, val] of Object.entries({ l: locale, page, size }))
    for (const b of document.querySelectorAll(`[data-${key}]`))
      b.setAttribute("aria-pressed", String(b.dataset[key] === val));
}
async function prepare() {
  lock(true);
  try {
    warn();
    await save();
    const report = await api("check", draft);
    update(report);
    if (report.errors.length)
      throw new Error(
        `Please complete the remaining checks.\n${report.errors.slice(0, 3).join("\n")}`,
      );
    status("Building pages…");
    prepared = await api("prepare", draft);
    page = "path";
    locale = language;
    $("#location").textContent = `Prepared locally · No files sent · ${prepared.folder}`;
    view();
    publishing.preview(prepared);
    $("#preview").showModal();
    status("Prepared locally");
  } finally {
    lock(false);
    if ($("#status").textContent === "Building pages…") status("Saved locally");
  }
}
async function action(b) {
  if (!b || busy) return;
  const data = b.dataset;
  if (b.id === "save") return save();
  if (b.id === "prepare") return prepare();
  if (b.id === "close") return $("#preview").close();
  if (b.id === "new") return $("#choose").showModal();
  if (b.id === "cancel") return $("#choose").close();
  if (b.id === "duplicate" || data.key || data.type) {
    // Keep input on the outgoing draft frozen until its save and the new form are complete.
    lock(true);
    try {
      if (data.type) {
        if ($("#choose").open) $("#choose").close();
        else if (data.type === draft.type) return;
        await activate(blank(data.type, config.today));
      } else if (data.key) {
        if (dirty) await save();
        if (data.key !== draft.key) await activate(await api("restore", { key: data.key }));
      } else {
        const copy = structuredClone(draft);
        copy.key = crypto.randomUUID();
        copy.data.id = "";
        copy.review = false;
        delete copy.saved;
        await activate(copy);
        changed();
      }
    } finally {
      lock(false);
    }
    return;
  }
  if (b.id === "add") {
    draft.assets.push(asset(isPaper(draft.type) ? "solutions" : "practice"));
    changed(true);
  }
  if (data.remove !== undefined) {
    draft.assets.splice(Number(data.remove), 1);
    changed(true);
  }
  if (data.lang) {
    language = data.lang;
    for (const node of document.querySelectorAll("[data-lang]"))
      node.setAttribute("aria-pressed", String(node.dataset.lang === language));
    refresh();
  }
  if (data.l || data.page || data.size) {
    locale = data.l || locale;
    page = data.page || page;
    size = data.size || size;
    view();
  }
}
document.addEventListener("click", (event) =>
  action(event.target.closest("button")).catch((e) => warn(e.message)),
);
$("#search").oninput = () => listDrafts();
window.addEventListener("beforeunload", (event) => {
  if (dirty) {
    event.preventDefault();
    event.returnValue = true;
  }
});
async function init() {
  lock(true);
  config = await api("init");
  $("#targets").innerHTML = `${Object.entries(config.repositories)
    .map(([key, url]) => `<b>${esc(key === "source" ? "Source" : "Hosting")}</b>${esc(url)}`)
    .join(
      "",
    )}<p>Production repositories are excluded from tests. See Release history for the current destination.</p>`;
  $("#choices").innerHTML = Object.entries(types)
    .map(([key, label]) => `<button data-type="${key}">${label}</button>`)
    .join("");
  const last = localStorage.getItem("lastDraft");
  await activate(
    config.drafts.some((row) => row.key === last)
      ? await api("restore", { key: last })
      : blank("national", config.today),
  );
  lock(false);
}
const publishing = releaseControls(api, async (key) => {
  config.drafts = await api("drafts");
  await activate(await api("restore", { key }));
});
init().catch((e) => {
  status("Could not load");
  warn(e.message);
});
