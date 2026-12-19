import {
  PDFDocument, StandardFonts, rgb, degrees,
  PDFName, PDFString, PDFHexString, PDFArray, PDFDict,
} from '@cantoo/pdf-lib';
import fontkit from '@cantoo/fontkit';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export const BASE = import.meta.env.BASE_URL || '/';
export { PDFDocument, StandardFonts, rgb, degrees, PDFName, PDFString, PDFHexString, PDFArray, PDFDict };
export { pdfjsLib };

export const A4 = [595.28, 841.89];
export const A4_LANDSCAPE = [841.89, 595.28];

export async function loadPdf(bytes, opts = {}) {
  return PDFDocument.load(bytes, { updateMetadata: false, ...opts });
}

export async function savePdf(doc) {
  return doc.save({ useObjectStreams: true });
}

export function bytesBlob(bytes, type = 'application/pdf') {
  return new Blob([bytes], { type });
}

export async function openPdfJs(bytes, password) {
  const params = {
    data: bytes.slice(0),
    isEvalSupported: false,
    useSystemFonts: true,
  };
  if (password !== undefined) params.password = password;
  return pdfjsLib.getDocument(params).promise;
}

export async function renderPageCanvas(pdfjsDoc, pageNumber, { scale = 1, maxWidth = null, dpi = null } = {}) {
  const page = await pdfjsDoc.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  let s = scale;
  if (dpi) s = dpi / 72;
  if (maxWidth) s = Math.min(maxWidth / base.width, dpi ? dpi / 72 : 100);
  const viewport = page.getViewport({ scale: s });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport, background: '#ffffff' }).promise;
  return { canvas, page };
}

export function canvasToBlob(canvas, type = 'image/jpeg', quality = 0.85) {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), type, quality));
}

export async function canvasToBytes(canvas, type = 'image/jpeg', quality = 0.85) {
  const blob = await canvasToBlob(canvas, type, quality);
  return new Uint8Array(await blob.arrayBuffer());
}

export async function renderPageBytes(pdfjsDoc, pageNumber, { dpi = 150, type = 'image/jpeg', quality = 0.85, maxWidth = null } = {}) {
  const { canvas } = await renderPageCanvas(pdfjsDoc, pageNumber, { dpi, maxWidth });
  return canvasToBytes(canvas, type, quality);
}

// ────────── Korean font (subset embedded on demand) ──────────
let koreanFontBytesPromise = null;
const docFontCache = new WeakMap();

export function needsCustomFont(text) {
  return /[^\u0020-\u007E\u00A0-\u00FF\u2010-\u2027\u2030-\u205E\n\r\t]/.test(text || '');
}

export async function koreanFont(doc) {
  if (!docFontCache.has(doc)) {
    if (!koreanFontBytesPromise) {
      koreanFontBytesPromise = fetch(`${BASE}fonts/NotoSansKR-Regular.ttf`).then((r) => {
        if (!r.ok) throw new Error('font fetch failed');
        return r.arrayBuffer();
      }).then((b) => new Uint8Array(b));
    }
    const bytes = await koreanFontBytesPromise;
    try { doc.registerFontkit(fontkit); } catch { /* already registered */ }
    const font = await doc.embedFont(bytes, { subset: true });
    docFontCache.set(doc, font);
  }
  return docFontCache.get(doc);
}

const stdFontCache = new WeakMap();
export async function stdFont(doc, bold = false) {
  const key = bold ? 'bold' : 'regular';
  let m = stdFontCache.get(doc);
  if (!m) { m = {}; stdFontCache.set(doc, m); }
  if (!m[key]) m[key] = await doc.embedFont(bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica);
  return m[key];
}

export async function pickFont(doc, text, { bold = false } = {}) {
  if (needsCustomFont(text)) return koreanFont(doc);
  return stdFont(doc, bold);
}

export function wrapText(text, font, size, maxWidth) {
  const lines = [];
  const paragraphs = String(text ?? '').split(/\r?\n/);
  for (const para of paragraphs) {
    if (para === '') { lines.push({ text: '', width: 0 }); continue; }
    const words = para.split(/(\s+)/);
    let line = '';
    const flush = () => { if (line !== '') { lines.push({ text: line, width: safeWidth(line, font, size) }); line = ''; } };
    for (const w of words) {
      if (w === '') continue;
      const test = line + w;
      if (safeWidth(test, font, size) <= maxWidth || line === '') {
        if (safeWidth(w, font, size) > maxWidth && /^\s+$/.test(w) === false) {
          // long token without spaces: break by character
          for (const ch of Array.from(w)) {
            if (safeWidth(line + ch, font, size) > maxWidth && line !== '') flush();
            line += ch;
          }
        } else {
          line = test;
        }
      } else {
        flush();
        if (/^\s+$/.test(w)) continue;
        line = w;
      }
    }
    flush();
  }
  return lines;
}

export function safeWidth(text, font, size) {
  try { return font.widthOfTextAtSize(text, size); } catch { return Array.from(text).length * size * 0.6; }
}

