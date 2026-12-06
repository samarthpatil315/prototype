// Prepares slide-ready images: crops AI-generated art to exact frame aspect
// ratios and renders gradient overlays/backgrounds (pptxgenjs has no gradients).
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const RAW = path.join(__dirname, "assets/raw");
const OUT = path.join(__dirname, "assets/slides");
fs.mkdirSync(OUT, { recursive: true });

// crop src to aspect (w/h) with horizontal center at cx (0..1) and vertical center cy
async function crop(name, out, aspect, cx = 0.5, cy = 0.5, width = 1600) {
  const img = sharp(path.join(RAW, name));
  const { width: W, height: H } = await img.metadata();
  let w = W, h = Math.round(W / aspect);
  if (h > H) { h = H; w = Math.round(H * aspect); }
  const left = Math.max(0, Math.min(W - w, Math.round(cx * W - w / 2)));
  const top = Math.max(0, Math.min(H - h, Math.round(cy * H - h / 2)));
  await sharp(path.join(RAW, name))
    .extract({ left, top, width: w, height: h })
    .resize({ width: Math.min(width, w) })
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(path.join(OUT, out));
}

function svgToPng(svg, out) {
  return sharp(Buffer.from(svg)).png().toFile(path.join(OUT, out));
}

async function main() {
  // [file, out, aspect, cx, cy]
  await crop("hero_earth.jpg", "hero_earth.jpg", 9 / 7.5, 0.35, 0.5);
  await crop("ai_brain.jpg", "ai_brain.jpg", 5.2 / 4.95, 0.63, 0.45);
  await crop("robotics_lab.jpg", "robotics_lab.jpg", 5.6 / 4.95, 0.6, 0.55);
  await crop("students_build.jpg", "students_build.jpg", 5.4 / 4.95, 0.42, 0.55);
  await crop("poster_concept.jpg", "poster_concept.jpg", 2.3 / 1.55, 0.5, 0.5);
  await crop("robot_cinematic.jpg", "robot_cinematic.jpg", 2.3 / 1.55, 0.86, 0.45);
  await crop("smart_city.jpg", "smart_city.jpg", 13.333 / 7.5, 0.5, 0.5, 1920);
  await crop("horizon.jpg", "horizon.jpg", 13.333 / 7.5, 0.5, 0.5, 1920);

  // Dark navy background with soft electric-blue glow
  await svgToPng(`<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080">
    <defs>
      <radialGradient id="g1" cx="85%" cy="0%" r="75%"><stop offset="0" stop-color="#123068" stop-opacity="0.85"/><stop offset="1" stop-color="#05070D" stop-opacity="0"/></radialGradient>
      <radialGradient id="g2" cx="0%" cy="100%" r="60%"><stop offset="0" stop-color="#0B2350" stop-opacity="0.7"/><stop offset="1" stop-color="#05070D" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1920" height="1080" fill="#05070D"/>
    <rect width="1920" height="1080" fill="url(#g1)"/>
    <rect width="1920" height="1080" fill="url(#g2)"/>
  </svg>`, "bg_dark.png");

  // Left-to-right fade (black -> transparent), used over the hero image
  await svgToPng(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400">
    <defs><linearGradient id="l" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#05070D" stop-opacity="1"/>
      <stop offset="0.35" stop-color="#05070D" stop-opacity="0.75"/>
      <stop offset="1" stop-color="#05070D" stop-opacity="0"/></linearGradient></defs>
    <rect width="800" height="400" fill="url(#l)"/></svg>`, "fade_left.png");

  // Bottom fade (transparent -> black)
  await svgToPng(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="800">
    <defs><linearGradient id="b" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#05070D" stop-opacity="0"/>
      <stop offset="0.55" stop-color="#05070D" stop-opacity="0.7"/>
      <stop offset="1" stop-color="#05070D" stop-opacity="0.96"/></linearGradient></defs>
    <rect width="400" height="800" fill="url(#b)"/></svg>`, "fade_bottom.png");

  // Top fade (black -> transparent)
  await svgToPng(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="800">
    <defs><linearGradient id="t" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#05070D" stop-opacity="0.92"/>
      <stop offset="0.6" stop-color="#05070D" stop-opacity="0.45"/>
      <stop offset="1" stop-color="#05070D" stop-opacity="0"/></linearGradient></defs>
    <rect width="400" height="800" fill="url(#t)"/></svg>`, "fade_top.png");

  console.log("assets ready:", fs.readdirSync(OUT).join(", "));
}
main().catch((e) => { console.error(e); process.exit(1); });
