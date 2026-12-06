# THE FUTURE IS NOW — cinematic 25-slide presentation

**Artificial Intelligence, Robotics & Digital Innovation: A Journey into the World of Tomorrow**
Presenter: Samarth Nitin Patil · Class XII Science · S.M. Lohia Junior College, Kolhapur

| File | What it is |
|---|---|
| `The-Future-Is-Now.pptx` | The editable 16:9 deck. Open it in PowerPoint, Keynote or Google Slides. Spoken-Marathi speaker notes are on every slide. |
| `The-Future-Is-Now.pdf` | PDF copy of the deck (25 pages, 16:9, 200 DPI). It **opens full-screen like a slideshow**, one slide per screen with fade transitions, in viewers that support this (e.g. Adobe Acrobat; press Esc to leave). Videos and speaker notes are only in the `.pptx`. |
| `slideshow/index.html` | **Browser slideshow.** Move with ← → or click, F for full screen, N for speaker notes (Marathi notes, next-slide preview and a timer), G for an overview of all slides. Works offline: open the file, or run `npm run present`. |
| `SCRIPT.md` | Production script for each slide: exact on-screen text, main visual, image and video prompts, Marathi notes, practical example, transition, and references. |
| `preview.jpg` | Contact sheet of all 25 slides. |

## Built with GitHub skills
The deck follows the **pptx skill** from [`anthropics/skills`](https://github.com/anthropics/skills/tree/main/skills/pptx). A vendored copy is in `skill/`, Apache-2.0, and the commit is pinned in `skill/SOURCE_COMMIT`. The build steps:

1. **Structured deck.** `pptxgenjs` builds a named theme (navy/black, electric blue, cyan, white), then reusable slide layouts (`CONTENT`, `TITLE`, `CINEMATIC`, `STATEMENT`, `CLOSING`), then one section per chapter, then named title and kicker placeholders. Because of this you can restyle the deck from *Design → Variants* or the Slide Master.
2. **`applyTheme()`** from the skill writes the theme colours into the file.
3. **`validate.py`** from the skill runs the schema, relationship and content-type checks. They all pass.
4. **Visual QA.** LibreOffice isn't available in this sandbox, so `qa/render.py` renders each slide to an image. It uses fonts with the same widths as Arial and Calibri (Arimo and Carlito) and reports any text overflow or element that runs off the slide.

## Rebuild
```bash
cd presentation
npm install
pip install python-pptx lxml defusedxml Pillow fonttools img2pdf
npm run assets     # crop the AI images and render the gradient overlays
npm run build      # build the .pptx and regenerate SCRIPT.md
npm run validate   # the skill's validator
npm run render     # PNG renders + overflow report in qa/renders/
npm run pdf        # export The-Future-Is-Now.pdf (opens full-screen)
npm run slideshow  # rebuild slideshow/ images + notes
npm run present    # serve the slideshow on http://localhost:8080
```
Edit the slide text and layout in `build.js`. Edit the speaker notes, visuals and prompts in `content.js`. Edit the sources in `references.js`.

## Before you present
- **Slide 17 (robotics project) and slide 18 (college work)** only have dashed frames where your *real* photos, screenshots and videos go. No AI images are used there.
- **Video slots** are on slides 1, 4, 16 and 23. The prompts are in the notes and in `SCRIPT.md`. Insert each clip with *Insert → Video*, then delete the small "VIDEO SLOT" tag.
- **Logos.** The white monogram circles on slides 8 and 11–15 are logo slots. Replace them with official logos from each company's brand or press page.
- **Slide 22.** During rehearsal, swap the offline fallback panel for a real screenshot.
- Every AI-generated image has a small *AI-generated illustration* caption. Keep those captions.
