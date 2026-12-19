import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, input, el, parseRanges } from '../core/ui.js';
import { openPdfJs, pageTextItems, groupItemsToLines } from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let modeSel, pagesIn;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      modeSel = select('mode', [
        { value: 'table', label: en ? 'Infer table columns' : '표 열 자동 추정' },
        { value: 'lines', label: en ? 'One line per row' : '한 줄을 한 행으로' },
      ], 'table');
      pagesIn = input({ type: 'text', placeholder: en ? 'Leave empty for all pages (e.g. 1-3, 5)' : '비워 두면 전체 (예: 1-3, 5)' });
      return { el: optionsGrid([field(en ? 'Extraction mode' : '추출 방식', modeSel), field(en ? 'Pages' : '페이지 범위', pagesIn)]), read: () => ({ mode: modeSel.value, pages: pagesIn.value.trim() }) };
    },
    async run(files, opts, api) {
      const f = files[0];
      const src = await openPdfJs(new Uint8Array(await f.arrayBuffer()));
      const total = src.numPages;
      let pageNums = Array.from({ length: total }, (_, i) => i + 1);
      if (opts.pages) {
        const p = parseRanges(opts.pages, total);
        if (p.err.length) throw new Error((en ? 'Invalid range: ' : '잘못된 범위: ') + p.err.join(', '));
        if (p.pages.length) pageNums = p.pages;
      }
      const sheets = [];
      const combined = [];
      let charCount = 0;
      for (let pi = 0; pi < pageNums.length; pi++) {
        api.progress(0.05 + (pi / pageNums.length) * 0.8, `${en ? 'Page' : '페이지'} ${pageNums[pi]}`);
        const page = await src.getPage(pageNums[pi]);
        const items = await pageTextItems(page);
        const lines = groupItemsToLines(items);
        const aoa = [];
        if (opts.mode === 'lines') {
          for (const l of lines) {
            const t0 = l.text.trim();
            if (t0) { aoa.push([t0]); charCount += t0.length; }
          }
        } else {
          const rows = [];
          for (const l of lines) {
            const cells = splitCells(l.items, l.size);
            if (!cells.length) continue;
            rows.push({ y: l.y, cells });
          }
          // cluster column starts across the page
          const allStarts = [];
          rows.forEach((r) => r.cells.forEach((c) => allStarts.push(c.x)));
          allStarts.sort((a, b) => a - b);
          const avgSize = lines.reduce((a, l) => a + l.size, 0) / Math.max(1, lines.length) || 10;
          const tol = Math.max(4, avgSize * 1.1);
          const centers = [];
          for (const x of allStarts) {
            const last = centers[centers.length - 1];
            if (last && Math.abs(x - last.sum / last.n) <= tol) { last.sum += x; last.n++; }
            else centers.push({ sum: x, n: 1 });
          }
          const colX = centers.map((c) => c.sum / c.n);
          for (const r of rows) {
            const row = new Array(colX.length).fill('');
            for (const c of r.cells) {
              let best = 0, bd = Infinity;
              colX.forEach((cx, idx) => { const d = Math.abs(cx - c.x); if (d < bd) { bd = d; best = idx; } });
              row[best] = row[best] ? `${row[best]} ${c.text}` : c.text;
              charCount += c.text.length;
            }
            aoa.push(row);
          }
          // ensure rectangular enough rows
          const maxLen = aoa.reduce((m, r) => Math.max(m, r.length), 0);
          aoa.forEach((r) => { while (r.length < maxLen) r.push(''); });
        }
        sheets.push({ name: (en ? 'Page ' : '페이지 ') + pageNums[pi], aoa });
        combined.push([`=== ${en ? 'Page' : '페이지'} ${pageNums[pi]} ===`], ...aoa, []);
      }
      try { src.destroy(); } catch { /* ignore */ }
      if (!charCount) throw new Error(en ? 'No text found. Scanned PDFs need OCR PDF first.' : '글자를 찾지 못했습니다. 스캔 PDF는 먼저 OCR PDF를 사용하세요.');
      api.progress(0.9, 'XLSX');
      const XLSX = await import('xlsx');
      const wb = XLSX.utils.book_new();
      for (const s of sheets) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s.aoa), s.name.slice(0, 31));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(combined), 'All');
      const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      return {
        items: [{ name: `${f.name.replace(/\.pdf$/i, '')}.xlsx`, blob: new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }) }],
        extra: el(`<p class="result-note">${sheets.length} ${en ? 'sheets' : '시트'} · ${combined.length} ${en ? 'rows' : '행'}</p>`),
      };
    },
  });
}

function splitCells(items, size) {
  const cells = [];
  let cur = null, prevEnd = null;
  for (const it of items) {
    const gap = prevEnd === null ? 0 : it.x - prevEnd;
    if (!cur || gap > Math.max(5, size * 1.1)) {
      if (cur && cur.text.trim()) cells.push(cur);
      cur = { x: it.x, text: it.str };
    } else {
      cur.text += (/^\s+$/.test(it.str) || gap > size * 0.25 ? ' ' : '') + it.str;
    }
    prevEnd = it.x + it.width;
  }
  if (cur && cur.text.trim()) cells.push({ x: cur.x, text: cur.text.trim() });
  return cells;
}
