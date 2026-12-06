"""Export The-Future-Is-Now.pptx to a 16:9 PDF (one page per slide).

LibreOffice isn't available in this environment, so each slide is rendered with
qa/render.py at high resolution and the images are packed into a PDF with exact
13.333 x 7.5 in pages.

Usage: python3 qa/make_pdf.py [dpi]
"""
import io
import os
import sys

DPI = int(sys.argv[1]) if len(sys.argv) > 1 else 200
os.environ["RENDER_DPI"] = str(DPI)

import img2pdf  # noqa: E402

from render import Deck, Renderer  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "The-Future-Is-Now.pptx")
OUT = os.path.join(ROOT, "The-Future-Is-Now.pdf")

deck = Deck(SRC)
rd = Renderer(deck)
pages = []
for i in range(len(deck.slides)):
    buf = io.BytesIO()
    rd.render(i).save(buf, format="JPEG", quality=90, optimize=True, dpi=(DPI, DPI))
    pages.append(buf.getvalue())

layout = img2pdf.get_layout_fun((img2pdf.in_to_pt(deck.cx / 914400), img2pdf.in_to_pt(deck.cy / 914400)))
with open(OUT, "wb") as f:
    f.write(img2pdf.convert(
        pages,
        layout_fun=layout,
        title="The Future Is Now — Artificial Intelligence, Robotics & Digital Innovation",
        author="Samarth Nitin Patil",
        subject="S.M. Lohia Junior College, Kolhapur",
        creator="presentation/qa/make_pdf.py",
    ))
print(f"wrote {OUT} ({len(pages)} pages, {os.path.getsize(OUT) / 1e6:.1f} MB)")
print("\n".join(rd.issues) or "no overflow/edge issues detected")
