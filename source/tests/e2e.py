#!/usr/bin/env python3
"""Playwright E2E tests for all 34 ZeroPDF tools + home page.
Usage: python3 tests/e2e.py [tool-id ...]
Env: BASE_URL (default http://127.0.0.1:5180/zeropdf/)
"""
import os, sys, json, time, zipfile, traceback, shutil
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright, Error as PWError

ROOT = Path(__file__).resolve().parent
FIX = ROOT / "fixtures"
OUT = ROOT / "out"
OUT.mkdir(exist_ok=True)
BASE = os.environ.get("BASE_URL", "http://127.0.0.1:5180/zeropdf/")
TIMEOUT = int(os.environ.get("E2E_TIMEOUT", "180000"))

results = []

def check(cond, msg):
    if not cond:
        raise AssertionError(msg)

def pdf_pages(path):
    from pypdf import PdfReader
    return len(PdfReader(str(path)).pages)

def pdf_text(path, password=None):
    import pymupdf
    doc = pymupdf.open(str(path))
    if password:
        doc.authenticate(password)
    return "\n".join(p.get_text() for p in doc)

def open_tool(page, tid):
    page.goto(f"{BASE}tools/{tid}/", wait_until="networkidle")
    page.wait_for_selector("#tool-app .dropzone, #tool-app .cam-btn", timeout=20000)
    page.wait_for_timeout(150)

def upload(page, files, nth=0):
    if isinstance(files, (str, Path)):
        files = [files]
    paths = [str(FIX / f) if not os.path.isabs(str(f)) else str(f) for f in files]
    page.locator(".dropzone input[type=file]").nth(nth).set_input_files(paths)
    page.wait_for_timeout(300)

def wait_done(page, timeout=TIMEOUT):
    page.wait_for_function(
        "() => document.querySelector('.result-panel') || document.querySelector('.msg-host .alert-error') || document.querySelector('.alert-error')",
        timeout=timeout,
    )
    page.wait_for_timeout(200)
    err = page.locator(".msg-host .alert-error, .alert-error").first
    if err.count() and err.is_visible():
        raise AssertionError("UI error: " + err.inner_text().strip())

def collect(page, sub):
    d = OUT / sub
    if d.exists():
        for f in d.iterdir():
            if f.is_file():
                f.unlink()
    d.mkdir(parents=True, exist_ok=True)
    page.wait_for_selector(".result-panel .dl-btn", timeout=TIMEOUT)
    btns = page.locator(".result-panel .dl-btn")
    n = btns.count()
    paths = []
    for i in range(n):
        with page.expect_download(timeout=30000) as dl:
            btns.nth(i).click()
        download = dl.value
        name = download.suggested_filename
        p = d / name
        download.save_as(str(p))
        check(p.exists() and p.stat().st_size > 0, f"download empty: {name}")
        paths.append(p)
    return paths

def run_button(page):
    page.locator(".run-btn").first.click()

def simple(page, sub, files, timeout=TIMEOUT):
    upload(page, files)
    page.wait_for_timeout(250)
    run_button(page)
    wait_done(page, timeout)
    return collect(page, sub)

# ───────────────────────── tests ─────────────────────────
def t_home(page):
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_selector(".tool-card")
    check(page.locator(".tool-card").count() == 34, "home should list 34 tools")
    # search
    page.fill("#tool-search", "합치기")
    page.wait_for_timeout(250)
    check(page.locator(".tool-card").count() >= 1, "search should match")
    check("PDF 합치기" in page.locator(".tool-card").first.inner_text(), "search result should be merge")
    page.fill("#tool-search", "")
    page.wait_for_timeout(200)
    # language toggle
    page.click("#lang-toggle")
    page.wait_for_timeout(300)
    check("Every tool you need" in page.inner_text("h1"), "EN hero title expected")
    check(page.locator("#lang-toggle").inner_text().strip() == "한국어", "toggle label should switch back")
    page.click("#lang-toggle")
    page.wait_for_timeout(250)
    check("모든 도구" in page.inner_text("h1"), "KO hero title expected")
    # navigate to a tool
    page.click("a.tool-card[data-id='merge-pdf']")
    page.wait_for_selector("#tool-app .dropzone", timeout=15000)
    check("merge-pdf" in page.url, "card should navigate to merge-pdf tool")
    # tool page i18n
    page.click("#lang-toggle")
    page.wait_for_timeout(400)
    check("Merge PDF" in page.inner_text("h1"), "tool page h1 should be translated")
    page.click("#lang-toggle")
    page.wait_for_timeout(300)

