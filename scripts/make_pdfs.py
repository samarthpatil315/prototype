#!/usr/bin/env python3
"""
Generates the downloadable PDFs for the college website:
  - assets/downloads/prospectus.pdf  (gated behind the enquiry form)
  - assets/downloads/notice-*.pdf    (one per entry in content/notices.json)

Also writes the real page count / file size back into content/notices.json so
the notice cards never advertise the wrong file size.

    python3 scripts/make_pdfs.py

Requires: reportlab, pillow  (pip install reportlab pillow)
"""
import io
import json
import os
import re
import textwrap
from datetime import date

from PIL import Image
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOWNLOADS = os.path.join(ROOT, "assets", "downloads")
os.makedirs(DOWNLOADS, exist_ok=True)

CREAM = HexColor("#F7F1E7")
PAPER = HexColor("#FBF7EF")
INK = HexColor("#1E1E1E")
BLUE = HexColor("#0B3D91")
BLUE_DEEP = HexColor("#072A66")
OCHRE = HexColor("#C8963E")
GREEN = HexColor("#2F4F3A")
MUTED = HexColor("#5C5548")
LINE = HexColor("#C9C0AE")

W, H = A4
M = 54  # page margin

with open(os.path.join(ROOT, "content", "site.json"), encoding="utf-8") as f:
    SITE = json.load(f)

ADDRESS = ", ".join([
    SITE["address"]["line1"], SITE["address"]["line2"],
    f'{SITE["address"]["city"]} {SITE["address"]["pin"]}',
    SITE["address"]["state"],
])


# --------------------------------------------------------------------------- #
# helpers
# --------------------------------------------------------------------------- #
def wrap(text, c, font, size, max_width):
    c.setFont(font, size)
    words, lines, line = text.split(), [], ""
    for word in words:
        trial = (line + " " + word).strip()
        if c.stringWidth(trial, font, size) <= max_width:
            line = trial
        else:
            if line:
                lines.append(line)
            line = word
    if line:
        lines.append(line)
    return lines


def draw_paragraph(c, text, x, y, width, font="Helvetica", size=10, leading=15,
                   color=INK, space_after=9):
    c.setFillColor(color)
    for line in wrap(text, c, font, size, width):
        c.setFont(font, size)
        c.drawString(x, y, line)
        y -= leading
    return y - space_after


def background(c, color):
    c.setFillColor(color)
    c.rect(0, 0, W, H, stroke=0, fill=1)


def footer(c, label):
    c.setStrokeColor(LINE)
    c.setLineWidth(0.5)
    c.line(M, 64, W - M, 64)
    c.setFont("Helvetica", 7.5)
    c.setFillColor(MUTED)
    c.drawString(M, 49, "Sou. S.M. Lohia Junior College · New Mahadwar Road, Kolhapur 416012")
    c.drawRightString(W - M, 49, label)


def cover_image(c, name, x, y, w, h):
    path = os.path.join(ROOT, "assets", "img", "src", f"{name}.jpg")
    if not os.path.exists(path):
        return False
    img = Image.open(path).convert("RGB")
    target_width = 1200
    if img.width > target_width:
        ratio = target_width / img.width
        img = img.resize((target_width, int(img.height * ratio)), Image.LANCZOS)
    buffer = io.BytesIO()
    img.save(buffer, format="JPEG", quality=72, optimize=True)
    buffer.seek(0)
    c.drawImage(ImageReader(buffer), x, y, w, h,
                preserveAspectRatio=False, mask="auto")
    return True


