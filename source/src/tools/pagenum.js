import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, input, checkbox } from '../core/ui.js';
import { loadPdf, savePdf, bytesBlob, pickFont, hexColor, safeWidth } from '../core/pdf.js';
import { visualInfo, toPdfPoint } from './place.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let posSel, fmtSel, startIn, sizeIn, skipChk, colorIn;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      posSel = select('pos', [
        { value: 'bc', label: en ? 'Bottom center' : '아래 가운데' },
        { value: 'br', label: en ? 'Bottom right' : '아래 오른쪽' },
        { value: 'bl', label: en ? 'Bottom left' : '아래 왼쪽' },
        { value: 'tc', label: en ? 'Top center' : '위 가운데' },
        { value: 'tr', label: en ? 'Top right' : '위 오른쪽' },
        { value: 'tl', label: en ? 'Top left' : '위 왼쪽' },
      ], 'bc');
      fmtSel = select('fmt', [
        { value: 'n', label: '1' },
        { value: 'n/N', label: '1 / N' },
        { value: 'dash', label: '- 1 -' },
        { value: 'page-n', label: en ? 'Page 1' : '페이지 1' },
      ], 'n');
      startIn = input({ type: 'number', value: '1', min: '0' });
      sizeIn = input({ type: 'number', value: '11', min: '6', max: '36' });
      skipChk = checkbox(en ? 'Skip first page (cover)' : '첫 페이지 건너뛰기', false);
      colorIn = input({ type: 'color', value: '#334155', class: 'input color-input' });
      return {
        el: optionsGrid([
          field(en ? 'Position' : '위치', posSel),
          field(en ? 'Format' : '번호 형식', fmtSel),
          field(en ? 'Start number' : '시작 번호', startIn),
          field(en ? 'Font size' : '글자 크기', sizeIn),
          field(en ? 'Color' : '색상', colorIn),
          skipChk,
        ]),
        read: () => ({
          pos: posSel.value, fmt: fmtSel.value, start: parseInt(startIn.value, 10) || 0,
          size: Math.min(48, Math.max(6, parseInt(sizeIn.value, 10) || 11)),
          skip: skipChk.querySelector('input').checked, color: colorIn.value,
        }),
      };
    },
    async run(files, opts, api) {
      const f = files[0];
      const doc = await loadPdf(new Uint8Array(await f.arrayBuffer()));
      const pages = doc.getPages();
      const total = pages.length - (opts.skip ? 1 : 0);
      if (total <= 0) throw new Error(en ? 'No pages to number.' : '번호를 넣을 페이지가 없습니다.');
      let font = null;
      for (let i = 0; i < pages.length; i++) {
        if (opts.skip && i === 0) continue;
        api.progress(i / pages.length);
        const page = pages[i];
        const num = opts.start + (i - (opts.skip ? 1 : 0));
        const text = opts.fmt === 'n/N' ? `${num} / ${total}`
          : opts.fmt === 'dash' ? `- ${num} -`
          : opts.fmt === 'page-n' ? (en ? `Page ${num}` : `페이지 ${num}`)
          : `${num}`;
        font = await pickFont(doc, text);
        const w = safeWidth(text, font, opts.size);
        const { vw, vh } = visualInfo(page);
        const mx = 28, my = opts.pos.startsWith('b') ? 24 + opts.size * 0.4 : vh - 24 - opts.size;
        let x = opts.pos.endsWith('c') ? (vw - w) / 2 : opts.pos.endsWith('l') ? mx : vw - mx - w;
        const p = toPdfPoint(page, x, my);
        page.drawText(text, { x: p.x, y: p.y, size: opts.size, font, color: hexColor(opts.color), rotate: p.rotate });
      }
      doc.setProducer('ZeroPDF');
      const out = await savePdf(doc);
      return { items: [{ name: `${f.name.replace(/\.pdf$/i, '')}_numbered.pdf`, blob: bytesBlob(out) }] };
    },
  });
}