export function hexColor(hex) {
  const h = (hex || '#000000').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

// ────────── Images ──────────
export async function fileToCanvas(fileOrBlob, maxDim = 4000) {
  let width, height, source;
  try {
    const bmp = await createImageBitmap(fileOrBlob, { imageOrientation: 'from-image' });
    width = bmp.width; height = bmp.height; source = bmp;
  } catch {
    source = await new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = URL.createObjectURL(fileOrBlob);
    });
    width = source.naturalWidth; height = source.naturalHeight;
  }
  const ratio = Math.min(1, maxDim / Math.max(width, height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(width * ratio));
  c.height = Math.max(1, Math.round(height * ratio));
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(source, 0, 0, c.width, c.height);
  if (source.close) try { source.close(); } catch { /* ignore */ }
  return c;
}

export function isJpeg(bytes, mime) {
  if (mime === 'image/jpeg') return true;
  return bytes && bytes[0] === 0xFF && bytes[1] === 0xD8;
}
export function isPng(bytes, mime) {
  if (mime === 'image/png') return true;
  return bytes && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47;
}

// Embed an image file/canvas into a pdf-lib document (returns PDFImage).
export async function embedImageData(doc, { bytes, mime, canvas, quality = 0.85 }) {
  if (!bytes && canvas) {
    bytes = await canvasToBytes(canvas, mime === 'image/png' ? 'image/png' : 'image/jpeg', quality);
    mime = mime === 'image/png' ? 'image/png' : 'image/jpeg';
  }
  if (isJpeg(bytes, mime)) {
    try { return await doc.embedJpg(bytes); } catch { /* fall through to canvas conversion */ }
  }
  if (isPng(bytes, mime)) {
    try { return await doc.embedPng(bytes); } catch { /* fall through */ }
  }
  // Convert anything else (webp, bmp, gif, odd jpeg) through canvas.
  const blob = new Blob([bytes], { type: mime || 'application/octet-stream' });
  const c = await fileToCanvas(blob);
  const jpg = await canvasToBytes(c, 'image/jpeg', quality);
  return doc.embedJpg(jpg);
}

export async function canvasToJpeg(canvas, quality = 0.85) {
  const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
  return new Uint8Array(await blob.arrayBuffer());
}

// ────────── ZIP ──────────
export async function zipBlobs(entries, type = 'application/zip') {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  for (const e of entries) {
    if (e.bytes) zip.file(e.name, e.bytes);
    else if (e.blob) zip.file(e.name, e.blob);
    else if (e.text !== undefined) zip.file(e.name, e.text);
  }
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  // note: type passed for signature compatibility only
}

// ────────── Text extraction (pdf.js) ──────────
export async function pageTextItems(page) {
  const tc = await page.getTextContent();
  const items = [];
  for (const it of tc.items) {
    if (typeof it.str !== 'string' || it.str.trim() === '') continue;
    const tr = it.transform || [1, 0, 0, 1, 0, 0];
    const size = Math.hypot(tr[2], tr[3]) || it.height || 10;
    const x = tr[4];
    const y = tr[5];
    items.push({ str: it.str, x, y, width: it.width || 0, size, hasEOL: !!it.hasEOL, fontName: it.fontName || '' });
  }
  return items;
}

export function groupItemsToLines(items, yTolRatio = 0.5) {
  const sorted = [...items].sort((a, b) => (b.y - a.y) || (a.x - b.x));
  const lines = [];
  for (const it of sorted) {
    const tol = Math.max(2, it.size * yTolRatio);
    let line = lines.find((l) => Math.abs(l.y - it.y) <= Math.max(tol, l.size * yTolRatio) * 0.8);
    if (!line) {
      line = { y: it.y, size: it.size, items: [] };
      lines.push(line);
    }
    line.items.push(it);
    line.size = Math.max(line.size, it.size);
    line.y = (line.y * (line.items.length - 1) + it.y) / line.items.length;
  }
  for (const l of lines) {
    l.items.sort((a, b) => a.x - b.x);
    let text = '';
    let prevEnd = null;
    for (const it of l.items) {
      if (prevEnd !== null) {
        const gap = it.x - prevEnd;
        if (gap > it.size * 0.25) text += gap > it.size * 1.6 ? '  ' : ' ';
      }
      text += it.str;
      prevEnd = it.x + it.width;
    }
    l.text = text.replace(/\s+$/g, '');
  }
  lines.sort((a, b) => b.y - a.y);
  return lines;
}

export async function extractPdfText(bytes, { pages = null, password = undefined } = {}) {
  const doc = await openPdfJs(bytes, password);
  const pageNums = pages && pages.length ? pages : Array.from({ length: doc.numPages }, (_, i) => i + 1);
  const out = [];
  for (const n of pageNums) {
    const page = await doc.getPage(n);
    const items = await pageTextItems(page);
    const lines = groupItemsToLines(items);
    out.push({ page: n, lines, text: lines.map((l) => l.text).join('\n') });
  }
  try { doc.destroy(); } catch { /* ignore */ }
  return out;
}

// Fetch once helper for binary assets (ICC etc.)
const assetCache = new Map();
export async function fetchAsset(path) {
  if (!assetCache.has(path)) {
    assetCache.set(path, fetch(`${BASE}${path}`).then((r) => {
      if (!r.ok) throw new Error(`asset ${path} failed`);
      return r.arrayBuffer();
    }).then((b) => new Uint8Array(b)));
  }
  return assetCache.get(path);
}