# --------------------------------------------------------------------------- #
# prospectus
# --------------------------------------------------------------------------- #
def prospectus():
    out = os.path.join(DOWNLOADS, "prospectus.pdf")
    c = canvas.Canvas(out, pagesize=A4)
    c.setTitle("Prospectus 2027–28 — Sou. S.M. Lohia Junior College, Kolhapur")
    c.setAuthor("Sou. S.M. Lohia Junior College")
    c.setSubject("Junior college prospectus — Science, Commerce, Arts and MCVC")

    # ---- cover
    background(c, BLUE_DEEP)
    cover_image(c, "hero-campus", 0, H * 0.47, W, H * 0.53)
    c.setFillColor(HexColor("#0A2350"))
    c.setFillAlpha(0.45)
    c.rect(0, H * 0.47, W, H * 0.53, stroke=0, fill=1)
    c.setFillAlpha(1)

    c.setFillColor(OCHRE)
    c.setFont("Helvetica", 8.5)
    c.drawString(M, H - 62, "THE NEW EDUCATION SOCIETY, KOLHAPUR")
    c.setFillColor(CREAM)
    c.setFont("Times-Roman", 10)
    c.drawRightString(W - M, H - 62, "PROSPECTUS 2027–28")

    c.setStrokeColor(OCHRE)
    c.setLineWidth(0.8)
    c.line(M, H - 78, M + 46, H - 78)

    c.setFillColor(HexColor("#FFFDF6"))
    c.setFont("Times-Roman", 40)
    c.drawString(M, 300, "Sou. S.M. Lohia")
    c.setFont("Times-Roman", 40)
    c.drawString(M, 258, "Junior College")

    c.setStrokeColor(HexColor("#6C86B8"))
    c.setLineWidth(0.5)
    c.line(M, 236, W - M, 236)

    c.setFillColor(HexColor("#EDE3D0"))
    c.setFont("Times-Italic", 15)
    c.drawString(M, 208, "Where Kolhapur’s next chapter begins.")

    c.setFillColor(HexColor("#C8D2E8"))
    c.setFont("Helvetica", 9)
    c.drawString(M, 172, "Science · Commerce · Arts · MCVC")
    c.drawString(M, 156, "Std. XI & XII  ·  Maharashtra State Board")
    c.drawString(M, 140, ADDRESS)
    c.drawString(M, 124, f'Phone {SITE["phone"]}  ·  neskolhapur.com')

    # ---- page 2: the college
    c.showPage()
    background(c, PAPER)
    c.setFillColor(OCHRE)
    c.setFont("Helvetica", 8)
    c.drawString(M, H - 58, "01 — THE COLLEGE")
    c.setFillColor(BLUE)
    c.setFont("Times-Roman", 26)
    c.drawString(M, H - 92, "A society’s legacy,")
    c.drawString(M, H - 122, "a college of its own.")

    y = H - 160
    y = draw_paragraph(
        c,
        "Sou. S.M. Lohia Junior College sits inside the New Education Society’s campus "
        "at Petala, off New Mahadwar Road, Kolhapur. The society founded its high school "
        "on 1 November 1969. The junior college followed in 1975, and has prepared students "
        "for the Maharashtra State Board examinations ever since.",
        M, y, W - 2 * M, "Times-Roman", 11.5, 18, INK, 14)
    y = draw_paragraph(
        c,
        "Today the college teaches Std. XI and XII across Science, Commerce and Arts, and runs "
        "the MCVC vocational programme alongside the three streams.",
        M, y, W - 2 * M, "Times-Roman", 11.5, 18, INK, 20)

    numbers = [("10", "Science divisions"), ("4", "Commerce divisions"), ("2", "Arts divisions"),
               ("16", "Classrooms"), ("8,528", "Library books"), ("23:1", "Student–teacher ratio")]
    c.setStrokeColor(LINE)
    c.setLineWidth(0.7)
    c.line(M, y, W - M, y)
    col_w = (W - 2 * M) / 3
    for i, (num, label) in enumerate(numbers):
        col, row = i % 3, i // 3
        x = M + col * col_w
        yy = y - 34 - row * 70
        c.setFillColor(BLUE)
        c.setFont("Times-Roman", 24)
        c.drawString(x, yy, num)
        c.setFillColor(MUTED)
        c.setFont("Helvetica", 8)
        c.drawString(x, yy - 14, label.upper())
    y = y - 34 - 2 * 70 - 10

    c.setFillColor(OCHRE)
    c.setFont("Helvetica", 8)
    c.drawString(M, y, "OUR SOCIETY")
    y -= 24
    y = draw_paragraph(
        c,
        "The college is managed by the New Education Society, Kolhapur — the body that founded "
        "the high school in 1969 and the junior college in 1975. Its campus at Petala is shared "
        "by both institutions. See neskolhapur.com.",
        M, y, W - 2 * M, "Times-Roman", 11, 17, INK, 6)

    footer(c, "Prospectus 2027–28 · 02")

    # ---- page 3: streams
    c.showPage()
    background(c, PAPER)
    c.setFillColor(OCHRE)
    c.setFont("Helvetica", 8)
    c.drawString(M, H - 58, "02 — THE STREAMS")
    c.setFillColor(BLUE)
    c.setFont("Times-Roman", 26)
    c.drawString(M, H - 92, "Three ways in, one campus.")
    y = H - 132

    streams = [
        ("Science", "10 divisions",
         "PCM and PCB. Physics, Chemistry and Mathematics or Biology, with English. "
         "Additional subjects: Electronics, Electrical, Mechanical and Auto."),
        ("Commerce", "4 divisions",
         "Accountancy, Economics, Organisation of Commerce & Management, with English "
         "and a second language. A vocational pathway through MCVC is available."),
        ("Arts", "2 divisions",
         "History, Geography, Economics and Political Science, with English and a second "
         "language. The smallest classes in the college."),
    ]
    for name, meta, body in streams:
        c.setFillColor(INK)
        c.setFont("Times-Roman", 18)
        c.drawString(M, y, name)
        c.setFillColor(MUTED)
        c.setFont("Helvetica", 8)
        c.drawRightString(W - M, y + 3, meta.upper())
        c.setStrokeColor(LINE)
        c.line(M, y - 8, W - M, y - 8)
        y = draw_paragraph(c, body, M, y - 26, W - 2 * M, "Helvetica", 10, 15, MUTED, 26)

    c.setFillColor(GREEN)
    c.rect(M, y - 128, W - 2 * M, 118, stroke=0, fill=1)
    c.setFillColor(CREAM)
    c.setFont("Times-Roman", 17)
    c.drawString(M + 20, y - 42, "MCVC — the vocational programme")
    c.setFont("Helvetica", 9)
    inner_y = y - 62
    for line in wrap(
        "Six trades: Accountancy & Auditing, Marketing & Salesmanship, Building Maintenance, "
        "Store Keeping, Banking and Office Management. Students receive a stipend of Rs 600 per month "
        "apprenticeship stipend under the Apprentice Act.",
        c, "Helvetica", 9, W - 2 * M - 40):
        c.drawString(M + 20, inner_y, line)
        inner_y -= 13
    c.setFillColor(OCHRE)
    c.setFont("Times-Roman", 13)
    c.drawString(M + 20, inner_y - 10, "Rs 600 / month stipend")

    # photo band
    band_y = 92
    band_h = 170
    half = (W - 2 * M - 10) / 2
    cover_image(c, "mcvc-workshop", M, band_y, half, band_h)
    cover_image(c, "life-library", M + half + 10, band_y, half, band_h)
    c.setFillColor(MUTED)
    c.setFont("Helvetica", 7)
    c.drawString(M, band_y - 12, "Office practice, MCVC · The reading room")
    c.drawRightString(W - M, band_y - 12, "Representative photographs")

    footer(c, "Prospectus 2027–28 · 03")

    # ---- page 4: admissions
    c.showPage()
    background(c, PAPER)
    c.setFillColor(OCHRE)
    c.setFont("Helvetica", 8)
    c.drawString(M, H - 58, "03 — ADMISSIONS")
    c.setFillColor(BLUE)
    c.setFont("Times-Roman", 26)
    c.drawString(M, H - 92, "The CAP, in four steps.")
    y = H - 136

    steps = [
        ("01", "Check the cut-offs", "Compare your percentage with the previous year’s closing figure. Science closed at 90.8% in 2022."),
        ("02", "Fill the CAP form", "Register on mahafyjcadmissions.in, verify documents and submit your preference list."),
        ("03", "Confirm the allotment", "Accept the seat on the portal within the round’s reporting window."),
        ("04", "Report to the college", "Carry originals and two sets of photocopies to the office; pay the fee after verification."),
    ]
    for num, title, body in steps:
        c.setFillColor(BLUE)
        c.setFont("Times-Roman", 14)
        c.drawString(M, y, num)
        c.setFillColor(INK)
        c.setFont("Times-Roman", 14)
        c.drawString(M + 28, y, title)
        y = draw_paragraph(c, body, M + 28, y - 18, W - 2 * M - 28, "Helvetica", 9.5, 14, MUTED, 18)

    c.setFillColor(INK)
    c.setFont("Times-Roman", 15)
    c.drawString(M, y, "Documents checklist")
    y -= 20
    docs = [
        "CAP allotment letter and application number",
        "Std. X marksheet and passing certificate",
        "School leaving certificate (original)",
        "Aadhaar card, domicile certificate",
        "Caste certificate and validity, if applicable",
        "Income certificate, if applying for a concession",
        "Four passport-size photographs",
        "Migration certificate, if Std. X was outside Maharashtra",
    ]
    c.setFont("Helvetica", 9.5)
    for doc in docs:
        c.setFillColor(OCHRE)
        c.circle(M + 3, y + 3, 1.6, stroke=0, fill=1)
        c.setFillColor(INK)
        c.drawString(M + 13, y, doc)
        y -= 16

    y -= 12
    c.setStrokeColor(LINE)
    c.line(M, y, W - M, y)
    y -= 24
    c.setFillColor(BLUE)
    c.setFont("Times-Roman", 15)
    c.drawString(M, y, "Contact")
    y -= 20
    c.setFillColor(INK)
    c.setFont("Helvetica", 10)
    c.drawString(M, y, ADDRESS)
    c.drawString(M, y - 15, f'Phone {SITE["phone"]}  ·  CAP portal: {SITE["capPortal"]}')
    c.setFillColor(MUTED)
    c.setFont("Helvetica", 8)
    c.drawString(M, y - 34, "Photographs in this prospectus are representative placeholders pending the college archive.")

    footer(c, "Prospectus 2027–28 · 04")
    c.showPage()
    c.save()
    return out


