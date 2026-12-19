import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, input, el, parseRanges } from '../core/ui.js';
import { openPdfJs, renderPageCanvas, canvasToBytes, zipBlobs } from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let fmtSel, dpiSel, qIn, qOut, pagesIn;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      fmtSel = select('fmt', [
        { value: 'image/jpeg', label: 'JPG' },
        { value: 'image/png', label: 'PNG' },
        { value: 'image/webp', label: 'WebP' },
      ], 'image/jpeg');
      dpiSel = select('dpi', [
        { value: '72', label: en ? '72 DPI (screen)' : '72 DPI (화면용)' },
        { value: '150', label: en ? '150 DPI (recommended)' : '150 DPI (권장)' },
        { value: '300', label: en ? '300 DPI (print)' : '300 DPI (인쇄용)' },
      ], '150');
      qIn = input({ type: 'range', min: '40', max: '100', value: '88' });
      qOut = el('<span class="range-val">88%</span>');
      qIn.addEventListener('input', () => { qOut.textContent = qIn.value + '%'; });
      const qField = field(en ? 'Quality' : '화질', el('<div class="range-row"></div>'));
      qField.querySelector('.range-row').append(qIn, qOut);
      pagesIn = input({ type: 'text', placeholder: en ? 'Leave empty for all pages (e.g. 1-3, 5)' : '비워 두면 전체 (예: 1-3, 5)' });
      return {
        el: optionsGrid([field(en ? 'Format' : '이미지 형식', fmtSel), field(en ? 'Resolution' : '해상도', dpiSel), qField, field(en ? 'Pages' : '페이지 범위', pagesIn)]),
        read: () => ({ fmt: fmtSel.value, dpi: parseInt(dpiSel.value, 10), quality: parseInt(qIn.value, 10) / 100, pages: pagesIn.value.trim() }),
      };
    },
    async run(files, opts, api) {
      const f = files[0];
      const bytes = new Uint8Array(await f.arrayBuffer());
      const doc = await openPdfJs(bytes);
      const count = doc.numPages;
      let pages = Array.from({ length: count }, (_, i) => i + 1);
      if (opts.pages) {
        const p = parseRanges(opts.pages, count);
        if (p.err.length) throw new Error((en ? 'Invalid range: ' : '잘못된 범위: ') + p.err.join(', '));
        if (p.pages.length) pages = p.pages;
      }
      const ext = opts.fmt === 'image/png' ? 'png' : opts.fmt === 'image/webp' ? 'webp' : 'jpg';
      const base = f.name.replace(/\.pdf$/i, '');
      const entries = [];
      const previews = [];
      for (let i = 0; i < pages.length; i++) {
        api.progress(i / pages.length, `${en ? 'Page' : '페이지'} ${pages[i]} (${i + 1}/${pages.length})`);
        const { canvas } = await renderPageCanvas(doc, pages[i], { dpi: opts.dpi });
        let outBytes;
        let mime = opts.fmt;
        if (opts.fmt === 'image/webp') {
          const blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', opts.quality));
          if (!blob) { mime = 'image/jpeg'; outBytes = await canvasToBytes(canvas, 'image/jpeg', opts.quality); }
          else outBytes = new Uint8Array(await blob.arrayBuffer());
          if (!blob) mime = 'image/jpeg';
        } else {
          outBytes = await canvasToBytes(canvas, opts.fmt, opts.quality);
        }
        const realExt = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
        entries.push({ name: `${base}_${String(pages[i]).padStart(2, '0')}.${realExt}`, bytes: outBytes });
        if (previews.length < 4) {
          const url = URL.createObjectURL(new Blob([outBytes], { type: mime }));
          previews.push(url);
        }
      }
      try { doc.destroy(); } catch { /* ignore */ }
      const grid = el('<div class="image-previews"></div>');
      previews.forEach((url, i) => {
        const fig = el(`<figure class="img-prev"><img alt="${en ? 'Preview' : '미리보기'} ${pages[i]}" src="${url}"></figure>`);
        grid.appendChild(fig);
      });
      if (entries.length === 1) {
        const e = entries[0];
        const mime = e.name.endsWith('.png') ? 'image/png' : e.name.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
        return { items: [{ name: e.name, blob: new Blob([e.bytes], { type: mime }) }], extra: grid };
      }
      const zip = await zipBlobs(entries);
      return { items: [{ name: `${base}_${ext}.zip`, blob: zip }], extra: grid };
    },
  });
}
