import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

// Original artwork for the local demo only. Real posters come from content/banners.
const designs = {
  "biology-02": [
    "#073e36",
    "#9af0ba",
    "BIOLOGY",
    "LAB WORK",
    "A/L",
    `
    <g transform="translate(42 276) rotate(-24 280 150)" fill="none" stroke-width="12">
      <path stroke="#ceffec" d="M0 70 C180 70 200 356 395 356 S560 75 760 75"/>
      <path stroke="#ffcd6d" d="M0 356 C180 356 200 70 395 70 S560 356 760 356"/>
      ${Array.from({ length: 17 }, (_, i) => `<path stroke="#71d7bb" stroke-width="6" d="M${i * 47} ${215 - 131 * Math.cos((i * Math.PI) / 8)} V${215 + 131 * Math.cos((i * Math.PI) / 8)}"/>`).join("")}
    </g>`,
  ],
  "math-01": [
    "#222058",
    "#ffca5e",
    "MATHS",
    "REVISION",
    "O/L",
    `
    <g transform="translate(394 496) rotate(-16)">
      <circle r="228" fill="none" stroke="#a49cfc" stroke-width="5" stroke-dasharray="10 14"/>
      <path d="M-200 136V-166L203 136Z" fill="#fd735a" stroke="white" stroke-width="7"/>
      <path d="M-200 90h46v46M-82-77q-35 67-118 61" fill="none" stroke="white" stroke-width="7"/>
      <text x="118" y="24" font-size="66" fill="white">c</text>
      <text x="-259" y="22" font-size="66" fill="white">a</text>
      <text x="-2" y="205" font-size="66" fill="white">b</text>
    </g>`,
  ],
  "physics-04": [
    "#072652",
    "#59dcff",
    "PHYSICS",
    "MECHANICS",
    "A/L",
    `
    <g transform="translate(400 478)">
      ${[0, 60, 120].map((angle) => `<ellipse rx="260" ry="92" transform="rotate(${angle})" stroke="#6ccdfa" stroke-width="7" fill="none"/>`).join("")}
      <circle r="62" fill="#ffbc58"/><circle cx="260" r="24" fill="white"/>
      <circle cx="-130" cy="225" r="24" fill="white"/><circle cx="-130" cy="-225" r="24" fill="white"/>
    </g>`,
  ],
  "english-05": [
    "#82264d",
    "#ffdb8a",
    "ENGLISH",
    "SPEAKING",
    "O/L",
    `
    <path d="M110 360Q110 300 170 300H470Q540 300 540 370V490Q540 555 470 555H260L152 638V540Q110 540 110 485Z" fill="#ffbb57"/>
    <path d="M290 493Q290 432 355 432H640Q700 432 700 500V604Q700 660 640 660H610V740L510 660H350Q290 660 290 604Z" fill="#ffefdf"/>
    <text x="176" y="410" font-size="75" fill="#82264d">Hello!</text><text x="351" y="590" font-size="90" fill="#82264d">Hi!</text>`,
  ],
  "design-03": [
    "#402479",
    "#ffd478",
    "DIGITAL ART",
    "ILLUSTRATION",
    "ART",
    `
    <rect x="157" y="306" width="470" height="374" rx="22" fill="#f4999d" transform="rotate(8 390 487)"/>
    <circle cx="387" cy="489" r="157" fill="#ffca52"/>
    <g transform="translate(0 118)"><path d="m187 647 31-152L571 142l119 116-351 355Z" fill="#91e2ed" stroke="#261665" stroke-width="12"/>
    <path d="m187 647 31-152L339 613Z" fill="#fff3df"/><path d="m187 647 13-78 62 60Z" fill="#261665"/></g>`,
  ],
  "web-06": [
    "#09394b",
    "#65e3da",
    "WEB DESIGN",
    "FIRST WEBSITE",
    "ICT",
    `
    <rect x="94" y="311" width="612" height="360" rx="28" fill="#e8fcff"/>
    <path d="M94 394h612" stroke="#2f778e" stroke-width="8"/>
    <circle cx="148" cy="352" r="14" fill="#ec735f"/><circle cx="194" cy="352" r="14" fill="#ffca52"/>
    <path d="m294 454-94 74 94 74m206-148 94 74-94 74M433 440l-66 184" stroke="#09678a" stroke-width="25" fill="none"/>`,
  ],
};

export async function demoPoster(root, row) {
  const folder = join(root, "content/banners", row.id);
  await mkdir(folder, { recursive: true });
  const [bg, ink, title, subtitle, level, art] = designs[row.id] ?? designs["math-01"];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" font-family="Arial, sans-serif" font-weight="bold">
    <rect width="800" height="1000" fill="${bg}"/>
    <circle cx="777" cy="454" r="377" fill="white" opacity=".05"/>
    <circle cx="73" cy="787" r="260" fill="white" opacity=".06"/>
    <rect x="52" y="45" width="155" height="61" rx="30" fill="${ink}"/>
    <text x="130" y="89" text-anchor="middle" fill="${bg}" font-size="37">${level}</text>
    <text x="748" y="88" text-anchor="end" fill="white" font-size="32" letter-spacing="4">STUDY SERIES</text>
    <text x="400" y="228" text-anchor="middle" fill="${ink}" font-size="${title.length > 8 ? 91 : 119}" letter-spacing="-3">${title}</text>
    ${art}
    <text fill="white" x="400" y="844" text-anchor="middle" font-size="${subtitle.length > 10 ? 68 : 87}">${subtitle}</text>
    <path stroke="${ink}" stroke-width="3" d="M55 887H745"/>
    <text x="400" y="951" text-anchor="middle" font-size="36" fill="${ink}">${row.schedule.en.toUpperCase()}</text>
  </svg>`;
  await sharp(Buffer.from(svg)).jpeg({ quality: 94 }).toFile(join(folder, row.banner));
}