# --------------------------------------------------------------------------- #
# notice PDFs
# --------------------------------------------------------------------------- #
NOTICE_BODY = {
    "Exam": [
        "Students of the classes indicated above are requested to note the details of this circular. "
        "The timetable is displayed on the college notice board and is being shared with class teachers.",
        "Students must be seated fifteen minutes before the scheduled start of each paper. "
        "Any change in schedule will be announced by the office and posted on the website.",
    ],
    "Admission": [
        "Candidates allotted a seat at Sou. S.M. Lohia Junior College must complete the reporting "
        "formalities within the window announced by the state CAP cell.",
        "Carry the original documents listed on the admissions page of the college website, together "
        "with two sets of self-attested photocopies. Fees are collected only at the college office, "
        "after document verification.",
    ],
    "Event": [
        "Participation is open to students of Std. XI and XII across all streams. Interested students "
        "should register with the department or teacher named in the circular.",
        "The programme will be held on the campus. Parents are welcome; please report at the gate "
        "with photo identification.",
    ],
    "Urgent": [
        "This circular requires action within the stated period. Parents and students are requested "
        "to treat it as time-sensitive.",
        "For clarification, contact the college office on the number below during working hours.",
    ],
    "General": [
        "The information in this circular is issued by the college office for the attention of "
        "students and parents.",
        "For further details, contact the college office on the number below during working hours.",
    ],
}


