// Generates temporary placeholder imagery (fabric textures + founder silhouette) as JPGs using sharp.
// Replace any generated file in /public/images with real photography – no code changes needed.
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const out = (p) => path.join(process.cwd(), "public", "images", p);
fs.mkdirSync(out("categories"), { recursive: true });
fs.mkdirSync(out("founder"), { recursive: true });

function fabric({ w, h, base, light, dark, freq = "0.004 0.03", seed = 1, weave = 3, sheen = 0.5, angle = 20 }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
  <filter id="folds" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="${seed}" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="a"/>
    <feDiffuseLighting in="a" lighting-color="${light}" surfaceScale="9" diffuseConstant="1.15" result="lit">
      <feDistantLight azimuth="${angle + 200}" elevation="42"/>
    </feDiffuseLighting>
    <feComposite in="lit" in2="SourceGraphic" operator="arithmetic" k1="1" k2="0" k3="0" k4="0"/>
  </filter>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="${seed + 5}"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="0.13"/></feComponentTransfer></filter>
  <pattern id="weave" width="${weave * 2}" height="${weave * 2}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle / 4})">
    <rect width="${weave}" height="${weave}" fill="#000" opacity="0.11"/><rect x="${weave}" y="${weave}" width="${weave}" height="${weave}" fill="#000" opacity="0.11"/>
    <rect x="${weave}" width="${weave}" height="${weave}" fill="#fff" opacity="0.045"/>
  </pattern>
  <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="0.55" stop-color="${base}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
  <radialGradient id="v" cx="50%" cy="45%" r="75%"><stop offset="0.5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.6"/></radialGradient>
</defs>
<rect width="100%" height="100%" fill="url(#g)"/>
<rect width="100%" height="100%" fill="${base}" filter="url(#folds)" style="mix-blend-mode:multiply" opacity="${0.55 + sheen * 0.4}"/>
<rect width="100%" height="100%" fill="url(#weave)"/>
<rect width="100%" height="100%" filter="url(#grain)"/>
<rect width="100%" height="100%" fill="url(#v)"/>
</svg>`;
}

const jobs = [
  ["categories/boski.jpg", { w: 1200, h: 1500, base: "#cdb38f", light: "#f4e6c8", dark: "#6e5a3d", freq: "0.003 0.02", seed: 3, weave: 2, sheen: 1 }],
  ["categories/cotton.jpg", { w: 1200, h: 1500, base: "#cfd3d2", light: "#fbfcfb", dark: "#8d9392", freq: "0.005 0.012", seed: 8, weave: 3, sheen: 0.2 }],
  ["categories/khaddar.jpg", { w: 1200, h: 1500, base: "#6b5a46", light: "#a28b6d", dark: "#2b2218", freq: "0.006 0.01", seed: 12, weave: 5, sheen: 0.1 }],
  ["categories/wash-and-wear.jpg", { w: 1200, h: 1500, base: "#2b3238", light: "#69727a", dark: "#0a0c0e", freq: "0.004 0.025", seed: 21, weave: 3, sheen: 0.6 }],
  ["hero.jpg", { w: 2000, h: 1200, base: "#3a0e17", light: "#8a3a48", dark: "#0a0908", freq: "0.0025 0.018", seed: 30, weave: 3, sheen: 0.9, angle: 35 }],
  ["story.jpg", { w: 1200, h: 1500, base: "#8a735b", light: "#cdb797", dark: "#2a2118", freq: "0.004 0.014", seed: 41, weave: 4, sheen: 0.4 }],
];

for (const [file, cfg] of jobs) {
  await sharp(Buffer.from(fabric(cfg))).jpeg({ quality: 82, mozjpeg: true }).toFile(out(file));
  console.log("wrote", file);
}

// Founder placeholder – neutral silhouette portrait (clearly temporary)
const founderSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
<defs>
<radialGradient id="bg" cx="50%" cy="35%" r="80%"><stop offset="0" stop-color="#5a1a28"/><stop offset="0.6" stop-color="#24090f"/><stop offset="1" stop-color="#0a0908"/></radialGradient>
<linearGradient id="body" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2b2420"/><stop offset="1" stop-color="#0d0b0a"/></linearGradient>
<linearGradient id="skin" x1="0" x2="1"><stop offset="0" stop-color="#8f735c"/><stop offset="1" stop-color="#5e4636"/></linearGradient>
</defs>
<rect width="1200" height="1500" fill="url(#bg)"/>
<path d="M120 1500 C140 1180 340 1070 600 1070 C860 1070 1060 1180 1080 1500Z" fill="url(#body)"/>
<path d="M480 1070 L600 1290 L720 1070Z" fill="#a9927d" opacity="0.25"/>
<rect x="530" y="880" width="140" height="210" rx="50" fill="url(#skin)"/>
<ellipse cx="600" cy="690" rx="190" ry="235" fill="url(#skin)"/>
<path d="M410 650 C400 460 520 420 600 420 C690 420 800 470 790 650 C760 560 700 540 600 540 C500 540 440 570 410 650Z" fill="#12100f"/>
<path d="M420 700 C430 900 520 930 600 930 C690 930 770 900 780 700 C760 800 700 840 600 840 C500 840 440 800 420 700Z" fill="#12100f"/>
<text x="600" y="1420" text-anchor="middle" font-family="Georgia,serif" font-size="30" letter-spacing="8" fill="#a9927d" opacity="0.7">PLACEHOLDER PORTRAIT</text>
</svg>`;
await sharp(Buffer.from(founderSvg)).jpeg({ quality: 85 }).toFile(out("founder/fahad-afzal.jpg"));
console.log("wrote founder");
