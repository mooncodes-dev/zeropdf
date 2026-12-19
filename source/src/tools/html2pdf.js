import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, input, textarea, el } from '../core/ui.js';
import { createOffscreenFrame, frameToPdf, pagePoints } from '../core/htmlpdf.js';
import { bytesBlob } from '../core/pdf.js';

const BASE_CSS = `
  * { box-sizing: border-box; }
  body { margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans KR", "Malgun Gothic", sans-serif; color: #111827; line-height: 1.6; font-size: 14px; background: #fff; }
  img { max-width: 100%; height: auto; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; vertical-align: top; }
  h1, h2, h3 { line-height: 1.3; }
  pre { white-space: pre-wrap; word-break: break-word; }
`;

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let htmlArea, sizeSel, orientSel, marginIn, htmlFileIn, currentName = 'document';
  runSimpleTool(host, ctx.tool, {
    accept: '.html,.htm,text/html', multiple: false,
    buildOptions() {
      htmlArea = textarea({ rows: '8', placeholder: en ? 'Paste HTML code here, or choose an .html file above' : 'HTML 코드를 붙여넣거나 위에서 .html 파일을 선택하세요', spellcheck: 'false' });
      htmlFileIn = input({ type: 'file', accept: '.html,.htm,text/html' });
      htmlFileIn.addEventListener('change', async () => {
        const f = htmlFileIn.files[0];
        if (!f) return;
        currentName = f.name.replace(/\.html?$/i, '');
        htmlArea.value = await f.text();
      });
      sizeSel = select('size', [{ value: 'a4', label: 'A4' }, { value: 'letter', label: 'Letter' }], 'a4');
      orientSel = select('orient', [{ value: 'portrait', label: en ? 'Portrait' : '세로' }, { value: 'landscape', label: en ? 'Landscape' : '가로' }], 'portrait');
      marginIn = input({ type: 'number', value: '12', min: '0', max: '40' });
      return {
        el: optionsGrid([
          field(en ? 'HTML file (optional)' : 'HTML 파일 (선택)', htmlFileIn),
          field(en ? 'HTML code' : 'HTML 코드', htmlArea),
          field(en ? 'Page size' : '용지 크기', sizeSel),
          field(en ? 'Orientation' : '방향', orientSel),
          field(en ? 'Margin (mm)' : '여백 (mm)', marginIn),
        ]),
        read: () => ({ html: htmlArea.value, size: sizeSel.value, orient: orientSel.value, margin: Math.max(0, Math.min(50, parseFloat(marginIn.value) || 0)) }),
      };
    },
    async run(files, opts, api) {
      if (files[0]) currentName = files[0].name.replace(/\.html?$/i, '');
      const userHtml = (opts.html || '').trim() || (files[0] ? (await files[0].text()).trim() : '');
      if (!userHtml) throw new Error(en ? 'Paste HTML code or choose an HTML file.' : 'HTML 코드를 붙여넣거나 HTML 파일을 선택하세요.');
      api.progress(0.1, en ? 'Rendering HTML…' : 'HTML 렌더링 중…');
      const { w } = pagePoints(opts.size, opts.orient);
      const marginPt = opts.margin * (72 / 25.4);
      const contentW = w - 2 * marginPt;
      const full = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${BASE_CSS}</style></head><body>${userHtml}</body></html>`;
      const frame = await createOffscreenFrame(full, contentW);
      try {
        api.progress(0.4, en ? 'Laying out pages…' : '페이지 배치 중…');
        const { bytes, pages } = await frameToPdf(frame, { pageSize: opts.size, orientation: opts.orient, marginMm: opts.margin, title: currentName });
        api.progress(0.95);
        return {
          items: [{ name: `${currentName}.pdf`, blob: bytesBlob(bytes) }],
          extra: (() => { const p = el(`<p class="result-note">${pages} ${en ? 'pages' : '페이지'}</p>`); return p; })(),
        };
      } finally { frame.remove(); }
    },
  });
}