def notice_pdf(notice):
    slug = re.sub(r"[^a-z0-9]+", "-", notice["title"].lower()).strip("-")[:48]
    out = os.path.join(DOWNLOADS, f"notice-{slug}.pdf")
    c = canvas.Canvas(out, pagesize=A4)
    c.setTitle(f'{notice["title"]} — Sou. S.M. Lohia Junior College')
    c.setAuthor("Sou. S.M. Lohia Junior College")

    background(c, PAPER)
    c.setFillColor(BLUE)
    c.rect(0, H - 96, W, 96, stroke=0, fill=1)
    c.setFillColor(CREAM)
    c.setFont("Times-Roman", 15)
    c.drawString(M, H - 46, "Sou. S.M. Lohia Junior College")
    c.setFont("Helvetica", 7.5)
    c.setFillColor(HexColor("#C8D2E8"))
    c.drawString(M, H - 62, "THE NEW EDUCATION SOCIETY, KOLHAPUR · AFFILIATED TO MSBSHSE")
    c.drawRightString(W - M, H - 46, "OFFICE CIRCULAR")
    c.drawRightString(W - M, H - 62, f'Phone {SITE["phone"]}')

    d = date.fromisoformat(notice["date"])
    c.setFillColor(OCHRE)
    c.setFont("Helvetica", 8)
    c.drawString(M, H - 130, notice["category"].upper())
    c.setFillColor(MUTED)
    c.drawRightString(W - M, H - 130, d.strftime("%d %B %Y").upper())

    c.setFillColor(INK)
    y = H - 168
    for line in wrap(notice["title"], c, "Times-Roman", 20, W - 2 * M):
        c.setFont("Times-Roman", 20)
        c.drawString(M, y, line)
        y -= 26

    c.setStrokeColor(LINE)
    c.setLineWidth(0.7)
    c.line(M, y + 4, W - M, y + 4)
    y -= 18

    c.setFillColor(INK)
    c.setFont("Helvetica", 10.5)
    for line in wrap(notice.get("summary", ""), c, "Helvetica", 10.5, W - 2 * M):
        c.drawString(M, y, line)
        y -= 16
    y -= 12

    for para in NOTICE_BODY.get(notice["category"], NOTICE_BODY["General"]):
        y = draw_paragraph(c, para, M, y, W - 2 * M, "Helvetica", 10, 16, INK, 12)

    y -= 20
    c.setFillColor(MUTED)
    c.setFont("Helvetica-Oblique", 8.5)
    for line in wrap(
        "Sample circular generated for the college website prototype. Replace it with the official "
        "signed circular before publication.", c, "Helvetica-Oblique", 8.5, W - 2 * M):
        c.drawString(M, y, line)
        y -= 12

    c.setFillColor(INK)
    c.setFont("Helvetica", 9)
    c.drawString(M, 110, "Principal / In-charge")
    c.setFillColor(MUTED)
    c.setFont("Helvetica", 8)
    c.drawString(M, 96, "Sou. S.M. Lohia Junior College")
    c.setStrokeColor(LINE)
    c.line(M, 88, M + 150, 88)

    footer(c, "Office circular")
    c.showPage()
    c.save()
    return out


def main():
    prospectus_path = prospectus()
    print(f"  ✓ {os.path.relpath(prospectus_path, ROOT)}")

    json_path = os.path.join(ROOT, "content", "notices.json")
    with open(json_path, encoding="utf-8") as f:
        payload = json.load(f)

    for notice in payload["notices"]:
        path = notice_pdf(notice)
        with open(path, "rb") as fh:
            data = fh.read()
        pages = data.count(b"/Type /Page") - data.count(b"/Type /Pages")
        kb = max(1, round(len(data) / 1024))
        notice["file"] = os.path.relpath(path, ROOT).replace(os.sep, "/")
        notice["pages"] = f"{pages} page{'s' if pages != 1 else ''} · {kb} KB"
        print(f"  ✓ {os.path.relpath(path, ROOT)} ({notice['pages']})")

    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)
        f.write("\n")


if __name__ == "__main__":
    main()