def t_merge(page):
    open_tool(page, "merge-pdf")
    paths = simple(page, "merge-pdf", ["sample.pdf", "sample2.pdf"])
    check(len(paths) == 1 and paths[0].suffix == ".pdf", "merged.pdf expected")
    check(pdf_pages(paths[0]) == 4, "merged should have 4 pages")
    txt = pdf_text(paths[0])
    check("Quarterly Report 2026 - V1" in txt and "Quarterly Report 2026 - V2" in txt, "text from both PDFs missing")

def t_split(page):
    open_tool(page, "split-pdf")
    upload(page, "sample.pdf")
    page.select_option("select[name='mode']", "every")
    page.fill("input[type='number']", "1")
    page.wait_for_timeout(200)
    run_button(page)
    wait_done(page)
    paths = collect(page, "split-pdf")
    check(paths[0].suffix == ".zip", "zip expected")
    with zipfile.ZipFile(paths[0]) as z:
        names = [n for n in z.namelist() if n.endswith(".pdf")]
        check(len(names) == 2, f"expected 2 pdfs in zip, got {names}")
        z.extractall(OUT / "split-pdf" / "unzipped")
    check(pdf_pages(OUT / "split-pdf" / "unzipped" / names[0]) == 1, "split pages should be 1")

def t_extract(page):
    open_tool(page, "extract-pages")
    upload(page, "small3.pdf")
    page.wait_for_selector(".thumb-card", timeout=20000)
    cards = page.locator(".thumb-card")
    check(cards.count() == 3, "3 thumbnails expected")
    cards.nth(0).click(); cards.nth(2).click()
    page.wait_for_timeout(200)
    check(page.locator(".chip").count() == 2, "2 pages selected")
    run_button(page); wait_done(page)
    paths = collect(page, "extract-pages")
    check(pdf_pages(paths[0]) == 2, "extracted pdf should have 2 pages")
    txt = pdf_text(paths[0])
    check("Small PDF Page 1" in txt and "Small PDF Page 3" in txt and "Page 2" not in txt, "wrong pages extracted")

def t_remove(page):
    open_tool(page, "remove-pages")
    upload(page, "small3.pdf")
    page.wait_for_selector(".thumb-card", timeout=20000)
    page.locator(".thumb-card").nth(1).click()
    page.wait_for_timeout(200)
    run_button(page); wait_done(page)
    paths = collect(page, "remove-pages")
    check(pdf_pages(paths[0]) == 2, "should keep 2 pages")
    txt = pdf_text(paths[0])
    check("Page 1" in txt and "Page 3" in txt and "Page 2" not in txt, "wrong page removed")

def t_organize(page):
    open_tool(page, "organize-pdf")
    upload(page, "small3.pdf")
    page.wait_for_selector(".thumb-card", timeout=20000)
    # rotate first page
    page.locator(".thumb-card").nth(0).locator(".thumb-btn").first.click()
    page.wait_for_timeout(150)
    page.click(".bulk-rev")
    page.wait_for_timeout(200)
    run_button(page); wait_done(page)
    paths = collect(page, "organize-pdf")
    check(pdf_pages(paths[0]) == 3, "organize keeps 3 pages")
    from pypdf import PdfReader
    r = PdfReader(str(paths[0]))
    check("Small PDF Page 3" in r.pages[0].extract_text(), "reverse should put page 3 first")
    check(int(r.pages[2].get("/Rotate", 0) or 0) == 90, "rotated page should have /Rotate 90")

