#!/usr/bin/env python3
"""Generate test fixtures for ZeroPDF E2E tests."""
import os, io, zipfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader

ROOT = Path(__file__).resolve().parent
FIX = ROOT / "fixtures"
FIX.mkdir(parents=True, exist_ok=True)
FONT = ROOT.parent / "public" / "fonts" / "NotoSansKR-Regular.ttf"
assert FONT.exists(), FONT
pdfmetrics.registerFont(TTFont("NotoKR", str(FONT)))
FONT_PATH = str(FONT)

W, H = A4

def make_sample(path, variant=1, pages=2):
    c = canvas.Canvas(str(path), pagesize=A4)
    c.setTitle(f"Sample Document v{variant}")
    for p in range(1, pages + 1):
        # Heading
        c.setFont("NotoKR", 24)
        c.drawString(56, H - 80, f"Quarterly Report 2026 - V{variant}")
        c.setFont("NotoKR", 11)
        c.drawString(56, H - 106, f"Page {p} of {pages} / ZeroPDF test document")
        # Body text
        c.setFont("NotoKR", 12)
        y = H - 150
        lines = [
            "This document is used to test PDF conversion tools in ZeroPDF.",
            "이 문서는 제로피디에프의 PDF 변환 도구를 시험하기 위한 예제입니다.",
            "PDF 병합, 분할, 압축, OCR, 워터마크, 페이지 번호 기능을 검증합니다.",
            "Revenue increased by 25 percent compared to the previous quarter.",
            f"Revenue total: {120 + variant * 10} million KRW",
            "매출은 전분기 대비 25퍼센트 증가했습니다.",
        ]
        for ln in lines:
            c.drawString(56, y, ln)
            y -= 22
        # Bullets
        c.setFont("NotoKR", 12)
        y -= 10
        for b in ["Fast local processing", "파일 업로드 없음", "No sign-up required"]:
            c.drawString(72, y, f"- {b}")
            y -= 20
        # Table-like row using positioned text (3 columns)
        c.setFont("NotoKR", 12)
        ty = 330
        c.drawString(56, ty, "Item")
        c.drawString(240, ty, "Quantity")
        c.drawString(420, ty, "Amount")
        c.line(56, ty - 4, 540, ty - 4)
        rows = [("Notebook", "12", "144000"), ("Pen", "30", "45000"), ("Paper", "8", "32000")]
        for i, r in enumerate(rows):
            ry = ty - 24 - i * 22
            c.drawString(56, ry, r[0]); c.drawString(240, ry, r[1]); c.drawString(420, ry, r[2])
        # Second heading for markdown heading detection
        c.setFont("NotoKR", 18)
        c.drawString(56, 210, "Summary Notes")
        c.setFont("NotoKR", 11)
        c.drawString(56, 186, "1. First numbered point about results.")
        c.drawString(56, 168, "2. Second numbered point about next steps.")
        c.setFont("NotoKR", 9)
        c.drawString(56, 60, f"Confidential - internal use only - page {p}")
        c.showPage()
    c.save()

def make_scan_pdf(path, text_img_path=None):
    W2, H2 = 1200, 1600
    img = Image.new("RGB", (W2, H2), "white")
    d = ImageDraw.Draw(img)
    f_big = ImageFont.truetype(FONT_PATH, 92)
    f_mid = ImageFont.truetype(FONT_PATH, 64)
    d.text((110, 200), "HELLO ZEROPDF 2026", fill=(0, 0, 0), font=f_big)
    d.text((110, 340), "문서 인식 테스트", fill=(0, 0, 0), font=f_mid)
    d.text((110, 470), "OCR Korean English Test", fill=(0, 0, 0), font=f_mid)
    d.rectangle([100, 600, 1100, 610], fill=(0, 0, 0))
    d.text((110, 660), "The quick brown fox jumps over the lazy dog.", fill=(0, 0, 0), font=f_mid)
    # big noise-free blocks to increase size for compression
    d.rectangle([100, 800, 1100, 1300], outline=(30, 60, 120), width=6)
    for i in range(10):
        d.line([120, 840 + i * 45, 1080, 840 + i * 45], fill=(80, 80, 80), width=3)
    img.save(text_img_path or (FIX / "scan_text.png"))
    img.save(path, "PDF", resolution=150.0)

