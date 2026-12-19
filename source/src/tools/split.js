import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, input, parseRangeGroups } from '../core/ui.js';
import { loadPdf, savePdf, bytesBlob, zipBlobs } from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let rangeInput, everyInput, modeSel;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      modeSel = select('mode', [
        { value: 'ranges', label: en ? 'Split by page ranges' : '페이지 범위별로 나누기' },
        { value: 'every', label: en ? 'Split every N pages' : 'N페이지마다 나누기' },
        { value: 'burst', label: en ? 'One file per page' : '모든 페이지 낱장으로 나누기' },
      ], 'ranges');
      rangeInput = input({ type: 'text', placeholder: en ? 'e.g. 1-3, 4-8, 9-12' : '예: 1-3, 4-8, 9-12', value: '' });
      everyInput = input({ type: 'number', min: '1', value: '1', style: 'max-width:120px' });
      const everyWrap = field(en ? 'Pages per file' : '파일당 페이지 수', everyInput);
      const rangeWrap = field(en ? 'Page ranges (comma separated)' : '페이지 범위 (쉼표로 구분)', rangeInput);
      const sync = () => { rangeWrap.hidden = modeSel.value !== 'ranges'; everyWrap.hidden = modeSel.value !== 'every'; };
      modeSel.addEventListener('change', sync);
      sync();
      return {
        el: optionsGrid([field(en ? 'Split method' : '분할 방식', modeSel), rangeWrap, everyWrap]),
        read: () => ({ mode: modeSel.value, ranges: rangeInput.value.trim(), every: Math.max(1, parseInt(everyInput.value, 10) || 1) }),
      };
    },
    async run(files, opts, api) {
      const f = files[0];
      const base = f.name.replace(/\.pdf$/i, '');
      const bytes = new Uint8Array(await f.arrayBuffer());
      let doc;
      try { doc = await loadPdf(bytes); } catch (e) { throw new Error(en ? 'This PDF cannot be opened. Try Repair PDF first.' : 'PDF를 열 수 없습니다. 먼저 PDF 복구를 사용해 보세요.'); }
      const count = doc.getPageCount();
      let groups;
      if (opts.mode === 'ranges') {
        if (!opts.ranges) throw new Error(en ? 'Enter page ranges, e.g. 1-3, 4-8.' : '페이지 범위를 입력하세요. 예: 1-3, 4-8');
        const parsed = parseRangeGroups(opts.ranges, count);
        if (parsed.err.length) throw new Error((en ? 'Invalid range: ' : '잘못된 범위: ') + parsed.err.join(', ') + ` (1-${count})`);
        if (!parsed.groups.length) throw new Error(en ? 'Enter at least one page range.' : '페이지 범위를 하나 이상 입력하세요.');
        groups = parsed.groups;
      } else if (opts.mode === 'every') {
        groups = [];
        for (let i = 1; i <= count; i += opts.every) groups.push({ from: i, to: Math.min(count, i + opts.every - 1), label: `${i}-${Math.min(count, i + opts.every - 1)}` });
      } else {
        groups = Array.from({ length: count }, (_, i) => ({ from: i + 1, to: i + 1, label: `${i + 1}` }));
      }
      const entries = [];
      for (let gi = 0; gi < groups.length; gi++) {
        const g = groups[gi];
        api.progress(gi / groups.length, `${g.label} (${gi + 1}/${groups.length})`);
        const out = await ctx.lib.PDFDocument.create();
        const idx = [];
        for (let p = g.from; p <= g.to; p++) idx.push(p - 1);
        const copied = await out.copyPages(doc, idx);
        copied.forEach((p) => out.addPage(p));
        out.setTitle(`${base} (${g.label})`);
        out.setProducer('ZeroPDF');
        const outBytes = await savePdf(out);
        entries.push({ name: `${base}_${g.label}.pdf`, bytes: outBytes });
      }
      if (entries.length === 1) {
        return { items: [{ name: entries[0].name, blob: new Blob([entries[0].bytes], { type: 'application/pdf' }) }] };
      }
      const zip = await zipBlobs(entries);
      return {
        items: [{ name: `${base}_split.zip`, blob: zip }],
        extra: notice(`${entries.length} ${en ? 'files' : '개 파일'} · ${entries.map((e) => e.name).slice(0, 12).join(', ')}${entries.length > 12 ? ' …' : ''}`),
      };
    },
  });
}

function notice(text) {
  const p = document.createElement('p');
  p.className = 'result-note';
  p.textContent = text;
  return p;
}