def t_scan(page):
    open_tool(page, "scan-pdf")
    upload(page, ["img1.jpg", "book_spread.jpg"])
    page.wait_for_selector(".scan-card", timeout=15000)
    check(page.locator(".scan-card").count() == 2, "2 photos expected")
    page.select_option("select[name='book']", "center")
    run_button(page); wait_done(page)
    paths = collect(page, "scan-pdf")
    check(pdf_pages(paths[0]) == 4, "2 photos × book split(2) = 4 pages")

def t_compress(page):
    open_tool(page, "compress-pdf")
    upload(page, "scan.pdf")
    page.select_option("select[name='preset']", "strong")
    run_button(page); wait_done(page)
    paths = collect(page, "compress-pdf")
    orig = (FIX / "scan.pdf").stat().st_size
    check(pdf_pages(paths[0]) == 1, "1 page expected")
    check(paths[0].stat().st_size <= orig, f"compressed file should not exceed original ({paths[0].stat().st_size} vs {orig})")
    note = page.locator(".size-compare").first.inner_text()
    check("줄어듦" in note or "유지" in note or "변화" in note, "size comparison note missing")

def t_repair(page):
    open_tool(page, "repair-pdf")
    upload(page, "corrupt.pdf")
    run_button(page); wait_done(page)
    paths = collect(page, "repair-pdf")
    check(pdf_pages(paths[0]) == 3, "repaired pdf should have 3 pages")
    check("Small PDF Page 1" in pdf_text(paths[0]), "repaired text missing")

def t_ocr(page):
    open_tool(page, "ocr-pdf")
    upload(page, "scan.pdf")
    page.select_option("select[name='lang']", "kor+eng")
    page.select_option("select[name='dpi']", "150")
    run_button(page)
    wait_done(page, timeout=300000)
    paths = collect(page, "ocr-pdf")
    pdfs = [p for p in paths if p.suffix == ".pdf"]
    txts = [p for p in paths if p.suffix == ".txt"]
    check(pdfs and txts, "ocr should produce pdf + txt")
    check(pdf_pages(pdfs[0]) == 1, "ocr pdf 1 page")
    txt = txts[0].read_text(encoding="utf-8-sig")
    check("HELLO" in txt.upper() or "ZEROPDF" in txt.upper(), f"OCR text missing English: {txt[:200]}")
    check("문서" in txt or "인식" in txt, f"OCR text missing Korean: {txt[:200]}")
    pdftext = pdf_text(pdfs[0]).upper()
    check("ZEROPDF" in pdftext or "HELLO" in pdftext, "searchable pdf text layer missing")

def t_jpg2pdf(page):
    open_tool(page, "jpg-to-pdf")
    paths = simple(page, "jpg-to-pdf", ["img1.jpg", "img2.png", "img3.webp"])
    check(pdf_pages(paths[0]) == 3, "3 images → 3 pages")

def pdf_nonwhite(path, dpi=50):
    import pymupdf, io
    doc = pymupdf.open(str(path))
    pix = doc[0].get_pixmap(dpi=dpi)
    im = Image.open(io.BytesIO(pix.tobytes("png"))).convert("L")
    return sum(1 for px in im.get_flattened_data() if px < 240) if hasattr(im, "get_flattened_data") else sum(1 for px in im.getdata() if px < 240)

def t_word2pdf(page):
    open_tool(page, "word-to-pdf")
    paths = simple(page, "word-to-pdf", ["sample.docx"], timeout=120000)
    check(pdf_pages(paths[0]) >= 1, "docx pdf should have pages")
    n = pdf_nonwhite(paths[0])
    check(n > 2000, f"word pdf looks blank ({n} non-white px)")
    check(paths[0].stat().st_size > 20000, "word pdf suspiciously small")

