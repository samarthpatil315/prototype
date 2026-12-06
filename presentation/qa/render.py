"""Lightweight PPTX → PNG renderer for visual QA when LibreOffice isn't available.

Handles what build.js emits: layout/slide backgrounds, pictures (with alpha),
rect / roundRect / ellipse / line shapes, solid fills with alpha, dashed outlines,
and text frames (wrapping, alignment, anchors, bullets, line spacing).
Uses Arimo (metric-compatible with Arial) and Carlito (metric-compatible with
Calibri), so text-fit checks are trustworthy. It also prints an overflow report.

Usage: python3 qa/render.py dist/The-Future-Is-Now.pptx qa/out [slide numbers...]
"""
import io
import os
import re
import sys
import zipfile

from lxml import etree
from PIL import Image, ImageDraw, ImageFont

NS = {
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}
EMU = 914400
DPI = int(os.environ.get("RENDER_DPI", "120"))
HERE = os.path.dirname(os.path.abspath(__file__))
FS = os.path.join(HERE, "..", "node_modules", "@fontsource")
FONTS = {
    ("Arial", False, False): f"{FS}/arimo/files/arimo-latin-400-normal.woff",
    ("Arial", True, False): f"{FS}/arimo/files/arimo-latin-700-normal.woff",
    ("Arial", False, True): f"{FS}/arimo/files/arimo-latin-400-italic.woff",
    ("Arial", True, True): f"{FS}/arimo/files/arimo-latin-700-italic.woff",
    ("Calibri", False, False): f"{FS}/carlito/files/carlito-latin-400-normal.woff",
    ("Calibri", True, False): f"{FS}/carlito/files/carlito-latin-700-normal.woff",
    ("Calibri", False, True): f"{FS}/carlito/files/carlito-latin-400-italic.woff",
    ("Calibri", True, True): f"{FS}/carlito/files/carlito-latin-700-italic.woff",
    ("Courier New", False, False): "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    ("Courier New", True, False): "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
}
_font_cache = {}
_cmap_cache = {}
FALLBACK = {False: "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", True: "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"}


def has_glyph(f, ch):
    """True if the PIL font f has a glyph for ch (uses the font file's cmap)."""
    path = f.path
    if path not in _cmap_cache:
        from fontTools.ttLib import TTFont
        _cmap_cache[path] = set(TTFont(path).getBestCmap())
    return ord(ch) in _cmap_cache[path]


def segments(txt, f, bold):
    """Split txt into (text, font) runs, falling back to DejaVu for missing glyphs (e.g. arrows)."""
    out, cur, cur_f = [], "", f
    for ch in txt:
        g = f if ch.isspace() or has_glyph(f, ch) else ImageFont.truetype(FALLBACK[bold], f.size)
        if cur and g.path != cur_f.path:
            out.append((cur, cur_f))
            cur = ""
        cur_f = g
        cur += ch
    if cur:
        out.append((cur, cur_f))
    return out


def font(face, bold, italic, px):
    key = (face, bold, italic, px)
    if key not in _font_cache:
        p = FONTS.get((face, bold, italic)) or FONTS.get((face, bold, False)) or FONTS[("Calibri", bold, italic)]
        _font_cache[key] = ImageFont.truetype(p, max(1, int(round(px))))
    return _font_cache[key]


def q(tag):
    pre, t = tag.split(":")
    return "{%s}%s" % (NS[pre], t)


class Deck:
    def __init__(self, path):
        self.z = zipfile.ZipFile(path)
        pres = self.xml("ppt/presentation.xml")
        sz = pres.find("p:sldSz", NS)
        self.cx, self.cy = int(sz.get("cx")), int(sz.get("cy"))
        theme = self.xml("ppt/theme/theme1.xml")
        self.scheme = {}
        for el in theme.find(".//a:clrScheme", NS):
            name = etree.QName(el).localname
            c = el[0]
            self.scheme[name] = c.get("val") if c.get("val") and len(c.get("val")) == 6 else c.get("lastClr", "000000")
        self.scheme.update({"tx1": self.scheme["dk1"], "bg1": self.scheme["lt1"], "tx2": self.scheme["dk2"], "bg2": self.scheme["lt2"]})
        fonts = theme.find(".//a:fontScheme", NS)
        self.major = fonts.find("a:majorFont/a:latin", NS).get("typeface")
        self.minor = fonts.find("a:minorFont/a:latin", NS).get("typeface")
        rels = self.rels("ppt/presentation.xml")
        self.slides = [rels[s.get(q("r:id"))] for s in pres.find("p:sldIdLst", NS)]

    def xml(self, name):
        return etree.fromstring(self.z.read(name))

    def rels(self, part):
        d, b = os.path.split(part)
        rp = f"{d}/_rels/{b}.rels"
        out = {}
        if rp in self.z.namelist():
            for r in etree.fromstring(self.z.read(rp)):
                tgt = r.get("Target")
                out[r.get("Id")] = os.path.normpath(os.path.join(d, tgt)).replace("\\", "/") if not tgt.startswith("/") else tgt[1:]
        return out

    def color(self, parent):
        """Return (hex, alpha 0..1) from a fill/colour container or None."""
        if parent is None:
            return None
        for tag in ("a:srgbClr", "a:schemeClr"):
            c = parent.find(tag, NS)
            if c is not None:
                hx = c.get("val") if tag == "a:srgbClr" else self.scheme.get(c.get("val"), "FF00FF")
                al = c.find("a:alpha", NS)
                return hx, (int(al.get("val")) / 100000 if al is not None else 1.0)
        return None