def make_images():
    # img1.jpg: gradient + shapes, 900x650
    im = Image.new("RGB", (900, 650), (240, 244, 248))
    d = ImageDraw.Draw(im)
    for i in range(0, 650, 5):
        d.line([0, i, 900, i], fill=(60 + i // 6, 90 + i // 8, 140 + i // 10))
    d.ellipse([250, 180, 650, 500], fill=(225, 29, 72))
    f = ImageFont.truetype(FONT_PATH, 54)
    d.text((280, 300), "ZeroPDF", fill="white", font=f)
    im.save(FIX / "img1.jpg", "JPEG", quality=92)
    # img2.png: white bg with colored rects
    im2 = Image.new("RGB", (700, 900), "white")
    d2 = ImageDraw.Draw(im2)
    d2.rectangle([40, 40, 660, 160], fill=(30, 64, 175))
    d2.text((70, 70), "Second Image", fill="white", font=ImageFont.truetype(FONT_PATH, 56))
    for i in range(5):
        d2.rectangle([60, 220 + i * 120, 640, 300 + i * 120], fill=(230, 240, 255))
    im2.save(FIX / "img2.png")
    # img3.webp
    im3 = im.rotate(90, expand=True)
    im3.save(FIX / "img3.webp", "WEBP", quality=88)
    # book spread: left page text, dark gutter at 50%, right page text
    im4 = Image.new("RGB", (1400, 1000), (250, 250, 245))
    d4 = ImageDraw.Draw(im4)
    f4 = ImageFont.truetype(FONT_PATH, 46)
    for side, x0 in [("left", 80), ("right", 780)]:
        for i in range(10):
            d4.line([x0, 160 + i * 70, x0 + 520, 160 + i * 70], fill=(30, 30, 30), width=10)
        d4.text((x0, 120), f"{side} page", fill=(0, 0, 0), font=f4)
    # gutter shadow
    for i in range(70):
        shade = 220 - int(180 * (1 - abs(i - 35) / 35))
        d4.line([700 + i - 35, 0, 700 + i - 35, 1000], fill=(shade, shade, shade), width=1)
    im4.save(FIX / "book_spread.jpg", "JPEG", quality=90)

def make_docx():
    from docx import Document
    from docx.shared import Inches, Pt
    doc = Document()
    doc.add_heading("Word to PDF Test Document", level=1)
    doc.add_paragraph("This is a plain paragraph in English with bold words: ")
    p = doc.add_paragraph()
    r = p.add_run("Bold text")
    r.bold = True
    p.add_run(" and normal text for conversion testing.")
    doc.add_heading("한국어 문단", level=2)
    doc.add_paragraph("이 문서는 워드 PDF 변환 도구를 테스트하기 위해 만들었습니다. 한국어 텍스트도 문제없이 렌더링되어야 합니다.")
    doc.add_paragraph("First bullet item", style="List Bullet")
    doc.add_paragraph("Second bullet item", style="List Bullet")
    table = doc.add_table(rows=3, cols=3)
    for ri, row in enumerate([["Name", "Count", "Price"], ["Apple", "3", "1500"], ["Banana", "10", "4000"]]):
        for ci, val in enumerate(row):
            table.cell(ri, ci).text = val
    doc.add_picture(str(FIX / "img2.png"), width=Inches(2.2))
    doc.save(FIX / "sample.docx")

def make_pptx():
    from pptx import Presentation
    from pptx.util import Inches, Pt
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    s1 = prs.slides.add_slide(prs.slide_layouts[0])
    s1.shapes.title.text = "ZeroPDF Presentation Test"
    s1.placeholders[1].text = "PowerPoint to PDF conversion"
    s2 = prs.slides.add_slide(prs.slide_layouts[5])
    s2.shapes.title.text = "Second Slide 한국어"
    tb = s2.shapes.add_textbox(Inches(0.8), Inches(1.8), Inches(6), Inches(2))
    tf = tb.text_frame
    tf.text = "Bullet one"
    p = tf.add_paragraph(); p.text = "두 번째 문단 테스트"
    s2.shapes.add_picture(str(FIX / "img1.jpg"), Inches(7.2), Inches(1.8), width=Inches(5))
    s3 = prs.slides.add_slide(prs.slide_layouts[6])
    tb3 = s3.shapes.add_textbox(Inches(1), Inches(1), Inches(11), Inches(4))
    tb3.text_frame.text = "Third slide with only a text box and a big title"
    prs.save(FIX / "sample.pptx")

def make_xlsx():
    from openpyxl import Workbook
    wb = Workbook()
    ws = wb.active; ws.title = "Sales"
    ws.append(["Item", "Quantity", "Amount", "Note"])
    ws.append(["Notebook", 12, 144000, "A5 hardcover"])
    ws.append(["Pen", 30, 45000, "Black ink"])
    ws.append(["Paper", 8, 32000, "A4 500 sheets"])
    ws.append(["Total", 50, 221000, ""])
    ws2 = wb.create_sheet("Summary")
    ws2.append(["Month", "Revenue", "Cost", "Profit"])
    ws2.append(["Oct", 100, 60, 40])
    ws2.append(["Nov", 120, 70, 50])
    wb.save(FIX / "sample.xlsx")

def make_html():
    html = """<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
    body{font-family:sans-serif;color:#111} h1{color:#b91c1c} table{border-collapse:collapse}
    td,th{border:1px solid #999;padding:4px 8px} .box{background:#eef;padding:12px;border-radius:8px}
    </style></head><body>
    <h1>HTML to PDF Test</h1>
    <p>This paragraph is rendered from HTML and converted into a PDF page.</p>
    <p class="box">한국어 HTML 문단입니다. 스타일과 표가 그대로 유지되어야 합니다.</p>
    <table><tr><th>Name</th><th>Score</th></tr><tr><td>Alpha</td><td>95</td></tr><tr><td>Beta</td><td>87</td></tr></table>
    <ul><li>First list item</li><li>Second list item</li></ul>
    <h2>Second Section</h2><p>More content after the heading.</p>
    </body></html>"""
    (FIX / "sample.html").write_text(html, encoding="utf-8")

def make_corrupt():
    import pypdf
    # start from small pdf
    base = FIX / "small3.pdf"
    c = canvas.Canvas(str(base), pagesize=A4)
    for i in range(1, 4):
        c.setFont("NotoKR", 28); c.drawString(56, H - 100, f"Small PDF Page {i}")
        c.setFont("NotoKR", 12); c.drawString(56, H - 140, f"This is page {i} of the small test PDF.")
        c.drawString(56, H - 160, f"페이지 {i} 내용입니다.")
        c.showPage()
    c.save()
    data = bytearray(base.read_bytes())
    idx = data.rfind(b"startxref")
    tail = data[idx:]
    # corrupt the startxref offset number
    import re
    m = re.search(rb"startxref\s+(\d+)", tail)
    off = m.group(1)
    bad = tail.replace(off, b"000000", 1) if off != b"000000" else tail.replace(off, b"999999", 1)
    corrupt = data[:idx] + bad
    (FIX / "corrupt.pdf").write_bytes(corrupt)

def make_encrypted():
    from pypdf import PdfReader, PdfWriter
    reader = PdfReader(str(FIX / "small3.pdf"))
    w = PdfWriter()
    for p in reader.pages:
        w.add_page(p)
    try:
        w.encrypt(user_password="test1234", owner_password="ownerpass", algorithm="AES-256")
    except Exception as e:
        print("AES-256 encrypt unavailable, trying RC4:", e)
        w.encrypt(user_password="test1234", owner_password="ownerpass")
    with open(FIX / "protected.pdf", "wb") as f:
        w.write(f)
    # owner-only (empty user password)
    reader2 = PdfReader(str(FIX / "small3.pdf"))
    w2 = PdfWriter()
    for p in reader2.pages:
        w2.add_page(p)
    try:
        w2.encrypt(user_password="", owner_password="ownerpass", algorithm="AES-256")
    except Exception as e:
        w2.encrypt(user_password="", owner_password="ownerpass")
    with open(FIX / "owner_only.pdf", "wb") as f:
        w2.write(f)

def main():
    make_sample(FIX / "sample.pdf", 1, 2)
    make_sample(FIX / "sample2.pdf", 2, 2)
    make_scan_pdf(FIX / "scan.pdf")
    make_images()
    make_docx()
    make_pptx()
    make_xlsx()
    make_html()
    make_corrupt()
    make_encrypted()
    print("fixtures:", sorted(p.name for p in FIX.iterdir()))

if __name__ == "__main__":
    main()