def t_ppt2pdf(page):
    open_tool(page, "powerpoint-to-pdf")
    paths = simple(page, "powerpoint-to-pdf", ["sample.pptx"])
    check(pdf_pages(paths[0]) == 3, "3 slides → 3 pages")
    txt = pdf_text(paths[0])
    check("ZeroPDF Presentation Test" in txt, f"slide 1 title missing: {txt[:200]}")
    check("Second Slide" in txt, "slide 2 title missing")
    check("두 번째" in txt, "Korean text in pptx missing")
    check("PowerPoint to PDF conversion" in txt, "slide 1 subtitle missing")

def t_excel2pdf(page):
    open_tool(page, "excel-to-pdf")
    paths = simple(page, "excel-to-pdf", ["sample.xlsx"])
    check(pdf_pages(paths[0]) >= 1, "xlsx pdf needs pages")
    n = pdf_nonwhite(paths[0])
    check(n > 1500, f"excel pdf looks blank ({n} non-white px)")
    check(paths[0].stat().st_size > 10000, "excel pdf suspiciously small")

def t_html2pdf(page):
    open_tool(page, "html-to-pdf")
    upload(page, "sample.html")
    page.wait_for_timeout(400)
    run_button(page); wait_done(page, timeout=120000)
    paths = collect(page, "html-to-pdf")
    check(pdf_pages(paths[0]) >= 1, "html pdf needs pages")
    import pymupdf
    doc = pymupdf.open(str(paths[0]))
    pix = doc[0].get_pixmap(dpi=72)
    data = pix.tobytes("png")
    im = Image.open(__import__("io").BytesIO(data)).convert("L")
    nonwhite = sum(1 for px in im.getdata() if px < 240)
    check(nonwhite > 500, f"html pdf looks blank ({nonwhite} non-white pixels)")

def t_pdf2jpg(page):
    open_tool(page, "pdf-to-jpg")
    upload(page, "sample.pdf")
    page.select_option("select[name='dpi']", "72")
    # fill page range input
    page.locator("input[placeholder*='1-3']").fill("1-2")
    run_button(page); wait_done(page)
    paths = collect(page, "pdf-to-jpg")
    check(paths[0].suffix == ".zip", "multi-page should zip")
    with zipfile.ZipFile(paths[0]) as z:
        names = [n for n in z.namelist() if n.lower().endswith((".jpg", ".jpeg"))]
        check(len(names) == 2, f"expected 2 jpgs, got {names}")
        z.extractall(OUT / "pdf-to-jpg" / "unzipped")
    im = Image.open(OUT / "pdf-to-jpg" / "unzipped" / names[0])
    check(im.width > 200 and im.height > 200, "jpg too small")

def t_pdf2word(page):
    open_tool(page, "pdf-to-word")
    paths = simple(page, "pdf-to-word", ["sample.pdf"])
    from docx import Document
    doc = Document(str(paths[0]))
    text = "\n".join(p.text for p in doc.paragraphs)
    check("Quarterly Report 2026" in text, f"docx heading missing: {text[:200]}")
    check("이 문서는" in text, "Korean body missing in docx")

def t_pdf2ppt(page):
    open_tool(page, "pdf-to-powerpoint")
    paths = simple(page, "pdf-to-powerpoint", ["sample.pdf"])
    from pptx import Presentation
    prs = Presentation(str(paths[0]))
    check(len(prs.slides) == 2, "2 pdf pages → 2 slides")
    check(len(prs.slides[0].shapes) >= 1, "slide should contain page image")