def px(v):
    return v / EMU * DPI


def rgba(hx, a=1.0):
    return tuple(int(hx[i:i + 2], 16) for i in (0, 2, 4)) + (int(round(255 * a)),)


class Renderer:
    def __init__(self, deck):
        self.d = deck
        self.W, self.H = int(round(px(deck.cx))), int(round(px(deck.cy)))
        self.issues = []

    def render(self, idx):
        d = self.d
        spath = d.slides[idx]
        srels = d.rels(spath)
        layout = [v for v in srels.values() if "slideLayout" in v][0]
        lrels = d.rels(layout)
        img = Image.new("RGBA", (self.W, self.H), (0, 0, 0, 255))
        sx = d.xml(spath)
        lx = d.xml(layout)
        bg = sx.find("p:cSld/p:bg", NS)
        if bg is not None:
            self.background(img, bg, srels)
        else:
            lbg = lx.find("p:cSld/p:bg", NS)
            if lbg is not None:
                self.background(img, lbg, lrels)
        self.ctx = f"slide {idx + 1}"
        # layout: non-placeholder shapes + slide number
        for sp in lx.find("p:cSld/p:spTree", NS):
            ph = sp.find(".//p:nvPr/p:ph", NS)
            if ph is not None and ph.get("type") != "sldNum":
                continue
            self.shape(img, sp, lrels, idx, check=False)
        for sp in sx.find("p:cSld/p:spTree", NS):
            self.shape(img, sp, srels, idx)
        return img.convert("RGB")

    def background(self, img, bg, rels):
        bf = bg.find(".//a:blipFill", NS)
        if bf is not None:
            rid = bf.find("a:blip", NS).get(q("r:embed"))
            im = Image.open(io.BytesIO(self.d.z.read(rels[rid]))).convert("RGBA").resize((self.W, self.H))
            img.alpha_composite(im)
            return
        c = self.d.color(bg.find(".//a:solidFill", NS))
        if c:
            img.paste(Image.new("RGBA", img.size, rgba(*c)))

    def shape(self, img, sp, rels, idx, check=True):
        tag = etree.QName(sp).localname
        if tag not in ("sp", "pic", "cxnSp"):
            return
        xfrm = sp.find("p:spPr/a:xfrm", NS)
        if xfrm is None:
            return
        off, ext = xfrm.find("a:off", NS), xfrm.find("a:ext", NS)
        x, y = px(int(off.get("x"))), px(int(off.get("y")))
        w, h = px(int(ext.get("cx"))), px(int(ext.get("cy")))
        name = sp.find(".//p:cNvPr", NS).get("name")
        if check and (x < -1 or y < -1 or x + w > self.W + 1 or y + h > self.H + 1):
            self.issues.append(f"{self.ctx}: '{name}' extends past slide edge ({x/DPI:.2f},{y/DPI:.2f},{w/DPI:.2f},{h/DPI:.2f})")
        if tag == "pic":
            blip = sp.find(".//a:blip", NS)
            data = self.d.z.read(rels[blip.get(q("r:embed"))])
            im = Image.open(io.BytesIO(data)).convert("RGBA")
            src = sp.find(".//a:srcRect", NS)
            if src is not None and src.attrib:
                W0, H0 = im.size
                l, t = int(src.get("l", 0)) / 1e5 * W0, int(src.get("t", 0)) / 1e5 * H0
                r, b = int(src.get("r", 0)) / 1e5 * W0, int(src.get("b", 0)) / 1e5 * H0
                im = im.crop((int(l), int(t), int(W0 - r), int(H0 - b)))
            im = im.resize((max(1, int(round(w))), max(1, int(round(h)))))
            img.alpha_composite(im, (int(round(x)), int(round(y))))
            return
        sppr = sp.find("p:spPr", NS)
        geom = sppr.find("a:prstGeom", NS)
        prst = geom.get("prst") if geom is not None else "rect"
        fill = self.d.color(sppr.find("a:solidFill", NS))
        ln = sppr.find("a:ln", NS)
        lcol, lw, dash = None, 0, None
        if ln is not None and ln.find("a:noFill", NS) is None:
            lcol = self.d.color(ln.find("a:solidFill", NS))
            lw = max(1, px(int(ln.get("w", 12700))))
            pd = ln.find("a:prstDash", NS)
            dash = pd.get("val") if pd is not None else None
        layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
        dr = ImageDraw.Draw(layer)
        box = [x, y, x + w, y + h]
        if prst == "line":
            flipH = xfrm.get("flipH") == "1"
            flipV = xfrm.get("flipV") == "1"
            x1, x2 = (x + w, x) if flipH else (x, x + w)
            y1, y2 = (y + h, y) if flipV else (y, y + h)
            if lcol:
                dr.line([x1, y1, x2, y2], fill=rgba(*lcol), width=int(round(lw)))
                if ln.find("a:tailEnd", NS) is not None:
                    import math
                    ang = math.atan2(y2 - y1, x2 - x1)
                    s = 4 + lw * 2
                    pts = [(x2, y2), (x2 - s * math.cos(ang - 0.45), y2 - s * math.sin(ang - 0.45)), (x2 - s * math.cos(ang + 0.45), y2 - s * math.sin(ang + 0.45))]
                    dr.polygon(pts, fill=rgba(*lcol))
        elif w > 0 and h > 0:
            f = rgba(*fill) if fill else None
            o = rgba(*lcol) if lcol else None
            if prst == "ellipse":
                dr.ellipse(box, fill=f, outline=o, width=int(round(lw)) if o else 0)
            elif prst == "roundRect":
                av = sppr.find(".//a:gd", NS)
                adj = int(re.sub(r"\D", "", av.get("fmla"))) / 100000 if av is not None else 0.1667
                r = adj * min(w, h)
                if o and dash and dash != "solid":
                    dr.rounded_rectangle(box, radius=r, fill=f)
                    self.dashed_rect(dr, box, o, lw)
                else:
                    dr.rounded_rectangle(box, radius=r, fill=f, outline=o, width=int(round(lw)) if o else 0)
            else:
                dr.rectangle(box, fill=f, outline=o, width=int(round(lw)) if o else 0)
        img.alpha_composite(layer)
        tb = sp.find("p:txBody", NS)
        if tb is not None:
            self.text(img, tb, x, y, w, h, idx, name, check)

    def dashed_rect(self, dr, box, col, lw):
        x0, y0, x1, y1 = box
        seg, gap = 10, 6
        for (a, b, c, e) in [(x0, y0, x1, y0), (x1, y0, x1, y1), (x0, y1, x1, y1), (x0, y0, x0, y1)]:
            L = max(abs(c - a), abs(e - b))
            t = 0
            while t < L:
                t2 = min(L, t + seg)
                if a == c:
                    dr.line([a, b + t, a, b + t2], fill=col, width=int(round(lw)))
                else:
                    dr.line([a + t, b, a + t2, b], fill=col, width=int(round(lw)))
                t = t2 + gap

    def text(self, img, tb, x, y, w, h, idx, name, check):
        bp = tb.find("a:bodyPr", NS)
        ins = lambda k, dflt: px(int(bp.get(k))) if bp.get(k) is not None else px(dflt)
        l, t, r, b = ins("lIns", 91440), ins("tIns", 45720), ins("rIns", 91440), ins("bIns", 45720)
        anchor = bp.get("anchor", "t")
        aw = w - l - r
        lines = []  # (runs[(text,font,color)], width, height, align, spaceAfter)
        for p in tb.findall("a:p", NS):
            ppr = p.find("a:pPr", NS)
            algn = ppr.get("algn", "l") if ppr is not None else "l"
            lnspc = 1.0
            spcaft = 0
            bullet = False
            if ppr is not None:
                ls = ppr.find("a:lnSpc/a:spcPct", NS)
                if ls is not None:
                    lnspc = int(ls.get("val")) / 100000
                sa = ppr.find("a:spcAft/a:spcPts", NS)
                if sa is not None:
                    spcaft = int(sa.get("val")) / 100 / 72 * DPI
                bullet = ppr.find("a:buChar", NS) is not None or ppr.find("a:buAutoNum", NS) is not None
            words = []  # (word, font, color)
            maxpx = 0
            runs = [e for e in p if etree.QName(e).localname in ("r", "fld", "br")]
            for rn in runs:
                ln_ = etree.QName(rn).localname
                if ln_ == "br":
                    words.append(("\n", None, None))
                    continue
                rpr = rn.find("a:rPr", NS)
                sz = int(rpr.get("sz", 1800)) / 100 if rpr is not None else 18
                bold = rpr is not None and rpr.get("b") == "1"
                ital = rpr is not None and rpr.get("i") == "1"
                lat = rpr.find("a:latin", NS) if rpr is not None else None
                face = lat.get("typeface") if lat is not None else self.d.minor
                if face.startswith("+mj"):
                    face = self.d.major
                col = self.d.color(rpr.find("a:solidFill", NS)) if rpr is not None else None
                col = col or (self.d.scheme["dk1"], 1)
                spc = int(rpr.get("spc", 0)) / 100 / 72 * DPI if rpr is not None else 0
                f = font(face, bold, ital, sz / 72 * DPI)
                maxpx = max(maxpx, sz / 72 * DPI)
                txt = rn.findtext("a:t", default="", namespaces=NS)
                if ln_ == "fld":
                    txt = str(idx + 1)
                for part in re.split(r"(\s+)", txt):
                    if part:
                        for seg, sf in segments(part, f, bold):
                            words.append((seg, sf, col, spc))
            if not words:
                end = p.find("a:endParaRPr", NS)
                sz = int(end.get("sz", 1800)) / 100 if end is not None else 18
                lines.append(([], 0, sz / 72 * DPI * 1.2 * lnspc, algn, spcaft))
                continue
            indent = 0.3 * DPI if bullet else 0
            cur, curw = [], indent
            first = True

            def flush(last=False):
                nonlocal cur, curw, first
                while cur and cur[-1][0].isspace():
                    curw -= self.wlen(cur[-1])
                    cur.pop()
                lh = max([wd[1].size for wd in cur], default=maxpx) * 1.2 * lnspc
                lines.append(((["•"] if bullet and first else []) + cur, curw, lh, algn, spcaft if last else 0))
                cur, curw, first = [], indent, False

            for wd in words:
                if wd[0] == "\n":
                    flush()
                    continue
                wl = self.wlen(wd)
                if curw + wl > aw + 0.5 and cur and not wd[0].isspace():
                    flush()
                if wd[0].isspace() and not cur:
                    continue
                if check and wl > aw + 1 and not wd[0].isspace():
                    self.issues.append(f"{self.ctx}: word '{wd[0]}' wider than box '{name}'")
                cur.append(wd)
                curw += wl
            flush(last=True)
        total = sum(ln[2] + ln[4] for ln in lines)
        avail = h - t - b
        if check and total > avail + 2:
            sample = "".join(wd[0] for ln in lines[:1] for wd in ln[0] if isinstance(wd, tuple))[:40]
            self.issues.append(f"{self.ctx}: text overflows box '{name}' by {(total-avail)/DPI:.2f}in  «{sample}»")
        cy = y + t + (avail - total if anchor == "b" else (avail - total) / 2 if anchor == "ctr" else 0)
        dr = ImageDraw.Draw(img)
        for runs, lw_, lh, algn, sa in lines:
            cx = x + l + ((aw - lw_) if algn == "r" else (aw - lw_) / 2 if algn == "ctr" else 0)
            base = cy + lh * 0.82 / 1.2
            for wd in runs:
                if wd == "•":
                    dr.text((x + l, base), "•", font=font("Calibri", False, False, 16), fill=(255, 255, 255, 255), anchor="ls")
                    cx += 0.3 * DPI if algn == "l" else 0
                    continue
                if not wd[0].isspace():
                    if wd[3]:
                        xx = cx
                        for ch in wd[0]:
                            dr.text((xx, base), ch, font=wd[1], fill=rgba(*wd[2]), anchor="ls")
                            xx += wd[1].getlength(ch) + wd[3]
                    else:
                        dr.text((cx, base), wd[0], font=wd[1], fill=rgba(*wd[2]), anchor="ls")
                cx += self.wlen(wd)
            cy += lh + sa

    @staticmethod
    def wlen(wd):
        return wd[1].getlength(wd[0]) + (wd[3] * len(wd[0]) if wd[3] else 0)


def main():
    src, out = sys.argv[1], sys.argv[2]
    only = {int(a) for a in sys.argv[3:]}
    os.makedirs(out, exist_ok=True)
    d = Deck(src)
    rd = Renderer(d)
    for i in range(len(d.slides)):
        if only and (i + 1) not in only:
            continue
        rd.render(i).save(os.path.join(out, f"slide-{i+1:02d}.jpg"), quality=88)
    print(f"rendered {len(d.slides) if not only else len(only)} slides to {out}")
    print("\n".join(rd.issues) or "no overflow/edge issues detected")


if __name__ == "__main__":
    main()
