import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, input, el, fmtBytes } from '../core/ui.js';
import { PDFDocument, savePdf, bytesBlob, openPdfJs, renderPageCanvas, canvasToBytes } from '../core/pdf.js';

const PRESETS = {
  light: { dpi: 150, quality: 0.8 },
  recommended: { dpi: 110, quality: 0.68 },
  strong: { dpi: 72, quality: 0.5 },
};

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let presetSel, dpiIn, qIn, qOut, customChk;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      presetSel = select('preset', [
        { value: 'light', label: en ? 'Light (better quality)' : '낮음 (화질 우선)' },
        { value: 'recommended', label: en ? 'Recommended' : '권장' },
        { value: 'strong', label: en ? 'Strong (smallest file)' : '강력 (최소 용량)' },
        { value: 'custom', label: en ? 'Custom' : '사용자 지정' },
      ], 'recommended');
      dpiIn = input({ type: 'number', min: '50', max: '300', value: '110' });
      qIn = input({ type: 'range', min: '30', max: '95', value: '68' });
      qOut = el('<span class="range-val">68%</span>');
      qIn.addEventListener('input', () => { qOut.textContent = qIn.value + '%'; });
      const qField = field(en ? 'JPEG quality' : '이미지 화질', el('<div class="range-row"></div>'));
      qField.querySelector('.range-row').append(qIn, qOut);
      customChk = el('<label class="check"><input type="checkbox"><span>' + (en ? 'Use custom resolution and quality' : '해상도·화질 직접 지정') + '</span></label>');
      const sync = () => {
        const c = customChk.querySelector('input').checked;
        dpiIn.disabled = !c; qIn.disabled = !c;
        if (c && presetSel.value !== 'custom') { presetSel.value = 'custom'; }
      };
      customChk.querySelector('input').addEventListener('change', sync);
      dpiIn.disabled = true; qIn.disabled = true;
      return {
        el: optionsGrid([field(en ? 'Compression level' : '압축 수준', presetSel), customChk, field(en ? 'Resolution (DPI)' : '해상도 (DPI)', dpiIn), qField]),
        read: () => {
          const p = PRESETS[presetSel.value] || PRESETS.recommended;
          const custom = customChk.querySelector('input').checked;
          return {
            dpi: custom ? Math.min(300, Math.max(50, parseInt(dpiIn.value, 10) || p.dpi)) : p.dpi,
            quality: custom ? Math.min(0.95, Math.max(0.3, (parseInt(qIn.value, 10) || 68) / 100)) : p.quality,
          };
        },
      };
    },
    async run(files, opts, api) {
      const f = files[0];
      const original = new Uint8Array(await f.arrayBuffer());
      const src = await openPdfJs(original);
      const count = src.numPages;
      const out = await PDFDocument.create();
      for (let i = 1; i <= count; i++) {
        api.progress((i - 1) / count, `${en ? 'Page' : '페이지'} ${i}/${count} · ${opts.dpi} DPI`);
        const page = await src.getPage(i);
        const base = page.getViewport({ scale: 1 });
        const { canvas } = await renderPageCanvas(src, i, { dpi: opts.dpi });
        const jpg = await canvasToBytes(canvas, 'image/jpeg', opts.quality);
        const img = await out.embedJpg(jpg);
        const p = out.addPage([base.width, base.height]);
        p.drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });
      }
      out.setProducer('ZeroPDF');
      const compressed = await savePdf(out);
      try { src.destroy(); } catch { /* ignore */ }
      const saved = original.length - compressed.length;
      const pct = Math.round((saved / original.length) * 100);
      const useOriginal = compressed.length >= original.length;
      const finalBytes = useOriginal ? original : compressed;
      const base = f.name.replace(/\.pdf$/i, '');
      const extra = el(`<div class="size-compare">
          <div class="sc-box"><span>${en ? 'Before' : '압축 전'}</span><strong>${fmtBytes(original.length)}</strong></div>
          <div class="sc-arrow">→</div>
          <div class="sc-box sc-after"><span>${en ? 'After' : '압축 후'}</span><strong>${fmtBytes(finalBytes.length)}</strong></div>
          <div class="sc-badge">${useOriginal ? (en ? 'Original is already smaller' : '원본이 더 작아 원본 유지') : saved > 0 ? (en ? `${pct}% smaller` : `${pct}% 줄어듦`) : (en ? 'No size change' : '크기 변화 없음')}</div>
        </div>`);
      return {
        items: [{ name: useOriginal ? `${base}.pdf` : `${base}_compressed.pdf`, blob: bytesBlob(finalBytes) }],
        extra,
      };
    },
  });
}