def t_pdf2excel(page):
    open_tool(page, "pdf-to-excel")
    upload(page, "sample.pdf")
    page.locator("input[placeholder*='1-3']").fill("1")
    run_button(page); wait_done(page)
    paths = collect(page, "pdf-to-excel")
    from openpyxl import load_workbook
    wb = load_workbook(str(paths[0]))
    check(any(n in wb.sheetnames for n in ["Page 1", "페이지 1"]) and "All" in wb.sheetnames, f"sheets: {wb.sheetnames}")
    sheet = wb["페이지 1"] if "페이지 1" in wb.sheetnames else wb["Page 1"]
    values = []
    for row in sheet.iter_rows(values_only=True):
        values.extend(str(c) for c in row if c is not None)
    joined = " | ".join(values)
    check("Item" in joined and "Notebook" in joined and "144000" in joined, f"table extraction missing: {joined[:300]}")

def t_pdf2pdfa(page):
    open_tool(page, "pdf-to-pdfa")
    upload(page, "sample.pdf")
    page.select_option("select[name='dpi']", "150")
    run_button(page); wait_done(page)
    paths = collect(page, "pdf-to-pdfa")
    check(pdf_pages(paths[0]) == 2, "pdfa pages")
    raw = paths[0].read_bytes()
    check(b"pdfaid:part" in raw and b"GTS_PDFA1" in raw, "PDF/A XMP/output intent missing")
    from pypdf import PdfReader
    r = PdfReader(str(paths[0]))
    check(not r.is_encrypted, "must not be encrypted")
    root = r.trailer["/Root"]
    check("/OutputIntents" in root, "OutputIntents missing")
    check("/Metadata" in root, "Metadata missing")

def t_pdf2text(page):
    open_tool(page, "pdf-to-text")
    paths = simple(page, "pdf-to-text", ["sample.pdf"])
    txt = paths[0].read_text(encoding="utf-8-sig")
    check("Quarterly Report" in txt and "이 문서는" in txt, "text extraction missing content")

def t_markdown(page):
    open_tool(page, "pdf-to-markdown")
    upload(page, "sample.pdf")
    page.locator("input[placeholder*='1-3']").fill("1")
    run_button(page); wait_done(page)
    paths = collect(page, "pdf-to-markdown")
    md = paths[0].read_text(encoding="utf-8-sig")
    check("# Quarterly Report 2026" in md, f"markdown h1 missing: {md[:200]}")
    check("| Item |" in md and "Notebook" in md, f"markdown table missing: {md[:600]}")
    check("- Fast local processing" in md or "- First numbered point" in md, "markdown list missing")

def t_rotate(page):
    open_tool(page, "rotate-pdf")
    upload(page, "small3.pdf")
    page.select_option("select[name='angle']", "90")
    run_button(page); wait_done(page)
    paths = collect(page, "rotate-pdf")
    from pypdf import PdfReader
    r = PdfReader(str(paths[0]))
    check(all(int(p.get("/Rotate", 0) or 0) == 90 for p in r.pages), "all pages should be rotated 90")

def t_pagenum(page):
    open_tool(page, "add-page-numbers")
    upload(page, "sample.pdf")
    page.select_option("select[name='fmt']", "n/N")
    run_button(page); wait_done(page)
    paths = collect(page, "pagenum")
    txt = pdf_text(paths[0])
    check("1 / 2" in txt and "2 / 2" in txt, f"page numbers missing: {txt[-200:]}")

def t_watermark(page):
    open_tool(page, "add-watermark")
    upload(page, "sample.pdf")
    page.fill("input[type='text']", "대외비")
    run_button(page); wait_done(page)
    paths = collect(page, "watermark")
    txt = pdf_text(paths[0])
    check("대외비" in txt, f"watermark text missing: {txt[-200:]}")

def t_crop(page):
    open_tool(page, "crop-pdf")
    upload(page, "sample.pdf")
    page.wait_for_selector(".crop-stage canvas", timeout=15000)
    for k, v in [("l", "20"), ("r", "20"), ("t", "20"), ("b", "20")]:
        page.locator(f".crop-nums input[data-k='{k}']").fill(v)
    page.wait_for_timeout(150)
    run_button(page); wait_done(page)
    paths = collect(page, "crop-pdf")
    from pypdf import PdfReader
    r = PdfReader(str(paths[0]))
    mb = r.pages[0].mediabox; cb = r.pages[0].cropbox
    check(float(cb.width) < float(mb.width) - 50, f"cropbox not reduced: {cb} vs {mb}")
    check(float(cb.height) < float(mb.height) - 50, "cropbox height not reduced")

