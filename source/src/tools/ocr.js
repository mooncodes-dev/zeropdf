import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, el, fmtBytes } from '../core/ui.js';
import {
  PDFDocument, savePdf, bytesBlob, openPdfJs, renderPageCanvas, canvasToBytes,
  koreanFont, hexColor, BASE,
} from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let langSel, dpiSel;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      langSel = select('lang', [
        { value: 'kor+eng', label: en ? 'Korean + English' : '한국어 + 영어' },
        { value: 'kor', label: en ? 'Korean' : '한국어' },
        { value: 'eng', label: en ? 'English' : '영어' },
      ], 'kor+eng');
      dpiSel = select('dpi', [
        { value: '150', label: en ? '150 DPI (fast)' : '150 DPI (빠름)' },
        { value: '200', label: en ? '200 DPI (recommended)' : '200 DPI (권장)' },
        { value: '300', label: en ? '300 DPI (accurate, slow)' : '300 DPI (정확, 느림)' },
      ], '200');
      return { el: optionsGrid([field(en ? 'OCR language' : '인식 언어', langSel), field(en ? 'Scan resolution' : '인식 해상도', dpiSel)]), read: () => ({ lang: langSel.value, dpi: parseInt(dpiSel.value, 10) }) };
    },
    async run(files, opts, api) {
      const f = files[0];
      const original = new Uint8Array(await f.arrayBuffer());
      api.progress(0.02, en ? 'Loading OCR engine…' : 'OCR 엔진 준비 중…');
      const { createWorker } = await import('tesseract.js');
      let lastStatus = '';
      const worker = await createWorker(opts.lang, 1, {
        workerPath: `${BASE}tesseract/worker.min.js`,
        corePath: `${BASE}tesseract`,
        logger: (m) => {
          if (m.status === 'recognizing text' && m.progress) {
            api.progress(Math.min(0.9, 0.08 + (m.progress * 0.82)), `${lastStatus} ${Math.round(m.progress * 100)}%`);
          } else if (m.status && m.status !== lastStatus) {
            lastStatus = m.status;
            api.progress(0.05, en ? `OCR engine: ${m.status}` : `OCR 엔진: ${m.status}`);
          }
        },
      });
      try {
        const src = await openPdfJs(original);
        const count = src.numPages;
        const outDoc = await PDFDocument.create();
        const font = await koreanFont(outDoc);
        const texts = [];
        for (let i = 1; i <= count; i++) {
          api.progress(0.08 + ((i - 1) / count) * 0.82, `${en ? 'Page' : '페이지'} ${i}/${count}`);
          const page = await src.getPage(i);
          const vp = page.getViewport({ scale: 1 });
          const { canvas } = await renderPageCanvas(src, i, { dpi: opts.dpi });
          const scale = canvas.width / vp.width; // px per pt
          const { data } = await worker.recognize(canvas, {}, { text: true, blocks: true });
          const text = (data.text || '').replace(/\n{3,}/g, '\n\n').trim();
          texts.push(`=== ${en ? 'Page' : '페이지'} ${i} ===\n${text}`);
          // Page image
          const jpg = await canvasToBytes(canvas, 'image/jpeg', 0.82);
          const img = await outDoc.embedJpg(jpg);
          const p = outDoc.addPage([vp.width, vp.height]);
          p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
          // Invisible OCR text layer (lines)
          const lines = collectLines(data);
          for (const ln of lines) {
            const s = ln.text.trim();
            if (!s) continue;
            const x = ln.bbox.x0 / scale;
            const y = vp.height - ln.bbox.y1 / scale;
            const h = Math.max(4, ((ln.bbox.y1 - ln.bbox.y0) / scale) * 0.9);
            try {
              p.drawText(s, { x, y: y + h * 0.1, size: h, font, color: hexColor('#000000'), opacity: 0 });
            } catch { /* glyph not in subset — skip line */ }
          }
        }
        try { src.destroy(); } catch { /* ignore */ }
        outDoc.setTitle(`${f.name.replace(/\.pdf$/i, '')} (OCR)`);
        outDoc.setProducer('ZeroPDF');
        const outBytes = await savePdf(outDoc);
        const txt = '\uFEFF' + texts.join('\n\n');
        const pre = el(`<pre class="text-preview">${escapeHtml(txt.slice(0, 4000))}${txt.length > 4000 ? '\n…' : ''}</pre>`);
        const extra = el('<div class="text-result"></div>');
        extra.append(el(`<p class="result-note">${en ? 'Recognized text preview' : '인식된 글자 미리보기'} · ${fmtBytes(txt.length)}</p>`), pre);
        return {
          items: [
            { name: `${f.name.replace(/\.pdf$/i, '')}_ocr.pdf`, blob: bytesBlob(outBytes), label: en ? 'Searchable PDF' : '검색 가능한 PDF' },
            { name: `${f.name.replace(/\.pdf$/i, '')}_ocr.txt`, blob: new Blob([txt], { type: 'text/plain;charset=utf-8' }), label: 'TXT' },
          ],
          extra,
        };
      } finally {
        try { await worker.terminate(); } catch { /* ignore */ }
      }
    },
  });
}

function collectLines(data) {
  const lines = [];
  const walk = (blocks) => {
    for (const b of blocks || []) {
      for (const p of b.paragraphs || []) {
        for (const l of p.lines || []) {
          if (l.text && l.bbox) lines.push({ text: l.text, bbox: l.bbox });
        }
      }
    }
  };
  if (data.blocks && data.blocks.length) walk(data.blocks);
  else if (data.lines) lines.push(...data.lines);
  return lines;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
