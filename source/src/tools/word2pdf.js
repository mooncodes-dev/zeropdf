import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, input, el } from '../core/ui.js';
import { createOffscreenFrame, frameToPdf, pagePoints } from '../core/htmlpdf.js';
import { bytesBlob } from '../core/pdf.js';

const DOC_CSS = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", -apple-system, sans-serif; font-size: 14px; line-height: 1.7; color: #111827; word-break: break-word; }
  h1 { font-size: 26px; margin: 0 0 18px; } h2 { font-size: 21px; margin: 22px 0 10px; } h3 { font-size: 17px; margin: 18px 0 8px; }
  h4, h5, h6 { font-size: 15px; margin: 14px 0 6px; }
  p { margin: 0 0 10px; }
  table { border-collapse: collapse; width: 100%; margin: 10px 0 16px; table-layout: auto; }
  td, th { border: 1px solid #94a3b8; padding: 5px 8px; vertical-align: top; font-size: 13px; }
  img { max-width: 100%; height: auto; }
  ul, ol { margin: 0 0 10px; padding-left: 22px; }
  a { color: #1d4ed8; }
  blockquote { margin: 10px 0; padding-left: 12px; border-left: 3px solid #cbd5e1; color: #475569; }
`;

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let sizeSel, orientSel, marginIn;
  runSimpleTool(host, ctx.tool, {
    accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document', multiple: false,
    buildOptions() {
      sizeSel = select('size', [{ value: 'a4', label: 'A4' }, { value: 'letter', label: 'Letter' }], 'a4');
      orientSel = select('orient', [{ value: 'portrait', label: en ? 'Portrait' : '세로' }, { value: 'landscape', label: en ? 'Landscape' : '가로' }], 'portrait');
      marginIn = input({ type: 'number', value: '16', min: '0', max: '40' });
      return {
        el: optionsGrid([field(en ? 'Page size' : '용지 크기', sizeSel), field(en ? 'Orientation' : '방향', orientSel), field(en ? 'Margin (mm)' : '여백 (mm)', marginIn)]),
        read: () => ({ size: sizeSel.value, orient: orientSel.value, margin: Math.max(0, Math.min(50, parseFloat(marginIn.value) || 0)) }),
      };
    },
    async run(files, opts, api) {
      const f = files[0];
      api.progress(0.1, en ? 'Reading DOCX…' : 'DOCX 읽는 중…');
      const mammoth = (await import('mammoth')).default || await import('mammoth');
      let result;
      try {
        const buf = await f.arrayBuffer();
        result = await mammoth.convertToHtml({ arrayBuffer: buf }, {
          convertImage: mammoth.images.imgElement(async (image) => {
            const base64 = await image.read('base64');
            return { src: `data:${image.contentType};base64,${base64}` };
          }),
        });
      } catch (e) {
        throw new Error(en ? 'Could not read this DOCX file. Make sure it is a Word .docx document.' : 'DOCX 파일을 읽을 수 없습니다. Word .docx 문서인지 확인하세요.');
      }
      const html = result.value || '';
      if (!html.trim()) throw new Error(en ? 'The document is empty.' : '문서에 내용이 없습니다.');
      api.progress(0.35, en ? 'Laying out pages…' : '페이지 배치 중…');
      const { w } = pagePoints(opts.size, opts.orient);
      const marginPt = opts.margin * (72 / 25.4);
      const full = `<!doctype html><html><head><meta charset="utf-8"><style>${DOC_CSS}</style></head><body>${html}</body></html>`;
      const frame = await createOffscreenFrame(full, w - 2 * marginPt);
      try {
        const { bytes, pages } = await frameToPdf(frame, { pageSize: opts.size, orientation: opts.orient, marginMm: opts.margin, title: f.name.replace(/\.docx$/i, '') });
        api.progress(0.95);
        const extra = el(`<p class="result-note">${pages} ${en ? 'pages' : '페이지'}</p>`);
        if (result.messages && result.messages.length) extra.textContent += ` · ${result.messages.length} ${en ? 'notes' : '개 단순화'}`;
        return { items: [{ name: `${f.name.replace(/\.docx$/i, '')}.pdf`, blob: bytesBlob(bytes) }], extra };
      } finally { frame.remove(); }
    },
  });
}
