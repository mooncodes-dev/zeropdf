import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, el } from '../core/ui.js';
import { openPdfJs, renderPageCanvas, canvasToBlob } from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let qualitySel;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      qualitySel = select('q', [
        { value: '120', label: en ? 'Standard (120 DPI)' : '표준 (120 DPI)' },
        { value: '160', label: en ? 'High (160 DPI)' : '높음 (160 DPI)' },
      ], '120');
      return { el: optionsGrid([field(en ? 'Slide image quality' : '슬라이드 이미지 화질', qualitySel)]), read: () => ({ dpi: parseInt(qualitySel.value, 10) }) };
    },
    async run(files, opts, api) {
      const f = files[0];
      const bytes = new Uint8Array(await f.arrayBuffer());
      const src = await openPdfJs(bytes);
      const count = src.numPages;
      const first = await src.getPage(1);
      const vp0 = first.getViewport({ scale: 1 });
      const wIn = Math.min(56, Math.max(2, vp0.width / 72));
      const hIn = Math.min(56, Math.max(2, vp0.height / 72));
      const pptxgen = (await import('pptxgenjs')).default;
      const pptx = new pptxgen();
      pptx.defineLayout({ name: 'ZP_LAYOUT', width: wIn, height: hIn });
      pptx.layout = 'ZP_LAYOUT';
      pptx.author = 'ZeroPDF';
      pptx.title = f.name.replace(/\.pdf$/i, '');
      for (let i = 1; i <= count; i++) {
        api.progress((i - 1) / count, `${en ? 'Page' : '페이지'} ${i}/${count}`);
        const { canvas } = await renderPageCanvas(src, i, { dpi: opts.dpi });
        const blob = await canvasToBlob(canvas, 'image/jpeg', 0.86);
        const dataUrl = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
        const slide = pptx.addSlide();
        slide.addImage({ data: dataUrl, x: 0, y: 0, w: wIn, h: hIn });
      }
      try { src.destroy(); } catch { /* ignore */ }
      api.progress(0.95, en ? 'Building PPTX…' : 'PPTX 만드는 중…');
      const blob = await pptx.write({ outputType: 'blob' });
      return {
        items: [{ name: `${f.name.replace(/\.pdf$/i, '')}.pptx`, blob }],
        extra: el(`<p class="result-note">${count} ${en ? 'slides' : '슬라이드'} · ${wIn.toFixed(2)}×${hIn.toFixed(2)} in</p>`),
      };
    },
  });
}
