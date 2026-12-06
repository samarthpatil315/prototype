"""Export The-Future-Is-Now.pptx to a 16:9 PDF (one page per slide).

LibreOffice isn't available in this environment, so each slide is rendered with
qa/render.py at high resolution and the images are packed into a PDF with exact
13.333 x 7.5 in pages. The PDF opens in full-screen presentation mode (one slide
per screen, fade transitions) in viewers that support it, e.g. Adobe Acrobat.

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

def make_presentation_mode(path):
    """Open in full-screen slideshow mode, one slide per screen, with fade transitions."""
    from pypdf import PdfReader, PdfWriter
    from pypdf.generic import ArrayObject, BooleanObject, DictionaryObject, FloatObject, NameObject

    reader = PdfReader(path)
    writer = PdfWriter(clone_from=reader)
    for page in writer.pages:
        page[NameObject("/Trans")] = DictionaryObject({
            NameObject("/Type"): NameObject("/Trans"),
            NameObject("/S"): NameObject("/Fade"),
            NameObject("/D"): FloatObject(0.6),
        })
    root = writer._root_object
    root[NameObject("/PageMode")] = NameObject("/FullScreen")
    root[NameObject("/PageLayout")] = NameObject("/SinglePage")
    root[NameObject("/ViewerPreferences")] = DictionaryObject({
        NameObject("/NonFullScreenPageMode"): NameObject("/UseThumbs"),
        NameObject("/DisplayDocTitle"): BooleanObject(True),
    })
    root[NameObject("/OpenAction")] = ArrayObject([writer.pages[0].indirect_reference, NameObject("/Fit")])
    writer.add_metadata(reader.metadata or {})
    with open(path, "wb") as f:
        writer.write(f)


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
make_presentation_mode(OUT)
print(f"wrote {OUT} ({len(pages)} pages, {os.path.getsize(OUT) / 1e6:.1f} MB)")
print("\n".join(rd.issues) or "no overflow/edge issues detected")