def t_edit(page):
    open_tool(page, "edit-pdf")
    upload(page, "small3.pdf")
    page.wait_for_selector(".edit-stage canvas", timeout=15000)
    page.click(".add-text")
    page.wait_for_selector(".props-box textarea")
    page.fill(".props-box textarea", "EDITED TEXT")
    page.wait_for_timeout(150)
    page.click(".add-rect")
    page.wait_for_timeout(150)
    run_button(page); wait_done(page)
    paths = collect(page, "edit-pdf")
    check(pdf_pages(paths[0]) == 3, "edit keeps 3 pages")
    txt = pdf_text(paths[0])
    check("EDITED TEXT" in txt, f"added text missing: {txt[:200]}")

def t_protect(page):
    open_tool(page, "protect-pdf")
    upload(page, "small3.pdf")
    pw = page.locator("input[type='password']")
    pw.nth(0).fill("test1234"); pw.nth(1).fill("test1234")
    run_button(page); wait_done(page)
    paths = collect(page, "protect-pdf")
    from pypdf import PdfReader
    r = PdfReader(str(paths[0]))
    check(r.is_encrypted, "output should be encrypted")
    check(r.decrypt("test1234") != 0, "password should open the PDF")
    check(len(r.pages) == 3, "pages after decrypt")

def t_unlock(page):
    open_tool(page, "unlock-pdf")
    upload(page, "protected.pdf")
    page.locator("input[type='password']").fill("test1234")
    run_button(page); wait_done(page)
    paths = collect(page, "unlock-pdf")
    from pypdf import PdfReader
    r = PdfReader(str(paths[0]))
    check(not r.is_encrypted, "unlocked pdf must not be encrypted")
    check(len(r.pages) == 3, "3 pages expected")
    # owner-only file keeps text
    page.locator(".result-actions .btn").first.click()
    page.wait_for_timeout(200)
    upload(page, "owner_only.pdf")
    run_button(page); wait_done(page)
    paths2 = collect(page, "unlock-pdf")
    r2 = PdfReader(str(paths2[0]))
    check(not r2.is_encrypted, "owner-only pdf must be unlocked")
    txt = pdf_text(paths2[0])
    check("Small PDF Page 1" in txt, "owner-only unlock should preserve text")

def t_sign(page):
    open_tool(page, "sign-pdf")
    upload(page, "small3.pdf")
    page.wait_for_selector(".sig-tab", timeout=15000)
    page.click(".sig-tab[data-mode='type']")
    page.fill(".sig-text", "Moon")
    page.click(".sig-use-type")
    page.wait_for_selector(".sig-box", timeout=10000)
    run_button(page); wait_done(page)
    paths = collect(page, "sign-pdf")
    check(pdf_pages(paths[0]) == 3, "signed pdf 3 pages")
    import pymupdf
    doc = pymupdf.open(str(paths[0]))
    check(len(doc[0].get_images(full=True)) >= 1, "signature image missing on page 1")
    check(len(doc[1].get_images(full=True)) == 0, "signature should only be on current page")

