// THE FUTURE IS NOW — 25-slide cinematic deck.
// Built with pptxgenjs following the pptx skill from github.com/anthropics/skills
// (structured deck: theme → layouts → sections → placeholders → applyTheme).
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");
const fa = require("react-icons/fa6");
const CONTENT = require("./content");
const REFS = require("./references");
const { applyTheme } = require("./skill/apply_theme.js");

const OUT = path.join(__dirname, "The-Future-Is-Now.pptx");
const IMG = (f) => path.join(__dirname, "assets/slides", f);

// ── Theme (dark cinematic: navy/black + electric blue, cyan, white) ──
const HEX = {
  black: "05070D", white: "FFFFFF", navy: "0A1328", muted: "A7B4CF",
  blue: "2F8CFF", cyan: "22D3EE", card: "0F1D3A", border: "1E3566",
  amber: "FFB547", slate: "5B6B8C",
};
const THEME = {
  name: "Future Is Now",
  headFontFace: "Arial",
  bodyFontFace: "Calibri",
  colors: {
    dk1: HEX.black, lt1: HEX.white, dk2: HEX.navy, lt2: HEX.muted,
    accent1: HEX.blue, accent2: HEX.cyan, accent3: HEX.card, accent4: HEX.border,
    accent5: HEX.amber, accent6: HEX.slate, hlink: HEX.cyan, folHlink: HEX.muted,
  },
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.title = "The Future Is Now";
pres.subject = "Artificial Intelligence, Robotics & Digital Innovation";
pres.author = "Samarth Nitin Patil";
pres.company = "S.M. Lohia Junior College, Kolhapur";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const COL = {
  bg: C.text1, white: C.background1, navy: C.text2, muted: C.background2,
  blue: C.accent1, cyan: C.accent2, card: C.accent3, border: C.accent4,
  amber: C.accent5, slate: C.accent6,
};

const W = 13.333, H = 7.5, MX = 0.6, CW = W - 2 * MX;

// ── Icons: react-icons → SVG → PNG (base64) ──
const iconCache = new Map();
async function icon(name, color = HEX.cyan, size = 256) {
  const key = `${name}-${color}`;
  if (iconCache.has(key)) return iconCache.get(key);
  const Comp = fa[name];
  if (!Comp) throw new Error("Unknown icon " + name);
  const svg = ReactDOMServer.renderToStaticMarkup(
    React.createElement(Comp, { color: "#" + color, size: String(size) })
  );
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  const data = "image/png;base64," + buf.toString("base64");
  iconCache.set(key, data);
  return data;
}

// ── Layouts ──
const FOOTER = { text: "THE FUTURE IS NOW  ·  SAMARTH NITIN PATIL", options: { x: MX, y: 7.02, w: 6, h: 0.28, fontSize: 10, color: COL.slate, charSpacing: 2, margin: 0, fontFace: "Calibri" } };

pres.defineSlideMaster({
  title: "CONTENT",
  background: { path: IMG("bg_dark.png") },
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: MX, y: 0.42, w: CW, h: 0.32, fontSize: 12, bold: true, color: COL.cyan, charSpacing: 3, margin: 0, valign: "middle" }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: MX, y: 0.74, w: CW, h: 0.82, fontSize: 34, bold: true, color: COL.white, margin: 0, valign: "middle", fontFace: "Arial" }, text: "" } },
    { text: FOOTER },
  ],
  slideNumber: { x: 12.13, y: 6.99, w: 0.6, h: 0.34, fontSize: 10, color: COL.slate, align: "right", margin: 0 },
});

function phKicker(o) { return { placeholder: { options: { name: "kicker", type: "body", fontSize: 13, bold: true, color: COL.cyan, charSpacing: 4, margin: 0, valign: "middle", ...o }, text: "" } }; }
function phTitle(o) { return { placeholder: { options: { name: "title", type: "title", bold: true, color: COL.white, margin: 0, fontFace: "Arial", ...o }, text: "" } }; }
pres.defineSlideMaster({ title: "TITLE", background: { color: COL.bg }, objects: [
  phKicker({ x: MX, y: 1.15, w: 7.5, h: 0.34 }),
  phTitle({ x: MX, y: 1.55, w: 7.6, h: 2.35, fontSize: 68, valign: "top" }),
] });
pres.defineSlideMaster({ title: "CINEMATIC", background: { color: COL.bg }, objects: [
  phKicker({ x: MX, y: 4.72, w: 9, h: 0.34 }),
  phTitle({ x: MX, y: 5.08, w: 11, h: 0.9, fontSize: 48, valign: "middle" }),
] });
pres.defineSlideMaster({ title: "STATEMENT", background: { color: COL.bg }, objects: [
  phKicker({ x: MX, y: 0.75, w: CW, h: 0.34, align: "center" }),
  phTitle({ x: MX, y: 1.2, w: CW, h: 1.75, fontSize: 46, align: "center", valign: "top" }),
] });
pres.defineSlideMaster({ title: "CLOSING", background: { path: IMG("bg_dark.png") }, objects: [
  phTitle({ x: MX, y: 2.2, w: CW, h: 1.3, fontSize: 72, align: "center", valign: "middle", charSpacing: 6 }),
] });

// ── Helpers ──
function T(slide, text, x, y, w, h, o = {}) {
  slide.addText(text, { x, y, w, h, margin: 0, isTextBox: true, color: COL.white, fontSize: 14, valign: "top", fit: "none", ...o });
}
function card(slide, x, y, w, h, o = {}) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, rectRadius: o.r ?? 0.12,
    fill: { color: o.fill ?? COL.card, transparency: o.transparency ?? 0 },
    line: { color: o.line ?? COL.border, width: o.lineW ?? 1, dashType: o.dash },
    objectName: o.name,
  });
}
async function iconCircle(slide, name, x, y, d, o = {}) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: o.bg ?? COL.navy }, line: { color: o.ring ?? COL.blue, width: 1 } });
  const s = d * (o.scale ?? 0.5);
  slide.addImage({ data: await icon(name, o.color ?? HEX.cyan), x: x + (d - s) / 2, y: y + (d - s) / 2, w: s, h: s });
}
function chip(slide, text, x, y, w, h, o = {}) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: h / 2, fill: { color: o.fill ?? COL.navy, transparency: o.transparency ?? 0 }, line: { color: o.line ?? COL.blue, width: 1 } });
  T(slide, text, x, y, w, h, { align: "center", valign: "middle", fontSize: o.fontSize ?? 14, bold: o.bold ?? true, color: o.color ?? COL.white });
}
function aiLabel(slide, x, y, w = 2.6, text = "AI-generated illustration", align = "right") {
  T(slide, text, x, y, w, 0.26, { fontSize: 10, italic: true, color: COL.muted, align, valign: "middle" });
}
async function videoTag(slide, x, y, secs, w = 2.75) {
  const h = 0.36;
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.18, fill: { color: COL.bg, transparency: 25 }, line: { color: COL.cyan, width: 1 }, objectName: "Video slot tag (delete after inserting video)" });
  slide.addImage({ data: await icon("FaPlay", HEX.cyan), x: x + 0.14, y: y + 0.1, w: 0.16, h: 0.16 });
  T(slide, `VIDEO SLOT · ${secs} · see notes`, x + 0.38, y, w - 0.45, h, { fontSize: 10, bold: true, color: COL.cyan, valign: "middle", charSpacing: 1 });
}
async function photoSlot(slide, x, y, w, h, label, sub, iconName = "FaCamera") {
  card(slide, x, y, w, h, { fill: COL.navy, line: COL.cyan, dash: "dash", name: `Placeholder: ${label}` });
  const d = Math.min(0.62, h * 0.3);
  await iconCircle(slide, iconName, x + w / 2 - d / 2, y + h / 2 - d - 0.12, d, { bg: COL.card });
  T(slide, label, x + 0.15, y + h / 2 - 0.02, w - 0.3, 0.3, { align: "center", bold: true, fontSize: 14 });
  if (sub) T(slide, sub, x + 0.15, y + h / 2 + 0.28, w - 0.3, 0.26, { align: "center", fontSize: 11, color: COL.muted, italic: true });
}
function contentSlide(n, kicker, title) {
  const meta = CONTENT[n - 1];
  const slide = pres.addSlide({ masterName: "CONTENT", sectionTitle: meta.chapter });
  slide.addText(kicker, { placeholder: "kicker" });
  slide.addText(title, { placeholder: "title" });
  return slide;
}
function notes(slide, n) {
  const m = CONTENT[n - 1];
  let s = `SLIDE ${n} — ${m.title.toUpperCase()}\n${m.chapter}\n\n[बोला / SAY]\n${m.say}\n\n[उदाहरण / EXAMPLE]\n${m.example}\n\n[पुढे / TRANSITION]\n${m.transition}`;
  if (m.videoPrompt) s += `\n\n[VIDEO PROMPT]\n${m.videoPrompt}`;
  if (m.imagePrompt) s += `\n\n[IMAGE PROMPT — AI-generated visual on this slide]\n${m.imagePrompt}`;
  if (n === 25) s += "\n\n[REFERENCES]\n" + REFS.map((r) => `${r.id}. ${r.text}${r.url ? " — " + r.url : ""}`).join("\n");
  slide.addNotes(s);
}
function addSection(n) {
  const m = CONTENT[n - 1];
  pres.addSection({ title: m.chapter });
}

