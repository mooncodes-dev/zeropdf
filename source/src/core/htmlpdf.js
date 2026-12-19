import html2canvas from 'html2canvas';
import { PDFDocument, savePdf, A4 } from './pdf.js';

export const PAGE_SIZES = { a4: A4, letter: [612, 792] };

export function pagePoints(pageSize = 'a4', orientation = 'portrait') {
  const base = PAGE_SIZES[pageSize] || A4;
  let [w, h] = base;
  if (orientation === 'landscape') [w, h] = [Math.max(w, h), Math.min(w, h)];
  else if (orientation === 'portrait') [w, h] = [Math.min(w, h), Math.max(w, h)];
  return { w, h };
}

// HTML → offscreen sandboxed iframe (scripts disabled), width = content width in CSS px.
export async function createOffscreenFrame(html, contentWidthPt) {
  const widthPx = Math.max(320, Math.round(contentWidthPt * (96 / 72)));
  const iframe = document.createElement('iframe');
  iframe.setAttribute('sandbox', 'allow-same-origin');
  iframe.style.cssText = `position:fixed;left:-20000px;top:0;width:${widthPx}px;height:800px;border:0;background:#ffffff;color:#111;`;
  iframe.srcdoc = html;
  document.body.appendChild(iframe);
  await new Promise((resolve) => {
    let done = false;
    const fin = () => { if (!done) { done = true; resolve(); } };
    iframe.addEventListener('load', fin, { once: true });
    setTimeout(fin, 6000);
  });
  // wait for images/fonts inside the frame
  try {
    const doc = iframe.contentDocument;
    if (doc && doc.fonts && doc.fonts.ready) await doc.fonts.ready;
    if (doc) {
      const imgs = Array.from(doc.images || []);
      await Promise.all(imgs.map((img) => img.complete ? Promise.resolve() : new Promise((res) => { img.onload = res; img.onerror = res; setTimeout(res, 4000); })));
    }
  } catch { /* ignore */ }
  try {
    const doc = iframe.contentDocument;
    const h = Math.max(doc.documentElement.scrollHeight, doc.body ? doc.body.scrollHeight : 0, 200);
    iframe.style.height = Math.min(30000, h + 20) + 'px';
  } catch { /* ignore */ }
  return iframe;
}

export async function frameToCanvas(iframe, scale = 2) {
  const doc = iframe.contentDocument;
  const body = doc.body;
  const width = iframe.clientWidth;
  const height = Math.max(doc.documentElement.scrollHeight, body.scrollHeight, 1);
  try {
    return await html2canvas(body, {
      scale, backgroundColor: '#ffffff', width, height, windowWidth: width, windowHeight: height,
      useCORS: true, logging: false, scrollX: 0, scrollY: 0,
    });
  } catch (e) {
    console.warn('html2canvas on iframe failed, falling back to cloned container', e);
    // Fallback: clone frame HTML into an offscreen div
    const holder = document.createElement('div');
    holder.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;background:#ffffff;color:#111;`;
    holder.innerHTML = doc.documentElement.innerHTML;
    document.body.appendChild(holder);
    const h2 = holder.scrollHeight;
    const out = await html2canvas(holder, { scale, backgroundColor: '#ffffff', width, height: h2, windowWidth: width, windowHeight: h2, useCORS: true, logging: false });
    holder.remove();
    return out;
  }
}

export async function canvasToPdfBytes(canvas, { pageW = A4[0], pageH = A4[1], marginPt = 0, title = 'Document' } = {}) {
  const doc = await PDFDocument.create();
  const contentW = Math.max(50, pageW - 2 * marginPt);
  const contentH = Math.max(50, pageH - 2 * marginPt);
  const pxPerPt = canvas.width / contentW;
  const sliceH = Math.max(1, Math.floor(contentH * pxPerPt));
  const pageCount = Math.max(1, Math.ceil(canvas.height / sliceH));
  for (let i = 0; i < pageCount; i++) {
    const offset = i * sliceH;
    const chunkH = Math.min(sliceH, canvas.height - offset);
    if (chunkH <= 0) break;
    const tmp = document.createElement('canvas');
    tmp.width = canvas.width;
    tmp.height = chunkH;
    const ctx = tmp.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, tmp.width, tmp.height);
    ctx.drawImage(canvas, 0, offset, canvas.width, chunkH, 0, 0, canvas.width, chunkH);
    const blob = await new Promise((res) => tmp.toBlob(res, 'image/jpeg', 0.9));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const img = await doc.embedJpg(bytes);
    const page = doc.addPage([pageW, pageH]);
    const hPt = chunkH / pxPerPt;
    page.drawImage(img, { x: marginPt, y: pageH - marginPt - hPt, width: contentW, height: hPt });
  }
  doc.setTitle(title);
  doc.setProducer('ZeroPDF');
  doc.setCreator('ZeroPDF');
  return { bytes: await savePdf(doc), pages: pageCount };
}

export async function frameToPdf(iframe, opts = {}) {
  const { w, h } = pagePoints(opts.pageSize, opts.orientation);
  const marginPt = (opts.marginMm || 0) * (72 / 25.4);
  const canvas = await frameToCanvas(iframe, opts.scale || 2);
  const { bytes, pages } = await canvasToPdfBytes(canvas, { pageW: w, pageH: h, marginPt, title: opts.title || 'Document' });
  return { bytes, pages };
}