def t_redact(page):
    open_tool(page, "redact-pdf")
    upload(page, "small3.pdf")
    page.wait_for_selector(".redact-stage canvas", timeout=15000)
    box = page.locator(".redact-stage").bounding_box()
    x0, y0 = box["x"] + box["width"] * 0.2, box["y"] + box["height"] * 0.15
    x1, y1 = box["x"] + box["width"] * 0.8, box["y"] + box["height"] * 0.25
    page.mouse.move(x0, y0); page.mouse.down(); page.mouse.move((x0+x1)/2, (y0+y1)/2); page.mouse.move(x1, y1); page.mouse.up()
    page.wait_for_timeout(200)
    check(page.locator(".redact-box").count() >= 1, "redaction box should be created")
    run_button(page); wait_done(page)
    paths = collect(page, "redact-pdf")
    check(pdf_pages(paths[0]) == 3, "redacted pdf 3 pages")
    txt1 = pdf_text(paths[0]).split("\f") if False else None
    import pymupdf
    doc = pymupdf.open(str(paths[0]))
    check(doc[0].get_text().strip() == "", f"redacted page 1 should have no hidden text: {doc[0].get_text()[:100]!r}")
    check("Small PDF Page 2" in doc[1].get_text(), "page 2 should remain untouched text")

def t_compare(page):
    open_tool(page, "compare-pdf")
    upload(page, ["sample.pdf", "sample2.pdf"])
    page.wait_for_timeout(300)
    check(page.locator(".compare-slot.filled").count() == 2, "both slots should be filled")
    run_button(page); wait_done(page, timeout=180000)
    paths = collect(page, "compare-pdf")
    check(pdf_pages(paths[0]) >= 1, "report pages")
    txt = pdf_text(paths[0])
    check("다름" in txt or "Different" in txt, f"report should flag differences: {txt[:200]}")
    check(page.locator(".compare-card").count() >= 1, "compare results UI missing")

def t_forms(page):
    open_tool(page, "pdf-forms")
    upload(page, "form.pdf")
    page.wait_for_selector(".form-fields", timeout=15000)
    page.locator(".form-fields input[type='text']").first.fill("Moon Tester")
    page.locator(".form-fields input[type='checkbox']").first.check()
    page.locator(".form-fields select").nth(0).select_option("Pro")
    page.locator(".form-fields select").nth(1).select_option("US")
    run_button(page); wait_done(page)
    paths = collect(page, "pdf-forms")
    from pypdf import PdfReader
    fields = PdfReader(str(paths[0])).get_fields()
    check(fields["fullName"]["/V"] == "Moon Tester", f"text field wrong: {fields.get('fullName')}")
    check(fields["agree"]["/V"] == "/Yes", f"checkbox wrong: {fields.get('agree')}")
    # Radio options are Basic(0)/Pro(1); selecting Pro exports state /1.
    check(fields["plan"]["/V"] in ("/Pro", "/1"), f"radio wrong: {fields.get('plan')}")
    check(fields["country"]["/V"] == "US", f"dropdown wrong: {fields.get('country')}")

def t_summarize(page):
    open_tool(page, "summarize-pdf")
    upload(page, "sample.pdf")
    page.select_option("select[name='len']", "medium")
    run_button(page); wait_done(page)
    paths = collect(page, "summarize-pdf")
    txt = paths[0].read_text(encoding="utf-8-sig")
    check("요약" in txt, "summary title missing")
    check(len(txt) > 150, "summary too short")
    body = txt.split("핵심 문장")[0]
    check(any(w in body for w in ["Revenue", "PDF", "매출", "문서", "processing"]), f"summary not from source: {body[:200]}")

def t_translate(page):
    # 1) Without a Translator API: must show a clear unsupported notice instead of failing silently.
    open_tool(page, "translate-pdf")
    upload(page, "small3.pdf")
    page.evaluate("() => { window.Translator = undefined; }")
    run_button(page)
    page.wait_for_selector(".msg-host .alert-error", timeout=30000)
    page.wait_for_timeout(200)
    check(page.locator(".result-panel").count() == 0, "should not produce result without Translator")
    msg = page.locator(".alert-error").first.inner_text()
    check("Chrome" in msg or "번역" in msg, f"unsupported message unclear: {msg}")
    # 2) With a deterministic on-device Translator mock, the full pipeline must produce TXT + HTML.
    page.evaluate("""() => {
      window.Translator = {
        availability: async () => 'available',
        create: async ({sourceLanguage, targetLanguage}) => ({
          translate: async (text) => `[${targetLanguage}] ${text}`,
          destroy: () => {}
        })
      };
    }""")
    run_button(page)
    page.wait_for_selector(".result-panel", timeout=TIMEOUT)
    paths = collect(page, "translate-pdf")
    txts = [p for p in paths if p.suffix == ".txt"]
    htmls = [p for p in paths if p.suffix == ".html"]
    check(txts and htmls, "translate should produce txt + html")
    t = txts[0].read_text(encoding="utf-8-sig")
    check("Small PDF Page 1" in t, "source text missing in translation output")
    check("[en]" in t, "translated text marker missing")