// ═════════════════════════════ SLIDES ═════════════════════════════
async function build() {
  // 01 — THE FUTURE IS NOW (cinematic opening)
  addSection(1);
  {
    const s = pres.addSlide({ masterName: "TITLE", sectionTitle: CONTENT[0].chapter });
    s.addImage({ path: IMG("hero_earth.jpg"), x: 4.333, y: 0, w: 9, h: 7.5, altText: "AI-generated: Earth at night with glowing data network" });
    s.addImage({ path: IMG("fade_left.png"), x: 4.3, y: 0, w: 5.2, h: 7.5 });
    s.addText("A JOURNEY INTO THE WORLD OF TOMORROW", { placeholder: "kicker" });
    s.addText([{ text: "THE FUTURE", options: { breakLine: true } }, { text: "IS NOW", options: { color: COL.cyan } }],
      { placeholder: "title", lineSpacingMultiple: 0.95 });
    T(s, "Artificial Intelligence, Robotics & Digital Innovation", MX, 3.95, 6.6, 0.85, { fontSize: 22, color: COL.white, lineSpacingMultiple: 1.05 });
    T(s, "Samarth Nitin Patil", MX, 5.45, 6.6, 0.4, { fontSize: 20, bold: true });
    T(s, "Class XII Science\nS.M. Lohia Junior College, Kolhapur, Maharashtra, India", MX, 5.88, 6.6, 0.66, { fontSize: 14, color: COL.muted, lineSpacingMultiple: 1.1 });
    await videoTag(s, 9.98, 0.4, "8 s");
    aiLabel(s, 10.13, 7.08);
    notes(s, 1);
  }

  // 02 — HOW FAR HAVE WE COME?
  {
    const s = contentSlide(2, "CHAPTER 1 · THE BEGINNING", "How Far Have We Come?");
    const stages = [
      { tag: "PAST", sub: "Machines that extend our muscles", items: [["FaGears", "1800s", "Steam engines & mechanical machines"], ["FaComputer", "1940s", "First electronic computers"]] },
      { tag: "PRESENT", sub: "Machines that extend our minds", items: [["FaMobileScreen", "2007+", "Smartphones go mainstream"], ["FaWandMagicSparkles", "2022", "Generative AI reaches everyone"]] },
      { tag: "FUTURE", sub: "Machines that work with us", items: [["FaRobot", "Next", "AI agents & humanoid robots"], ["FaCity", "Next", "Smart, connected cities"]] },
    ];
    const cw = 3.8, gap = (CW - 3 * cw) / 2, y0 = 2.35;
    // connecting timeline
    s.addShape(pres.shapes.LINE, { x: MX + cw / 2, y: 1.98, w: CW - cw, h: 0, line: { color: COL.blue, width: 2, endArrowType: "triangle" } });
    for (let i = 0; i < 3; i++) {
      const st = stages[i], x = MX + i * (cw + gap);
      s.addShape(pres.shapes.OVAL, { x: x + cw / 2 - 0.13, y: 1.85, w: 0.26, h: 0.26, fill: { color: i === 2 ? COL.cyan : COL.blue }, line: { color: COL.white, width: 1.5 } });
      card(s, x, y0, cw, 4.0, { fill: i === 2 ? COL.navy : COL.card, line: i === 2 ? COL.cyan : COL.border });
      T(s, st.tag, x + 0.35, y0 + 0.3, cw - 0.7, 0.5, { fontSize: 26, bold: true, fontFace: "Arial", color: i === 2 ? COL.cyan : COL.white, charSpacing: 3 });
      T(s, st.sub, x + 0.35, y0 + 0.82, cw - 0.7, 0.32, { fontSize: 14, italic: true, color: COL.muted });
      for (let j = 0; j < 2; j++) {
        const [ic, yr, lbl] = st.items[j], yy = y0 + 1.6 + j * 1.35;
        await iconCircle(s, ic, x + 0.35, yy, 0.8);
        T(s, yr, x + 1.35, yy + 0.02, cw - 1.6, 0.34, { fontSize: 18, bold: true, color: COL.cyan, fontFace: "Arial" });
        T(s, lbl, x + 1.35, yy + 0.4, cw - 1.6, 0.62, { fontSize: 16 });
      }
    }
    notes(s, 2);
  }

  // 03 — ARE WE READY FOR THE FUTURE?
  {
    const s = contentSlide(3, "CHAPTER 1 · THE BEGINNING", "Are We Ready for the Future?");
    await iconCircle(s, "FaHand", W / 2 - 0.6, 1.85, 1.2, { scale: 0.48 });
    T(s, "Have you used AI this week?", MX, 3.2, CW, 1.0, { fontSize: 54, bold: true, align: "center", valign: "middle", fontFace: "Arial" });
    T(s, "Raise your hand", MX, 4.22, CW, 0.45, { fontSize: 20, color: COL.cyan, bold: true, align: "center", valign: "middle" });
    const hints = ["ChatGPT / Gemini", "Google Lens", "Maps traffic", "YouTube suggestions", "Face unlock", "Instagram filters"];
    const hw = 1.86, hg = (CW - 6 * hw) / 5;
    hints.forEach((h, i) => chip(s, h, MX + i * (hw + hg), 5.0, hw, 0.5, { fontSize: 14, bold: false }));
    T(s, "Most of us use AI every day — often without noticing.  Round 2: who has CREATED something with AI?", MX, 5.95, CW, 0.4, { fontSize: 16, italic: true, color: COL.muted, align: "center" });
    notes(s, 3);
  }

  // 04 — DISCOVERING AI
  {
    const s = contentSlide(4, "CHAPTER 1 · THE BEGINNING", "Discovering Artificial Intelligence");
    T(s, [{ text: "Artificial Intelligence ", options: { bold: true, color: COL.cyan } }, { text: "is the ability of computer systems to do tasks that usually need human intelligence — learning, understanding language, recognising images and making decisions." }],
      MX, 1.8, 6.75, 1.0, { fontSize: 17, lineSpacingMultiple: 1.05 });
    // flow
    const flow = ["Data", "Learn patterns", "Model", "Output"], fw = 1.45, fg = (6.75 - 4 * fw) / 3, fy = 3.0;
    for (let i = 0; i < 4; i++) {
      const x = MX + i * (fw + fg);
      chip(s, flow[i], x, fy, fw, 0.5, { fontSize: 14, fill: i === 3 ? COL.blue : COL.navy, line: i === 3 ? COL.blue : COL.cyan });
      if (i < 3) s.addShape(pres.shapes.LINE, { x: x + fw + 0.04, y: fy + 0.25, w: fg - 0.08, h: 0, line: { color: COL.cyan, width: 1.5, endArrowType: "triangle" } });
    }
    const cards = [
      ["FaBrain", "Machine Learning", "Learns from examples instead of fixed rules. Shown thousands of spam emails, it learns to spot new spam."],
      ["FaWandMagicSparkles", "Generative AI", "Creates new content — text, images, audio, video and code — from a simple prompt."],
    ];
    const cw2 = (6.75 - 0.3) / 2;
    for (let i = 0; i < 2; i++) {
      const x = MX + i * (cw2 + 0.3), y = 3.8;
      card(s, x, y, cw2, 2.05);
      await iconCircle(s, cards[i][0], x + 0.25, y + 0.25, 0.58);
      T(s, cards[i][1], x + 0.95, y + 0.3, cw2 - 1.1, 0.48, { fontSize: 18, bold: true, valign: "middle" });
      T(s, cards[i][2], x + 0.25, y + 0.98, cw2 - 0.45, 1.0, { fontSize: 14, color: COL.muted });
    }
    T(s, [{ text: "Everyday AI:  ", options: { bold: true, color: COL.cyan } }, { text: "face unlock · spam filters · Maps traffic · YouTube recommendations · voice assistants" }], MX, 6.12, 6.75, 0.5, { fontSize: 14, color: COL.white });
    s.addImage({ path: IMG("ai_brain.jpg"), x: 7.73, y: 1.8, w: 5.0, h: 4.76, altText: "AI-generated neural network brain" });
    await videoTag(s, 9.88, 1.98, "8 s");
    aiLabel(s, 10.13, 6.6);
    notes(s, 4);
  }

  // 05 — HOW CAN YOU USE AI?
  addSection(5);
  {
    const s = contentSlide(5, "CHAPTER 2 · AI IS EVERYWHERE", "How Can You Use AI?");
    const uses = [
      ["FaGraduationCap", "Learning", "“Explain chemical bonding with a real-life analogy.”"],
      ["FaPalette", "Creativity & design", "“Suggest 3 poster layouts for our science exhibition.”"],
      ["FaCode", "Coding", "“Why does my Python loop never stop? Explain the bug.”"],
      ["FaMagnifyingGlass", "Research & productivity", "“Summarise my notes and list sources to verify.”"],
      ["FaCalendarCheck", "Planning", "“Build a 6-week board-exam revision timetable.”"],
    ];
    const cw = 2.25, gap = (CW - 5 * cw) / 4;
    for (let i = 0; i < 5; i++) {
      const x = MX + i * (cw + gap), y = 1.9;
      card(s, x, y, cw, 3.55);
      await iconCircle(s, uses[i][0], x + 0.25, y + 0.3, 0.8);
      T(s, uses[i][1], x + 0.25, y + 1.3, cw - 0.4, 0.62, { fontSize: 18, bold: true, valign: "top" });
      T(s, uses[i][2], x + 0.25, y + 2.0, cw - 0.4, 1.4, { fontSize: 16, italic: true, color: COL.muted });
    }
    card(s, MX + 1.6, 5.8, CW - 3.2, 0.78, { fill: COL.navy, line: COL.cyan, r: 0.39 });
    T(s, [{ text: "GOLDEN RULE   ", options: { bold: true, color: COL.cyan, charSpacing: 2 } }, { text: "Use AI as a tutor, not as a shortcut.", options: { bold: true } }], MX + 1.6, 5.8, CW - 3.2, 0.78, { fontSize: 20, align: "center", valign: "middle" });
    notes(s, 5);
  }

  // 06 — HOW MANY AI TOOLS?
  {
    const s = contentSlide(6, "CHAPTER 2 · AI IS EVERYWHERE", "How Many AI Tools Are There?");
    T(s, "Thousands — and new ones appear constantly. There is no single official worldwide count. Learn the categories, not the lists.", MX, 1.62, CW, 0.4, { fontSize: 16, color: COL.muted, align: "center" });
    const cx = W / 2, cy = 4.4, rx = 4.55, ry = 1.75;
    const cats = [
      ["FaComments", "Chat", "ChatGPT · Gemini"],
      ["FaMagnifyingGlass", "Research", "Perplexity · NotebookLM"],
      ["FaImage", "Image", "Adobe Firefly · Canva"],
      ["FaVideo", "Video", "Runway · Google Veo"],
      ["FaMicrophone", "Audio", "ElevenLabs"],
      ["FaCode", "Coding", "GitHub Copilot"],
      ["FaBolt", "Automation", "Zapier"],
    ];
    const nw = 2.8, nh = 0.92;
    const pos = cats.map((_, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / cats.length;
      return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
    });
    pos.forEach(([px, py]) => {
      s.addShape(pres.shapes.LINE, { x: Math.min(cx, px), y: Math.min(cy, py), w: Math.abs(px - cx) || 0.001, h: Math.abs(py - cy) || 0.001, flipH: (px < cx) !== (py < cy), line: { color: COL.border, width: 1.25 } });
    });
    s.addShape(pres.shapes.OVAL, { x: cx - 1.05, y: cy - 1.05, w: 2.1, h: 2.1, fill: { color: COL.navy }, line: { color: COL.cyan, width: 2 } });
    T(s, [{ text: "1000s", options: { fontSize: 30, bold: true, color: COL.cyan, breakLine: true, fontFace: "Arial" } }, { text: "of AI tools", options: { fontSize: 14, color: COL.white } }], cx - 1.05, cy - 1.05, 2.1, 2.1, { align: "center", valign: "middle" });
    for (let i = 0; i < cats.length; i++) {
      const [px, py] = pos[i], x = px - nw / 2, y = py - nh / 2;
      card(s, x, y, nw, nh);
      await iconCircle(s, cats[i][0], x + 0.15, y + 0.17, 0.58);
      T(s, cats[i][1], x + 0.85, y + 0.12, nw - 0.95, 0.34, { fontSize: 16, bold: true, valign: "middle" });
      T(s, cats[i][2], x + 0.85, y + 0.47, nw - 0.95, 0.34, { fontSize: 12, color: COL.muted, valign: "middle" });
    }
    notes(s, 6);
  }

  // 07 — AI ACROSS INDUSTRIES
  {
    const s = contentSlide(7, "CHAPTER 2 · AI IS EVERYWHERE", "AI Across Different Industries");
    const inds = [
      ["FaHeartPulse", "Healthcare", "Helps doctors read X-rays and scans faster"],
      ["FaGraduationCap", "Education", "AI tutors such as Khan Academy’s Khanmigo"],
      ["FaBuildingColumns", "Banking & Finance", "Flags fraud in digital payments in real time"],
      ["FaSeedling", "Agriculture", "Kisan e-Mitra chatbot answers farmers’ queries"],
      ["FaIndustry", "Manufacturing", "Tata Steel’s AI-driven ‘Lighthouse’ plants"],
      ["FaCar", "Transportation", "Google Maps predicts traffic and arrival times"],
      ["FaShieldHalved", "Cybersecurity", "Detects phishing and unusual logins"],
      ["FaHelmetSafety", "Construction", "Drones + AI track site progress and safety"],
      ["FaSolarPanel", "Energy", "AI cut Google data-centre cooling energy by up to 40%"],
      ["FaDna", "Scientific Research", "AlphaFold predicts 3D protein structures"],
    ];
    const cw = 2.25, gap = (CW - 5 * cw) / 4, ch = 2.25;
    for (let i = 0; i < 10; i++) {
      const x = MX + (i % 5) * (cw + gap), y = 1.8 + Math.floor(i / 5) * (ch + 0.25);
      card(s, x, y, cw, ch);
      await iconCircle(s, inds[i][0], x + 0.2, y + 0.2, 0.62);
      T(s, inds[i][1], x + 0.2, y + 0.92, cw - 0.35, 0.36, { fontSize: 16, bold: true, valign: "middle" });
      T(s, inds[i][2], x + 0.2, y + 1.32, cw - 0.35, 0.9, { fontSize: 14, color: COL.muted });
    }
    T(s, "Sources: Google DeepMind (2016), Khan Academy, Govt. of India PIB, Tata Steel, NobelPrize.org — full links in speaker notes of slide 25.", MX, 6.68, CW, 0.26, { fontSize: 10, italic: true, color: COL.slate });
    notes(s, 7);
  }

  // 08 — WHICH COMPANIES USE AI?
  {
    const s = contentSlide(8, "CHAPTER 2 · AI IS EVERYWHERE", "Which Companies Use AI?");
    const cos = [
      ["G", "Google", "Gemini AI in Search, Gmail and Android.", "DeepMind’s AlphaFold won the 2024 Nobel Prize in Chemistry."],
      ["M", "Microsoft", "Copilot AI assistant across Windows, Microsoft 365 and GitHub.", "Azure cloud runs AI for businesses worldwide."],
      ["N", "NVIDIA", "GPUs that train and run most modern AI models.", "Omniverse powers digital twins and robot simulation."],
      ["P", "PepsiCo", "AI + digital twins with Siemens and NVIDIA (CES 2026).", "Early U.S. plant deployment: +20% throughput."],
      ["T", "Tata Steel", "AI, big data and machine learning in steel plants.", "Kalinganagar & Jamshedpur: WEF Global Lighthouses."],
    ];
    const cw = 2.25, gap = (CW - 5 * cw) / 4;
    for (let i = 0; i < 5; i++) {
      const x = MX + i * (cw + gap), y = 1.85;
      card(s, x, y, cw, 4.6);
      s.addShape(pres.shapes.OVAL, { x: x + cw / 2 - 0.45, y: y + 0.3, w: 0.9, h: 0.9, fill: { color: COL.white }, line: { color: COL.cyan, width: 2 }, objectName: `Logo slot: ${cos[i][1]} (replace with official logo)` });
      T(s, cos[i][0], x + cw / 2 - 0.45, y + 0.3, 0.9, 0.9, { fontSize: 30, bold: true, color: COL.navy, align: "center", valign: "middle", fontFace: "Arial" });
      T(s, cos[i][1], x + 0.15, y + 1.35, cw - 0.3, 0.42, { fontSize: 20, bold: true, align: "center", valign: "middle" });
      T(s, cos[i][2], x + 0.22, y + 1.95, cw - 0.44, 1.2, { fontSize: 14 });
      s.addShape(pres.shapes.LINE, { x: x + 0.22, y: y + 3.2, w: cw - 0.44, h: 0, line: { color: COL.border, width: 1 } });
      T(s, cos[i][3], x + 0.22, y + 3.32, cw - 0.44, 1.15, { fontSize: 14, color: COL.cyan });
    }
    T(s, "Sources: company newsrooms (PepsiCo, Jan 2026; Tata Steel, 2021), NobelPrize.org — see slide 25 notes. Replace monograms with official logos.", MX, 6.68, CW, 0.26, { fontSize: 10, italic: true, color: COL.slate });
    notes(s, 8);
  }

  // 09 — WHAT DO FAMOUS CEOs SAY?
  {
    const s = contentSlide(9, "CHAPTER 2 · AI IS EVERYWHERE", "What Do Famous CEOs Say About AI?");
    const q = [
      ["Sundar Pichai", "CEO, Google", "“AI is probably the most important thing humanity has ever worked on. I think of it as something more profound than electricity or fire.”", "WEF Davos · Jan 2018", "Innovation & safety", "Harness the benefits, minimise the downsides — and cooperate globally on AI risks."],
      ["Satya Nadella", "CEO, Microsoft", "“The future we will invent is a choice we make, not something that just happens.”", "VivaTech Paris · May 2018", "Responsible development", "Big tech has a “tremendous responsibility”; privacy is a human right."],
      ["Jensen Huang", "CEO, NVIDIA", "“You’re not going to lose your job to an AI, but you’re going to lose your job to someone who uses AI.”", "Milken Global Conference · May 2025", "AI adoption", "Every job will be affected — so learn to use AI well."],
    ];
    const cw = 3.85, gap = (CW - 3 * cw) / 2;
    for (let i = 0; i < 3; i++) {
      const x = MX + i * (cw + gap), y = 1.8;
      card(s, x, y, cw, 4.7);
      await iconCircle(s, "FaUser", x + 0.3, y + 0.3, 0.72, { color: HEX.muted });
      T(s, q[i][0], x + 1.18, y + 0.3, cw - 1.4, 0.4, { fontSize: 19, bold: true, valign: "middle" });
      T(s, q[i][1], x + 1.18, y + 0.7, cw - 1.4, 0.3, { fontSize: 14, color: COL.cyan, valign: "middle" });
      T(s, q[i][2], x + 0.3, y + 1.25, cw - 0.6, 1.75, { fontSize: 16, italic: true });
      T(s, q[i][3], x + 0.3, y + 2.7, cw - 0.6, 0.3, { fontSize: 12, color: COL.muted, bold: true });
      card(s, x + 0.2, y + 3.1, cw - 0.4, 1.42, { fill: COL.navy, line: COL.navy, r: 0.08 });
      T(s, [{ text: "PERSPECTIVE · PARAPHRASED", options: { fontSize: 10, bold: true, color: COL.muted, charSpacing: 1, breakLine: true } }, { text: q[i][4], options: { fontSize: 14, bold: true, color: COL.cyan, breakLine: true } }, { text: q[i][5], options: { fontSize: 14, color: COL.white } }], x + 0.35, y + 3.2, cw - 0.7, 1.25, { valign: "top", paraSpaceAfter: 2 });
    }
    T(s, "Quotes verified against original reports: World Economic Forum (Pichai), CNBC (Nadella, Huang). Links in slide 25 notes.", MX, 6.72, CW, 0.26, { fontSize: 10, italic: true, color: COL.slate });
    notes(s, 9);
  }

  // 10 — OPPORTUNITY AND RESPONSIBILITY
  {
    const s = contentSlide(10, "CHAPTER 2 · AI IS EVERYWHERE", "AI — Opportunity and Responsibility");
    const sides = [
      { t: "OPPORTUNITIES", c: COL.cyan, hex: HEX.cyan, ic: "FaLightbulb", items: [["FaBookOpen", "Faster, personalised learning"], ["FaPalette", "New creative possibilities"], ["FaGears", "Automation of repetitive work"], ["FaFlask", "Scientific discovery"], ["FaChartLine", "Higher productivity"]] },
      { t: "CHALLENGES", c: COL.amber, hex: HEX.amber, ic: "FaTriangleExclamation", items: [["FaQuestion", "Incorrect answers (hallucinations)"], ["FaLock", "Privacy risks with personal data"], ["FaCopyright", "Copyright concerns"], ["FaScaleBalanced", "Bias from training data"], ["FaBriefcase", "Changes in employment"]] },
    ];
    const cw = 5.85, gap = CW - 2 * cw;
    for (let i = 0; i < 2; i++) {
      const sd = sides[i], x = MX + i * (cw + gap), y = 1.8;
      card(s, x, y, cw, 3.85, { line: sd.c });
      await iconCircle(s, sd.ic, x + 0.3, y + 0.25, 0.62, { color: sd.hex, ring: sd.c });
      T(s, sd.t, x + 1.1, y + 0.25, cw - 1.4, 0.62, { fontSize: 20, bold: true, color: sd.c, charSpacing: 2, valign: "middle", fontFace: "Arial" });
      for (let j = 0; j < 5; j++) {
        const yy = y + 1.1 + j * 0.53;
        s.addImage({ data: await icon(sd.items[j][0], sd.hex), x: x + 0.42, y: yy + 0.08, w: 0.28, h: 0.28 });
        T(s, sd.items[j][1], x + 0.95, yy, cw - 1.2, 0.44, { fontSize: 16, valign: "middle" });
      }
    }
    T(s, "RESPONSIBLE AI USE", MX, 5.88, CW, 0.3, { fontSize: 12, bold: true, color: COL.muted, charSpacing: 3, align: "center" });
    const rules = [["Verify", "check facts"], ["Protect", "your data"], ["Credit", "be honest"], ["Think", "first, yourself"]];
    const rw = 2.6, rg = (CW - 4 * rw) / 3;
    rules.forEach(([a, b], k) => {
      const x = MX + k * (rw + rg);
      chip(s, "", x, 6.24, rw, 0.5, {});
      T(s, [{ text: a + "  ", options: { bold: true, color: COL.cyan } }, { text: b, options: { color: COL.white } }], x, 6.24, rw, 0.5, { fontSize: 15, align: "center", valign: "middle" });
    });
    notes(s, 10);
  }

  // 11–15 — TOOL SHOWCASE
  addSection(11);
  const TOOLS = {
    11: { kick: "CHAPTER 3 · AI TOOLS SHOWCASE · 1 / 5", title: "Think & Learn", demo: "DEMO  Explain Newton’s three laws of motion in simple Marathi — with examples and practice questions",
      tools: [
        { m: "C", name: "ChatGPT", by: "OpenAI · chatgpt.com", purpose: "AI assistant to ask, learn, write and brainstorm", use: "Understand a tough Physics topic step by step, in your own language", prompt: "Explain Newton’s three laws of motion in simple Marathi. Give one daily-life example for each law and end with 5 practice questions." },
        { m: "G", name: "Google Gemini", by: "Google · gemini.google.com", purpose: "Google’s AI assistant, connected with Google apps", use: "Turn the explanation into a quiz and revision notes", prompt: "Make a 10-question quiz on Newton’s laws for Class 11, with answers. Explain the trickiest one in Marathi." },
      ] },
    12: { kick: "CHAPTER 3 · AI TOOLS SHOWCASE · 2 / 5", title: "Research Like a Professional", demo: "VERIFY  Open the original link · prefer official, .gov, .edu or journal sources · cross-check two sources · check the date",
      tools: [
        { m: "N", name: "NotebookLM", by: "Google · notebooklm.google", purpose: "Research and notes grounded in the sources YOU upload", use: "Upload a study PDF and get a summary with citations to the exact pages", prompt: "Using only my uploaded Physics chapter PDF, summarise the key formulas and create 10 flashcards." },
        { m: "P", name: "Perplexity", by: "Perplexity AI · perplexity.ai", purpose: "AI answer engine that cites its web sources", use: "Discover reliable sources for a project, then open and check each one", prompt: "How do electric-vehicle batteries work? Give a simple answer with 3 reliable, cited sources." },
      ] },
    13: { kick: "CHAPTER 3 · AI TOOLS SHOWCASE · 3 / 5", title: "Turn Imagination into Design", demo: "DEMO  Create a professional poster for our college technology event",
      tools: [
        { m: "C", name: "Canva", by: "Canva · canva.com", purpose: "Online design platform with built-in AI tools", use: "Lay out the event poster: title, date, venue and a registration QR code", prompt: "Design a Tech Fest poster for S.M. Lohia Junior College: dark navy theme, robot and circuit visuals, date, venue, QR code." },
        { m: "F", name: "Adobe Firefly", by: "Adobe · firefly.adobe.com", purpose: "Adobe’s generative AI for images and effects", use: "Generate the poster’s key visual — then add text in Canva", prompt: "Human hand and robotic hand reaching toward a glowing circuit sphere, electric-blue neon, dark navy, no text.", image: "poster_concept.jpg" },
      ] },
    14: { kick: "CHAPTER 3 · AI TOOLS SHOWCASE · 4 / 5", title: "Create AI Videos and Voice", demo: "DEMO  Create a short cinematic robotics video with a voiceover — and label it as AI-generated",
      tools: [
        { m: "R", name: "Runway", by: "Runway · runwayml.com", purpose: "AI video generation and editing", use: "Generate an 8-second cinematic robot shot for a project teaser", prompt: "Cinematic slow dolly-in on a humanoid robot head, cyan eyes turn on, blue rim light, 16:9, 8 seconds.", image: "robot_cinematic.jpg" },
        { m: "E", name: "ElevenLabs", by: "ElevenLabs · elevenlabs.io", purpose: "AI voice: text-to-speech, voiceovers and dubbing", use: "Add a natural voiceover to the teaser — never clone a real voice without consent", prompt: "Voiceover: “Every great invention begins with a single question — what if?” Calm, confident, documentary tone." },
      ] },
    15: { kick: "CHAPTER 3 · AI TOOLS SHOWCASE · 5 / 5", title: "Build and Automate", demo: "KNOW THE DIFFERENCE  Copilot = coding assistance (helps you write code)  ·  Zapier = workflow automation (runs tasks between apps)",
      tools: [
        { m: "GC", name: "GitHub Copilot", by: "GitHub · github.com/features/copilot", purpose: "AI pair programmer inside your code editor", use: "Build a simple HTML student timetable, then read and edit the code", prompt: "Create an HTML page with my weekly timetable: Mon–Sat, 6 periods, dark blue theme.", code: true },
        { m: "Z", name: "Zapier", by: "Zapier · zapier.com", purpose: "Connects apps and automates workflows, mostly no-code", use: "Event registration that runs by itself, every time", prompt: "", flow: true },
      ] },
  };
  for (let n = 11; n <= 15; n++) {
    const d = TOOLS[n];
    const s = contentSlide(n, d.kick, d.title);
    // demo banner
    card(s, MX, 1.68, CW, 0.5, { fill: COL.navy, line: COL.blue, r: 0.25 });
    s.addImage({ data: await icon(n === 12 ? "FaListCheck" : n === 15 ? "FaScaleBalanced" : "FaPlay", HEX.cyan), x: MX + 0.25, y: 1.81, w: 0.24, h: 0.24 });
    const [lead, ...rest] = d.demo.split("  ");
    T(s, [{ text: lead + "   ", options: { bold: true, color: COL.cyan, charSpacing: 1 } }, { text: rest.join("  "), options: { color: COL.white } }], MX + 0.65, 1.68, CW - 0.9, 0.5, { fontSize: 14, valign: "middle" });

    const cw = 5.9, gap = CW - 2 * cw, y = 2.38, ch = 4.4;
    for (let i = 0; i < 2; i++) {
      const t = d.tools[i], x = MX + i * (cw + gap), ix = x + 0.3, iw = cw - 0.6;
      card(s, x, y, cw, ch);
      s.addShape(pres.shapes.OVAL, { x: ix, y: y + 0.28, w: 0.72, h: 0.72, fill: { color: COL.white }, line: { color: COL.cyan, width: 2 }, objectName: `Logo slot: ${t.name} (replace with official logo)` });
      T(s, t.m, ix, y + 0.28, 0.72, 0.72, { fontSize: t.m.length > 1 ? 18 : 24, bold: true, color: COL.navy, align: "center", valign: "middle", fontFace: "Arial" });
      T(s, t.name, ix + 0.9, y + 0.26, iw - 0.9, 0.44, { fontSize: 22, bold: true, valign: "middle", fontFace: "Arial" });
      T(s, t.by, ix + 0.9, y + 0.7, iw - 0.9, 0.3, { fontSize: 12, color: COL.muted, valign: "middle" });
      T(s, [{ text: "PURPOSE", options: { fontSize: 10, bold: true, color: COL.cyan, charSpacing: 2, breakLine: true } }, { text: t.purpose, options: { fontSize: 15 } }], ix, y + 1.18, iw, 0.62, { valign: "top" });
      T(s, [{ text: "USE CASE", options: { fontSize: 10, bold: true, color: COL.cyan, charSpacing: 2, breakLine: true } }, { text: t.use, options: { fontSize: 15 } }], ix, y + 1.88, iw, 0.84, { valign: "top" });
      // visual block
      const vy = y + 2.8, vh = 1.38;
      if (t.flow) {
        const steps = [["FaFileLines", "New Google Form response"], ["FaTableIcon", "Row added to Google Sheets"], ["FaPaperPlane", "Confirmation email sent"]];
        const sw = 1.55, sg = (iw - 3 * sw) / 2;
        for (let k = 0; k < 3; k++) {
          const sx = ix + k * (sw + sg);
          card(s, sx, vy, sw, vh, { fill: COL.navy, line: COL.blue, r: 0.1 });
          const nm = k === 1 ? "FaTableCells" : steps[k][0];
          s.addImage({ data: await icon(nm, HEX.cyan), x: sx + sw / 2 - 0.19, y: vy + 0.15, w: 0.38, h: 0.38 });
          T(s, steps[k][1], sx + 0.1, vy + 0.62, sw - 0.2, 0.7, { fontSize: 12, align: "center", valign: "top" });
          if (k < 2) s.addShape(pres.shapes.LINE, { x: sx + sw + 0.03, y: vy + vh / 2, w: sg - 0.06, h: 0, line: { color: COL.cyan, width: 1.5, endArrowType: "triangle" } });
        }
      } else {
        const pw = t.image || t.code ? iw - 2.45 : iw;
        card(s, ix, vy, pw, vh, { fill: COL.navy, line: COL.blue, r: 0.1, name: "Prompt mock-up" });
        T(s, "PROMPT", ix + 0.18, vy + 0.12, 1.2, 0.22, { fontSize: 10, bold: true, color: COL.cyan, charSpacing: 2 });
        T(s, t.prompt, ix + 0.18, vy + 0.36, pw - 0.36, vh - 0.44, { fontSize: t.image || t.code ? 12 : 14, italic: true, color: COL.white });
        if (t.image) {
          s.addImage({ path: IMG(t.image), x: ix + iw - 2.3, y: vy - 0.12, w: 2.3, h: 1.55, altText: "AI-generated concept" });
          T(s, "AI-generated", ix + iw - 2.3, vy + 1.13, 2.22, 0.26, { fontSize: 10, italic: true, color: COL.white, align: "right", valign: "middle" });
        }
        if (t.code) {
          card(s, ix + iw - 2.3, vy, 2.3, vh, { fill: COL.bg, line: COL.border, r: 0.08, name: "Code mock-up" });
          T(s, [
            { text: "<table>", options: { color: COL.cyan, breakLine: true } },
            { text: "  <tr><th>Mon</th>", options: { color: COL.white, breakLine: true } },
            { text: "      <th>Tue</th>…", options: { color: COL.white, breakLine: true } },
            { text: "  <tr><td>Physics", options: { color: COL.muted, breakLine: true } },
            { text: "</table>", options: { color: COL.cyan } },
          ], ix + iw - 2.18, vy + 0.12, 2.1, vh - 0.2, { fontSize: 11, fontFace: "Courier New" });
        }
      }
    }
    notes(s, n);
  }

  // 16 — THE WORLD OF ROBOTICS
  addSection(16);
  {
    const s = contentSlide(16, "CHAPTER 4 · FROM IDEAS TO REAL PROJECTS", "The World of Robotics");
    s.addImage({ path: IMG("robotics_lab.jpg"), x: MX, y: 1.8, w: 5.4, h: 4.77, altText: "AI-generated robotics lab" });
    await videoTag(s, MX + 0.2, 1.98, "15–20 s", 3.1);
    aiLabel(s, MX + 2.65, 6.6);
    const rx = 6.35, rw = W - MX - rx;
    T(s, [{ text: "Robotics ", options: { bold: true, color: COL.cyan } }, { text: "is designing machines that sense, decide and act in the real world." }], rx, 1.8, rw, 0.62, { fontSize: 17 });
    const parts = [
      ["FaSatelliteDish", "SENSE", "Sensors", "Eyes & ears — ultrasonic, IR, camera"],
      ["FaMicrochip", "THINK", "Microcontroller", "The brain — Arduino, ESP32"],
      ["FaGears", "ACT", "Motors", "Muscles — DC, servo, stepper"],
    ];
    const pw = 1.98, pg = (rw - 3 * pw) / 2;
    for (let i = 0; i < 3; i++) {
      const x = rx + i * (pw + pg), y = 2.6;
      card(s, x, y, pw, 2.2);
      await iconCircle(s, parts[i][0], x + 0.2, y + 0.2, 0.6);
      T(s, parts[i][1], x + 0.9, y + 0.25, pw - 1.0, 0.5, { fontSize: 14, bold: true, color: COL.cyan, valign: "middle", charSpacing: 2 });
      T(s, parts[i][2], x + 0.2, y + 0.92, pw - 0.35, 0.34, { fontSize: 15, bold: true });
      T(s, parts[i][3], x + 0.2, y + 1.3, pw - 0.35, 0.8, { fontSize: 13, color: COL.muted });
      if (i < 2) s.addShape(pres.shapes.LINE, { x: x + pw + 0.02, y: y + 1.1, w: pg - 0.04, h: 0, line: { color: COL.cyan, width: 1.5, endArrowType: "triangle" } });
    }
    T(s, [{ text: "Automation  ", options: { bold: true, color: COL.cyan } }, { text: "= doing a task again and again without human effort." }], rx, 4.97, rw, 0.36, { fontSize: 15 });
    card(s, rx, 5.45, rw, 1.12, { fill: COL.navy, line: COL.blue });
    const cmp = [["ROBOTICS", "a body that acts"], ["AI", "a mind that learns"], ["TOGETHER", "intelligent robots"]];
    const cw3 = rw / 3;
    cmp.forEach(([a, b], k) => T(s, [{ text: a, options: { fontSize: 12, bold: true, color: k === 2 ? COL.cyan : COL.muted, charSpacing: 2, breakLine: true } }, { text: b, options: { fontSize: 15, bold: true, color: COL.white } }], rx + k * cw3 + 0.2, 5.45, cw3 - 0.3, 1.12, { valign: "middle", align: "center" }));
    notes(s, 16);
  }

  // 17 — MY ROBOTICS PROJECT
  {
    const s = contentSlide(17, "CHAPTER 4 · MY ROBOTICS PROJECT", "Obstacle Avoiding Car with Radar System");
    await photoSlot(s, MX, 1.8, 5.3, 2.95, "Insert real project photo", "Your own photograph — not AI-generated");
    await photoSlot(s, MX, 4.95, 2.55, 1.65, "Photo 2", "Close-up of wiring");
    await photoSlot(s, MX + 2.75, 4.95, 2.55, 1.65, "Demo video", "Your recording", "FaPlay");
    const rx = 6.2, rw = W - MX - rx;
    T(s, "COMPONENTS", rx, 1.8, rw, 0.28, { fontSize: 12, bold: true, color: COL.cyan, charSpacing: 3 });
    const comps = [["FaMicrochip", "Arduino Uno", "the brain"], ["FaWaveSquare", "Ultrasonic sensor", "measures distance"], ["FaArrowsRotate", "Servo motor", "sweeps like a radar"], ["FaBolt", "Motor driver", "powers the wheels"]];
    const kw = (rw - 0.25) / 2;
    for (let i = 0; i < 4; i++) {
      const x = rx + (i % 2) * (kw + 0.25), y = 2.15 + Math.floor(i / 2) * 0.85;
      card(s, x, y, kw, 0.72);
      await iconCircle(s, comps[i][0], x + 0.13, y + 0.11, 0.5);
      T(s, [{ text: comps[i][1], options: { bold: true, fontSize: 15, breakLine: true } }, { text: comps[i][2], options: { fontSize: 12, color: COL.muted } }], x + 0.78, y + 0.06, kw - 0.88, 0.6, { valign: "middle" });
    }
    T(s, "HOW IT WORKS", rx, 3.95, rw, 0.28, { fontSize: 12, bold: true, color: COL.cyan, charSpacing: 3 });
    const steps = ["Servo sweeps the ultrasonic sensor left ↔ right", "Sensor measures distance from sound echoes", "Arduino compares it with a safe distance", "Car turns towards the clear side; scan shows as radar"];
    steps.forEach((st, k) => {
      const y = 4.3 + k * 0.38;
      s.addShape(pres.shapes.OVAL, { x: rx, y: y + 0.03, w: 0.28, h: 0.28, fill: { color: COL.blue }, line: { color: COL.blue } });
      T(s, String(k + 1), rx, y + 0.03, 0.28, 0.28, { fontSize: 11, bold: true, align: "center", valign: "middle" });
      T(s, st, rx + 0.42, y, rw - 0.42, 0.34, { fontSize: 14, valign: "middle" });
    });
    T(s, "WHAT I LEARNED", rx, 5.92, rw, 0.28, { fontSize: 12, bold: true, color: COL.cyan, charSpacing: 3 });
    const learn = ["Reading sensors", "Controlling motors", "Debugging hardware"];
    const lw = (rw - 0.4) / 3;
    learn.forEach((l, k) => chip(s, l, rx + k * (lw + 0.2), 6.24, lw, 0.42, { fontSize: 13, bold: false }));
    notes(s, 17);
  }

  // 18 — TECHNOLOGY IN OUR COLLEGE
  {
    const s = contentSlide(18, "CHAPTER 4 · FROM IDEAS TO REAL PROJECTS", "Technology in Our College");
    T(s, "Digital work for S.M. Lohia Junior College — insert your real screenshots in each frame.", MX, 1.62, CW, 0.34, { fontSize: 15, color: COL.muted });
    const tw = 3.85, tg = (CW - 3 * tw) / 2, th = 2.2;
    await photoSlot(s, MX, 2.1, tw, th, "College Digital Profile", "Insert screenshot", "FaSchool");
    await photoSlot(s, MX + tw + tg, 2.1, tw, th, "College Information App", "Insert phone screenshot", "FaMobileScreen");
    await photoSlot(s, MX + 2 * (tw + tg), 2.1, tw, th, "Website Concept", "Insert screenshot", "FaLaptopCode");
    const bw = (CW - tg) / 2;
    await photoSlot(s, MX, 4.5, bw, th, "College Introduction Animation", "Insert your video", "FaFilm");
    const x = MX + bw + tg, y = 4.5;
    card(s, x, y, bw, th, { fill: COL.navy, line: COL.blue });
    await iconCircle(s, "FaRocket", x + 0.3, y + 0.28, 0.66);
    T(s, "Digital Transformation Ideas", x + 1.15, y + 0.28, bw - 1.4, 0.66, { fontSize: 18, bold: true, valign: "middle" });
    T(s, [
      { text: "QR-based digital notice board", options: { bullet: true, breakLine: true } },
      { text: "Online lab & library booking", options: { bullet: true, breakLine: true } },
      { text: "Student project showcase website", options: { bullet: true } },
    ], x + 0.35, y + 1.1, bw - 0.6, 1.0, { fontSize: 15, color: COL.white, paraSpaceAfter: 4 });
    notes(s, 18);
  }

  // 19 — THE AGE OF AI AGENTS
  {
    const s = contentSlide(19, "CHAPTER 4 · FROM IDEAS TO REAL PROJECTS", "The Age of AI Agents");
    const cmp = [
      ["FaComments", "AI CHATBOT", "You ask a question → it answers. The next steps are up to you."],
      ["FaRobot", "AI AGENT", "You give a goal → it plans, uses tools, takes steps, checks results and reports back."],
    ];
    const cw = 5.85, gap = CW - 2 * cw;
    for (let i = 0; i < 2; i++) {
      const x = MX + i * (cw + gap), y = 1.8;
      card(s, x, y, cw, 1.75, { line: i ? COL.cyan : COL.border });
      await iconCircle(s, cmp[i][0], x + 0.3, y + 0.3, 0.72);
      T(s, cmp[i][1], x + 1.25, y + 0.3, cw - 1.5, 0.4, { fontSize: 18, bold: true, color: i ? COL.cyan : COL.white, charSpacing: 2, valign: "middle" });
      T(s, cmp[i][2], x + 1.25, y + 0.75, cw - 1.5, 0.9, { fontSize: 15, color: COL.muted });
    }
    T(s, "AGENT WORKFLOW", MX, 3.85, CW, 0.28, { fontSize: 12, bold: true, color: COL.cyan, charSpacing: 3 });
    const wf = [["FaBullseye", "Goal"], ["FaSitemap", "Plan"], ["FaScrewdriverWrench", "Use tools"], ["FaClipboardCheck", "Check results"], ["FaUserCheck", "Human approval"], ["FaFlagCheckered", "Done"]];
    const ww = 1.72, wg = (CW - 6 * ww) / 5;
    for (let k = 0; k < 6; k++) {
      const x = MX + k * (ww + wg), y = 4.25, hum = k === 4;
      card(s, x, y, ww, 1.45, { fill: hum ? COL.navy : COL.card, line: hum ? COL.amber : COL.border, lineW: hum ? 2 : 1 });
      s.addImage({ data: await icon(wf[k][0], hum ? HEX.amber : HEX.cyan), x: x + ww / 2 - 0.22, y: y + 0.22, w: 0.44, h: 0.44 });
      T(s, wf[k][1], x + 0.08, y + 0.8, ww - 0.16, 0.5, { fontSize: 15, bold: true, align: "center", valign: "middle", color: hum ? COL.amber : COL.white });
      if (k < 5) s.addShape(pres.shapes.LINE, { x: x + ww + 0.03, y: y + 0.72, w: wg - 0.06, h: 0, line: { color: COL.cyan, width: 1.5, endArrowType: "triangle" } });
    }
    T(s, [{ text: "Example goal:  ", options: { bold: true, color: COL.cyan } }, { text: "“Organise our class science-exhibition schedule.” The agent drafts the timetable and emails — then waits for your approval before sending." }], MX, 5.95, CW, 0.62, { fontSize: 15 });
    notes(s, 19);
  }

  // 20 — FUTURE CAREER OPPORTUNITIES
  {
    const s = contentSlide(20, "CHAPTER 4 · FROM IDEAS TO REAL PROJECTS", "Future Career Opportunities");
    const cs = [
      ["FaBrain", "AI & Machine Learning", "Python · statistics · linear algebra · data handling"],
      ["FaRobot", "Robotics & Mechatronics", "Physics · electronics · Arduino / C++ · CAD"],
      ["FaShieldHalved", "Cybersecurity", "Networking basics · Linux · ethical hacking mindset"],
      ["FaMicrochip", "Electronics & VLSI", "Digital electronics · circuit theory · Verilog"],
      ["FaCloud", "Cloud Computing", "Linux · networking · AWS / Azure / Google Cloud basics"],
      ["FaNetworkWired", "Computer Networking", "TCP/IP · routing · network security"],
      ["FaIndustry", "Industrial Automation", "PLCs · sensors · control systems · SCADA"],
    ];
    const cw = 2.85, gap = (CW - 4 * cw) / 3, ch = 2.0;
    for (let i = 0; i < 7; i++) {
      const row = Math.floor(i / 4), col = i % 4;
      const x = MX + col * (cw + gap) + (row ? (cw + gap) / 2 : 0), y = 1.8 + row * (ch + 0.25);
      card(s, x, y, cw, ch);
      await iconCircle(s, cs[i][0], x + 0.25, y + 0.25, 0.62);
      T(s, cs[i][1], x + 1.0, y + 0.22, cw - 1.15, 0.68, { fontSize: 16, bold: true, valign: "middle" });
      T(s, [{ text: "START WITH", options: { fontSize: 10, bold: true, color: COL.cyan, charSpacing: 2, breakLine: true } }, { text: cs[i][2], options: { fontSize: 14, color: COL.muted } }], x + 0.25, y + 1.05, cw - 0.45, 1.0, { valign: "top" });
    }
    T(s, "Strong fundamentals matter more than salary promises — and your Class 11–12 Physics, Chemistry and Maths are the foundation.", MX, 6.35, CW, 0.32, { fontSize: 14, italic: true, color: COL.muted, align: "center" });
    notes(s, 20);
  }

  // 21 — START BUILDING TODAY
  addSection(21);
  {
    const s = contentSlide(21, "CHAPTER 5 · THE NEXT GENERATION", "Start Building Today");
    s.addImage({ path: IMG("students_build.jpg"), x: MX, y: 1.8, w: 5.2, h: 4.77, altText: "AI-generated students building a project" });
    aiLabel(s, MX + 2.45, 6.6, 2.7, "AI-generated · use real photos if available");
    const steps = [
      ["01", "LEARN", "30 minutes a day. NPTEL, Khan Academy, good YouTube courses."],
      ["02", "EXPERIMENT", "Simulate Arduino on Tinkercad Circuits; run Python on Google Colab."],
      ["03", "BUILD", "One small project a month — a website, an app, a line-follower robot."],
      ["04", "SHARE", "Put it on GitHub, show it at exhibitions, teach a friend."],
    ];
    const rx = 6.1, rw = W - MX - rx, sw = (rw - 0.3) / 2, sh = 2.25;
    for (let i = 0; i < 4; i++) {
      const x = rx + (i % 2) * (sw + 0.3), y = 1.8 + Math.floor(i / 2) * (sh + 0.27);
      card(s, x, y, sw, sh, { line: i === 3 ? COL.cyan : COL.border });
      T(s, steps[i][0], x + 0.3, y + 0.22, 1.2, 0.62, { fontSize: 36, bold: true, color: COL.blue, fontFace: "Arial", valign: "middle" });
      T(s, steps[i][1], x + 0.3, y + 0.88, sw - 0.5, 0.38, { fontSize: 18, bold: true, charSpacing: 2, valign: "middle" });
      T(s, steps[i][2], x + 0.3, y + 1.32, sw - 0.55, 0.85, { fontSize: 15, color: COL.muted });
    }
    notes(s, 21);
  }

  // 22 — LIVE AI DEMONSTRATION
  {
    const s = contentSlide(22, "CHAPTER 5 · THE NEXT GENERATION", "Live AI Demonstration");
    const lw = 5.6;
    const st = [["FaComments", "Ask", "Type a real question"], ["FaChalkboardUser", "Explain", "Get a simple explanation"], ["FaSitemap", "Diagram", "Ask for a simple diagram"], ["FaListCheck", "Quiz", "Generate a quiz question"]];
    for (let k = 0; k < 4; k++) {
      const y = 1.8 + k * 0.78;
      await iconCircle(s, st[k][0], MX, y, 0.6);
      T(s, [{ text: `${k + 1}. ${st[k][1]}   `, options: { bold: true, fontSize: 17 } }, { text: st[k][2], options: { fontSize: 15, color: COL.muted } }], MX + 0.8, y, lw - 0.8, 0.6, { valign: "middle" });
    }
    card(s, MX, 5.0, lw, 1.6, { fill: COL.navy, line: COL.cyan, name: "Live prompt" });
    T(s, "TRY THIS PROMPT", MX + 0.25, 5.13, 3, 0.26, { fontSize: 10, bold: true, color: COL.cyan, charSpacing: 2 });
    T(s, "“Explain why the sky is blue for a Class 11 student in 5 lines, draw a simple diagram, and make one MCQ.”", MX + 0.25, 5.42, lw - 0.5, 1.1, { fontSize: 16, italic: true });
    // fallback window
    const fx = 6.6, fw = W - MX - fx, fy = 1.8, fh = 4.8;
    card(s, fx, fy, fw, fh, { fill: COL.card, line: COL.border, r: 0.1, name: "Offline fallback (replace with real screenshot)" });
    [0, 1, 2].forEach((k) => s.addShape(pres.shapes.OVAL, { x: fx + 0.22 + k * 0.22, y: fy + 0.18, w: 0.13, h: 0.13, fill: { color: k === 0 ? COL.amber : COL.slate }, line: { color: k === 0 ? COL.amber : COL.slate } }));
    T(s, "OFFLINE FALLBACK · prepared answer", fx + 0.95, fy + 0.1, fw - 1.15, 0.3, { fontSize: 10, bold: true, color: COL.muted, charSpacing: 1, valign: "middle", align: "right" });
    T(s, "Sunlight contains all colours. Air molecules scatter short wavelengths (blue) much more than long ones (red) — Rayleigh scattering. So scattered blue light reaches our eyes from every direction.", fx + 0.3, fy + 0.55, fw - 0.6, 1.3, { fontSize: 14 });
    // mini diagram: sun → air → eye
    const dy = fy + 2.05;
    s.addShape(pres.shapes.OVAL, { x: fx + 0.45, y: dy, w: 0.7, h: 0.7, fill: { color: COL.amber }, line: { color: COL.amber } });
    T(s, "Sun", fx + 0.3, dy + 0.75, 1.0, 0.26, { fontSize: 11, align: "center", color: COL.muted });
    s.addShape(pres.shapes.LINE, { x: fx + 1.25, y: dy + 0.35, w: 1.1, h: 0, line: { color: COL.white, width: 2, endArrowType: "triangle" } });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: fx + 2.45, y: dy - 0.1, w: 1.5, h: 0.9, rectRadius: 0.2, fill: { color: COL.blue, transparency: 60 }, line: { color: COL.cyan, width: 1 } });
    T(s, "Air molecules", fx + 2.45, dy + 0.85, 1.5, 0.26, { fontSize: 11, align: "center", color: COL.muted });
    [[-0.9, -0.6], [0.0, -0.75], [0.9, -0.6]].forEach(([dx, dyy], k) => s.addShape(pres.shapes.LINE, { x: fx + 3.2, y: dy + 0.35 + Math.min(0, dyy), w: Math.abs(dx) || 0.001, h: Math.abs(dyy), flipH: dx < 0, flipV: dyy < 0, line: { color: COL.cyan, width: 1.5, endArrowType: "triangle" } }));
    s.addShape(pres.shapes.LINE, { x: fx + 4.05, y: dy + 0.35, w: 0.8, h: 0, line: { color: COL.cyan, width: 2, endArrowType: "triangle" } });
    s.addImage({ data: await icon("FaEye", HEX.white), x: fx + 4.95, y: dy + 0.13, w: 0.45, h: 0.45 });
    T(s, "Eye", fx + 4.8, dy + 0.75, 0.75, 0.26, { fontSize: 11, align: "center", color: COL.muted });
    card(s, fx + 0.25, fy + 3.3, fw - 0.5, 1.3, { fill: COL.navy, line: COL.navy, r: 0.08 });
    T(s, [{ text: "MCQ  ", options: { bold: true, color: COL.cyan } }, { text: "Which colour of sunlight is scattered most by air molecules?", options: { breakLine: true } }, { text: "(a) Red   (b) Yellow   (c) Blue   (d) Orange      Answer: (c)", options: { color: COL.muted } }], fx + 0.45, fy + 3.38, fw - 0.9, 1.15, { fontSize: 14, valign: "middle", paraSpaceAfter: 4 });
    notes(s, 22);
  }

  // 23 — IMAGINE THE FUTURE
  {
    const s = pres.addSlide({ masterName: "CINEMATIC", sectionTitle: CONTENT[22].chapter });
    s.addImage({ path: IMG("smart_city.jpg"), x: 0, y: 0, w: W, h: H, altText: "AI-generated futuristic smart city" });
    s.addImage({ path: IMG("fade_bottom.png"), x: 0, y: 2.6, w: W, h: 4.9 });
    s.addText("CHAPTER 5 · THE NEXT GENERATION", { placeholder: "kicker" });
    s.addText("Imagine the Future", { placeholder: "title" });
    const kws = ["Smart cities", "Intelligent machines", "Robotics", "Future transportation", "Humans + AI together"];
    const kw = [1.75, 2.45, 1.45, 2.65, 2.75];
    let x = MX;
    kws.forEach((k, i) => { chip(s, k, x, 6.2, kw[i], 0.5, { fill: COL.bg, transparency: 30, line: COL.cyan, fontSize: 15 }); x += kw[i] + 0.2; });
    await videoTag(s, 9.98, 0.4, "10 s");
    aiLabel(s, 10.13, 7.08);
    notes(s, 23);
  }

  // 24 — THE FINAL MESSAGE
  {
    const s = pres.addSlide({ masterName: "STATEMENT", sectionTitle: CONTENT[23].chapter });
    s.addImage({ path: IMG("horizon.jpg"), x: 0, y: 0, w: W, h: H, altText: "AI-generated student facing a glowing city skyline" });
    s.addImage({ path: IMG("fade_top.png"), x: 0, y: 0, w: W, h: 4.6 });
    s.addText("THE FINAL MESSAGE", { placeholder: "kicker" });
    s.addText([{ text: "DON’T JUST USE TECHNOLOGY.", options: { breakLine: true } }, { text: "CREATE IT.", options: { color: COL.cyan } }],
      { placeholder: "title" });
    T(s, "The future is not just something we wait for.\nIt is something we can help create.", MX, 3.15, CW, 0.9, { fontSize: 20, align: "center", color: COL.white, italic: true });
    aiLabel(s, 10.13, 7.08);
    notes(s, 24);
  }

  // 25 — THANK YOU & Q&A
  {
    const s = pres.addSlide({ masterName: "CLOSING", sectionTitle: CONTENT[24].chapter });
    await iconCircle(s, "FaEarthAsia", W / 2 - 0.45, 1.05, 0.9);
    s.addText("THANK YOU", { placeholder: "title" });
    T(s, "Questions & Answers", MX, 3.55, CW, 0.55, { fontSize: 26, color: COL.cyan, bold: true, align: "center", valign: "middle" });
    s.addShape(pres.shapes.OVAL, { x: W / 2 - 0.06, y: 4.5, w: 0.12, h: 0.12, fill: { color: COL.cyan }, line: { color: COL.cyan } });
    T(s, "Samarth Nitin Patil", MX, 4.95, CW, 0.45, { fontSize: 22, bold: true, align: "center", valign: "middle" });
    T(s, "Class XII Science  ·  S.M. Lohia Junior College, Kolhapur, Maharashtra, India", MX, 5.42, CW, 0.4, { fontSize: 15, color: COL.muted, align: "center", valign: "middle" });
    T(s, "The future is not just something we wait for. It is something we can help create.", MX, 6.55, CW, 0.32, { fontSize: 12, italic: true, color: COL.slate, align: "center" });
    notes(s, 25);
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  await addTransitions(OUT);
  fs.writeFileSync(path.join(__dirname, "qa", "meta.json"), JSON.stringify({ slides: CONTENT, refs: REFS }, null, 2));
  console.log("wrote", OUT);
}

// pptxgenjs can't write slide transitions: add a smooth fade to every slide
// (<p:transition> goes right after <p:clrMapOvr>, before any <p:timing>).
async function addTransitions(file) {
  const JSZip = require(require.resolve("jszip", { paths: [require.resolve("pptxgenjs")] }));
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  for (const name of Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))) {
    let xml = await zip.file(name).async("string");
    if (!xml.includes("<p:transition")) {
      xml = xml.replace("</p:clrMapOvr>", '</p:clrMapOvr><p:transition spd="med"><p:fade/></p:transition>');
      zip.file(name, xml);
    }
  }
  fs.writeFileSync(file, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}

build().catch((e) => { console.error(e); process.exit(1); });
