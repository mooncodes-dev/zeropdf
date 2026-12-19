import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, input, el } from '../core/ui.js';
import { createOffscreenFrame, frameToPdf, pagePoints } from '../core/htmlpdf.js';
import { bytesBlob } from '../core/pdf.js';

const SHEET_CSS = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Noto Sans KR", "Malgun Gothic", -apple-system, sans-serif; font-size: 11px; color: #111827; }
  .sheet-title { font-size: 15px; font-weight: 700; margin: 0 0 8px; }
  table { border-collapse: collapse; width: 100%; table-layout: auto; }
  td { border: 1px solid #cbd5e1; padding: 3px 6px; vertical-align: top; white-space: pre-wrap; word-break: break-word; }
  tr:first-child td { background: #f1f5f9; font-weight: 600; }
  .sheet + .sheet { page-break-before: always; margin-top: 24px; }
`;

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let orientSel, marginIn, headerChk;
  runSimpleTool(host, ctx.tool, {
    accept: '.xlsx,.xls,.csv', multiple: false,
    buildOptions() {
      orientSel = select('orient', [
        { value: 'auto', label: en ? 'Auto (landscape for wide tables)' : '자동 (넓은 표는 가로)' },
        { value: 'portrait', label: en ? 'Portrait' : '세로' },
        { value: 'landscape', label: en ? 'Landscape' : '가로' },
      ], 'auto');
      marginIn = input({ type: 'number', value: '10', min: '0', max: '40' });
      headerChk = el('<label class="check"><input type="checkbox" checked><span>' + (en ? 'Use the first row as a header' : '첫 행을 머리글로 사용') + '</span></label>');
      return {
        el: optionsGrid([field(en ? 'Orientation' : '방향', orientSel), field(en ? 'Margin (mm)' : '여백 (mm)', marginIn), headerChk]),
        read: () => ({ orient: orientSel.value, margin: Math.max(0, Math.min(50, parseFloat(marginIn.value) || 0)), header: headerChk.querySelector('input').checked }),
      };
    },
    async run(files, opts, api) {
      const f = files[0];
      api.progress(0.1, en ? 'Reading spreadsheet…' : '스프레드시트 읽는 중…');
      const XLSX = await import('xlsx');
      let wb;
      try {
        const buf = await f.arrayBuffer();
        wb = XLSX.read(buf, { type: 'array', cellDates: true, cellNF: false });
      } catch (e) {
        throw new Error(en ? 'Could not read this spreadsheet file.' : '스프레드시트 파일을 읽을 수 없습니다.');
      }
      const sheets = wb.SheetNames.map((name) => ({
        name,
        rows: XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: false, defval: '', blankrows: false }),
      })).filter((s) => s.rows.length);
      if (!sheets.length) throw new Error(en ? 'The workbook has no data.' : '통합 문서에 데이터가 없습니다.');
      const maxCols = Math.max(...sheets.map((s) => Math.max(...s.rows.map((r) => r.length))));
      const orientation = opts.orient === 'auto' ? (maxCols > 6 ? 'landscape' : 'portrait') : opts.orient;
      const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const parts = sheets.map((s) => {
        const body = s.rows.map((r, ri) => {
          const tag = opts.header && ri === 0 ? 'td' : 'td';
          return `<tr>${r.map((c) => `<${tag}>${esc(c)}</${tag}>`).join('')}</tr>`;
        }).join('');
        return `<div class="sheet"><div class="sheet-title">${esc(s.name)}</div><table>${body}</table></div>`;
      }).join('');
      const html = `<!doctype html><html><head><meta charset="utf-8"><style>${SHEET_CSS}</style></head><body>${parts}</body></html>`;
      api.progress(0.35, en ? 'Laying out pages…' : '페이지 배치 중…');
      const { w } = pagePoints('a4', orientation);
      const marginPt = opts.margin * (72 / 25.4);
      const frame = await createOffscreenFrame(html, w - 2 * marginPt);
      try {
        const { bytes, pages } = await frameToPdf(frame, { pageSize: 'a4', orientation, marginMm: opts.margin, title: f.name });
        api.progress(0.95);
        return {
          items: [{ name: `${f.name.replace(/\.(xlsx|xls|csv)$/i, '')}.pdf`, blob: bytesBlob(bytes) }],
          extra: el(`<p class="result-note">${sheets.length} ${en ? 'sheets' : '시트'} · ${pages} ${en ? 'pages' : '페이지'} · ${orientation === 'landscape' ? (en ? 'landscape' : '가로') : (en ? 'portrait' : '세로')}</p>`),
        };
      } finally { frame.remove(); }
    },
  });
}
