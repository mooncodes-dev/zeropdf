import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, input, parseRanges } from '../core/ui.js';
import { loadPdf, savePdf, bytesBlob, degrees } from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let angleSel, scopeSel, rangeIn, rangeWrap;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      angleSel = select('angle', [
        { value: '90', label: en ? '90° clockwise' : '시계 방향 90°' },
        { value: '180', label: '180°' },
        { value: '270', label: en ? '90° counter-clockwise (270°)' : '반시계 방향 90° (270°)' },
      ], '90');
      scopeSel = select('scope', [
        { value: 'all', label: en ? 'All pages' : '모든 페이지' },
        { value: 'some', label: en ? 'Selected pages only' : '고른 페이지만' },
      ], 'all');
      rangeIn = input({ type: 'text', placeholder: en ? 'e.g. 1, 3-5' : '예: 1, 3-5' });
      rangeWrap = field(en ? 'Pages' : '페이지 범위', rangeIn);
      scopeSel.addEventListener('change', () => { rangeWrap.hidden = scopeSel.value !== 'some'; });
      rangeWrap.hidden = true;
      return {
        el: optionsGrid([field(en ? 'Rotation' : '회전 각도', angleSel), field(en ? 'Apply to' : '적용 대상', scopeSel), rangeWrap]),
        read: () => ({ angle: parseInt(angleSel.value, 10), scope: scopeSel.value, range: rangeIn.value.trim() }),
      };
    },
    async run(files, opts, api) {
      const f = files[0];
      const bytes = new Uint8Array(await f.arrayBuffer());
      const doc = await loadPdf(bytes);
      const count = doc.getPageCount();
      let targets;
      if (opts.scope === 'some') {
        if (!opts.range) throw new Error(en ? 'Enter a page range.' : '페이지 범위를 입력하세요.');
        const p = parseRanges(opts.range, count);
        if (p.err.length) throw new Error((en ? 'Invalid range: ' : '잘못된 범위: ') + p.err.join(', '));
        targets = p.pages;
      } else targets = Array.from({ length: count }, (_, i) => i + 1);
      const pages = doc.getPages();
      targets.forEach((n, i) => {
        api.progress(i / targets.length);
        const page = pages[n - 1];
        const cur = page.getRotation().angle || 0;
        page.setRotation(degrees((cur + opts.angle) % 360));
      });
      doc.setProducer('ZeroPDF');
      const out = await savePdf(doc);
      return { items: [{ name: `${f.name.replace(/\.pdf$/i, '')}_rotated.pdf`, blob: bytesBlob(out) }] };
    },
  });
}
