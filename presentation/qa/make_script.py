"""Generate SCRIPT.md — the full slide-by-slide production script — from the built
deck (exact on-screen text) and qa/meta.json (visuals, prompts, notes, sources)."""
import json
import os

from pptx import Presentation

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
deck = Presentation(os.path.join(ROOT, "The-Future-Is-Now.pptx"))
meta = json.load(open(os.path.join(HERE, "meta.json"), encoding="utf-8"))

SKIP = ("THE FUTURE IS NOW  ·  SAMARTH NITIN PATIL",)


def on_screen(slide):
    out = []
    for sh in slide.shapes:
        if not sh.has_text_frame or sh.name.startswith("Slide Number"):
            continue
        txt = "\n".join(p.text for p in sh.text_frame.paragraphs).strip()
        if not txt or txt in SKIP:
            continue
        if txt.startswith("VIDEO SLOT"):
            txt = f"[{txt}]"
        out.append(txt.replace("\n", " / ") if len(txt) < 140 else txt.replace("\n", " "))
    return out


lines = [
    "# THE FUTURE IS NOW — Slide-by-Slide Production Script",
    "",
    "**Artificial Intelligence, Robotics & Digital Innovation — A Journey into the World of Tomorrow**  ",
    "Presenter: Samarth Nitin Patil · Class XII Science · S.M. Lohia Junior College, Kolhapur, Maharashtra, India",
    "",
    "25 slides · 16:9 · 45–60 minutes · on-screen text in English · speaker notes in spoken Marathi with English technical terms.",
    "",
    "> This file is generated from `The-Future-Is-Now.pptx` (`npm run build`). The same speaker notes are embedded in the deck (PowerPoint → View → Notes).",
    "",
    "## Story arc",
    "",
    "| Chapter | Slides | Movement |",
    "|---|---|---|",
    "| 1 · The Beginning | 1–4 | Curiosity → Discovery |",
    "| 2 · AI Is Everywhere | 5–10 | Understanding → Real-world applications |",
    "| 3 · The 10 AI Tools Showcase | 11–15 | Learning → Creating → Building |",
    "| 4 · From Ideas to Real Projects | 16–20 | Inspiration → Practical innovation |",
    "| 5 · The Next Generation | 21–25 | Action → Inspiration |",
    "",
    "## Media checklist",
    "",
    "| Slot | Slide | Length | Source |",
    "|---|---|---|---|",
    "| Video 1 — Opening Earth & technology | 1 | 8 s | AI-generate (prompt below) |",
    "| Video 2 — AI explanation | 4 | 8 s | AI-generate (prompt below) |",
    "| Video 3 — Robotics demonstration | 16 | 15–20 s | AI-generate (prompt below) |",
    "| Runway demo clip | 14 | 8 s | AI-generate live or beforehand |",
    "| Real project demo video | 17 | 15–20 s | **Your own recording only** |",
    "| College intro animation | 18 | — | **Your own work only** |",
    "| Video 4 — Future smart city | 23 | 10 s | AI-generate (prompt below) |",
    "| Real project photos (×2) | 17 | — | **Your own photographs only** |",
    "| College screenshots (×4) | 18 | — | **Your own screenshots only** |",
    "| Official logos | 8, 11–15 | — | Replace monogram circles with logos from official brand/press pages |",
    "",
    "To insert a video: select the image or slot → **Insert → Video → This Device**, size it to the frame, set it to *Play automatically*, then delete the small “VIDEO SLOT” tag.",
    "",
    "---",
    "",
]

for i, slide in enumerate(deck.slides):
    m = meta["slides"][i]
    lines += [f"## Slide {m['n']:02d} — {m['title']}", "", f"*{m['chapter']}*", ""]
    lines += ["**On-screen text**", ""]
    lines += [f"- {t}" for t in on_screen(slide)]
    lines += ["", f"**Main visual** — {m['visual']}", ""]
    if m.get("imagePrompt"):
        lines += ["**Image generation prompt** (AI-generated; labelled on the slide)", "", f"> {m['imagePrompt']}", ""]
    if m.get("videoPrompt"):
        lines += ["**Video prompt**", "", f"> {m['videoPrompt']}", ""]
    lines += ["**Speaker notes (मराठी)**", ""]
    lines += [f"> {ln}" if ln.strip() else ">" for ln in m["say"].split("\n")]
    lines += ["", f"**उदाहरण / Practical example** — {m['example']}", "", f"**Transition →** {m['transition']}", "", "---", ""]

lines += ["## References", ""]
for r in meta["refs"]:
    lines.append(f"- **{r['id']}** (slide {r['slide']}) {r['text']}" + (f" — <{r['url']}>" if r["url"] else ""))
lines += [
    "",
    "## Honesty labels used in the deck",
    "",
    "- Every AI-generated image carries a small *AI-generated illustration* caption.",
    "- Slide 17 (robotics project) and slide 18 (college work) contain **no generated images**: only frames for real photos, screenshots and videos.",
    "- CEO quotations are verbatim from the cited reports; each “Perspective” box is labelled *paraphrased*.",
    "- No invented statistics: the only figures (40% cooling energy, +20% throughput, Nobel 2024, WEF Lighthouse) are sourced above.",
    "",
]
open(os.path.join(ROOT, "SCRIPT.md"), "w", encoding="utf-8").write("\n".join(lines))
print("wrote SCRIPT.md,", len(lines), "lines")