TESTS = {
    "home": t_home,
    "merge-pdf": t_merge, "split-pdf": t_split, "extract-pages": t_extract, "remove-pages": t_remove,
    "organize-pdf": t_organize, "scan-pdf": t_scan, "compress-pdf": t_compress, "repair-pdf": t_repair,
    "ocr-pdf": t_ocr, "jpg-to-pdf": t_jpg2pdf, "word-to-pdf": t_word2pdf, "powerpoint-to-pdf": t_ppt2pdf,
    "excel-to-pdf": t_excel2pdf, "html-to-pdf": t_html2pdf, "pdf-to-jpg": t_pdf2jpg, "pdf-to-word": t_pdf2word,
    "pdf-to-powerpoint": t_pdf2ppt, "pdf-to-excel": t_pdf2excel, "pdf-to-pdfa": t_pdf2pdfa,
    "pdf-to-text": t_pdf2text, "pdf-to-markdown": t_markdown, "rotate-pdf": t_rotate,
    "add-page-numbers": t_pagenum, "add-watermark": t_watermark, "crop-pdf": t_crop, "edit-pdf": t_edit,
    "protect-pdf": t_protect, "unlock-pdf": t_unlock, "sign-pdf": t_sign, "redact-pdf": t_redact,
    "compare-pdf": t_compare, "pdf-forms": t_forms, "summarize-pdf": t_summarize, "translate-pdf": t_translate,
}

def main():
    selected = sys.argv[1:] or list(TESTS.keys())
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"])
        for name in selected:
            if name not in TESTS:
                print("unknown test", name); continue
            ctx = browser.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True, locale="ko-KR")
            page = ctx.new_page()
            errs = []
            page.on("console", lambda m: errs.append(f"{m.type}: {m.text[:240]}") if m.type == "error" else None)
            page.on("pageerror", lambda e: errs.append(f"PAGEERROR: {str(e)[:240]}"))
            t0 = time.time()
            try:
                TESTS[name](page)
                # ignore benign resource errors? treat only pageerror / console error as failure
                if errs:
                    # Filter out network errors from external CDNs and the expected unsupported-browser notice.
                    real = [e for e in errs if "favicon" not in e.lower() and not (name == "translate-pdf" and ("Translator API" in e or "번역 엔진" in e))]
                    check(not real, "console errors: " + " || ".join(real[:3]))
                dt = time.time() - t0
                print(f"PASS {name} ({dt:.1f}s)")
                results.append({"name": name, "ok": True, "sec": round(dt, 1)})
            except Exception as e:
                dt = time.time() - t0
                print(f"FAIL {name} ({dt:.1f}s): {e}")
                if errs:
                    print("   console:", " || ".join(errs[:3]))
                try:
                    page.screenshot(path=str(OUT / f"FAIL_{name}.png"), full_page=False)
                except Exception:
                    pass
                results.append({"name": name, "ok": False, "error": str(e)[:500]})
            ctx.close()
        browser.close()
    (OUT / "results.json").write_text(json.dumps(results, ensure_ascii=False, indent=2))
    passed = sum(1 for r in results if r["ok"])
    print(f"\n{passed}/{len(results)} passed")
    sys.exit(0 if passed == len(results) else 1)

if __name__ == "__main__":
    main()
