import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, el } from '../core/ui.js';
import { PDFDocument, savePdf, bytesBlob, openPdfJs, renderPageCanvas, canvasToBytes, loadPdf } from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let modeSel;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      modeSel = select('mode', [
        { value: 'structure', label: en ? 'Rebuild PDF structure first (keeps text)' : 'PDF 구조부터 복구 (글자 유지)' },
        { value: 'raster', label: en ? 'Recover pages as images (strongest)' : '페이지를 이미지로 복구 (가장 강력)' },
      ], 'structure');
      return { el: optionsGrid([field(en ? 'Repair method' : '복구 방식', modeSel)]), read: () => ({ mode: modeSel.value }) };
    },
    async run(files, opts, api) {
      const f = files[0];
      const bytes = new Uint8Array(await f.arrayBuffer());
      const base = f.name.replace(/\.pdf$/i, '');
      if (opts.mode === 'structure') {
        api.progress(0.3, en ? 'Reading PDF…' : 'PDF 읽는 중…');
        try {
          const doc = await PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: false });
          doc.setProducer('ZeroPDF');
          api.progress(0.7, en ? 'Writing repaired PDF…' : '복구한 구조 저장 중…');
          const out = await savePdf(doc);
          return {
            items: [{ name: `${base}_repaired.pdf`, blob: bytesBlob(out) }],
            extra: note(en ? `Rebuilt the PDF structure · ${doc.getPageCount()} pages` : `PDF 구조를 다시 만들어 저장했습니다 · ${doc.getPageCount()}페이지`),
          };
        } catch (e) {
          // fall through to raster recovery
          console.warn('structure repair failed', e);
        }
      }
      api.progress(0.2, en ? 'Recovering readable pages…' : '읽을 수 있는 페이지 복구 중…');
      let src;
      try { src = await openPdfJs(bytes); }
      catch (e) {
        if (/password/i.test(String(e && e.name) + String(e))) throw new Error(en ? 'This PDF is password-protected. Use Unlock PDF first.' : '암호가 걸린 PDF입니다. 먼저 PDF 잠금해제를 사용하세요.');
        throw new Error(en ? 'No readable pages were found in this file.' : '이 파일에서 읽을 수 있는 페이지를 찾지 못했습니다.');
      }
      const count = src.numPages;
      const out = await PDFDocument.create();
      let recovered = 0;
      for (let i = 1; i <= count; i++) {
        api.progress(i / count, `${en ? 'Page' : '페이지'} ${i}/${count}`);
        try {
          const page = await src.getPage(i);
          const vp = page.getViewport({ scale: 1 });
          const { canvas } = await renderPageCanvas(src, i, { dpi: 150 });
          const jpg = await canvasToBytes(canvas, 'image/jpeg', 0.85);
          const img = await out.embedJpg(jpg);
          const p = out.addPage([vp.width, vp.height]);
          p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
          recovered++;
        } catch { /* skip unreadable page */ }
      }
      try { src.destroy(); } catch { /* ignore */ }
      if (!recovered) throw new Error(en ? 'No readable pages were found in this file.' : '이 파일에서 읽을 수 있는 페이지를 찾지 못했습니다.');
      out.setProducer('ZeroPDF');
      const repaired = await savePdf(out);
      return {
        items: [{ name: `${base}_repaired.pdf`, blob: bytesBlob(repaired) }],
        extra: note(en ? `Recovered ${recovered} of ${count} pages as images.` : `${count}페이지 중 ${recovered}페이지를 이미지로 복구했습니다.`),
      };
    },
  });
}

function note(text) {
  const p = document.createElement('p'); p.className = 'result-note'; p.textContent = text; return p;
}
