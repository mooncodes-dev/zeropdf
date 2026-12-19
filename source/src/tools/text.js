import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, input, button, parseRanges, el, toast } from '../core/ui.js';
import { extractPdfText } from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let pagesIn;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      pagesIn = input({ type: 'text', placeholder: en ? 'Leave empty for all pages (e.g. 1-3, 5)' : '비워 두면 전체 (예: 1-3, 5)' });
      return {
        el: optionsGrid([field(en ? 'Pages' : '페이지 범위', pagesIn)]),
        read: () => ({ pages: pagesIn.value.trim() }),
      };
    },
    async run(files, opts, api) {
      const f = files[0];
      const bytes = new Uint8Array(await f.arrayBuffer());
      let pages = null;
      if (opts.pages) {
        const guess = Math.max(1, (opts.pages.match(/\d+/g) || ['1']).reduce((m, x) => Math.max(m, parseInt(x, 10)), 1));
        const p = parseRanges(opts.pages, guess);
        if (p.err.length) throw new Error((en ? 'Invalid range: ' : '잘못된 범위: ') + p.err.join(', '));
        pages = p.pages;
      }
      api.progress(0.2, 'PDF');
      const res = await extractPdfText(bytes, { pages });
      api.progress(0.9);
      const text = res.map((r) => `=== ${en ? 'Page' : '페이지'} ${r.page} ===\n${r.text}`).join('\n\n');
      const chars = res.reduce((n, r) => n + r.text.length, 0);
      const pre = el(`<pre class="text-preview">${escapeHtml(text.slice(0, 6000))}${text.length > 6000 ? '\n…' : ''}</pre>`);
      const copyBtn = button(en ? 'Copy text' : '텍스트 복사');
      copyBtn.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(text); toast(en ? 'Copied' : '복사됨'); } catch { toast(en ? 'Copy failed' : '복사 실패', 'error'); }
      });
      const extra = el('<div class="text-result"></div>');
      extra.append(copyBtn, pre);
      const note = el(`<p class="result-note">${res.length} ${en ? 'pages' : '페이지'} · ${chars.toLocaleString()} ${en ? 'characters' : '글자'}</p>`);
      extra.prepend(note);
      if (chars === 0) extra.prepend(el(`<div class="alert alert-info">${en ? 'No text layer found. This looks like a scanned PDF — use OCR PDF first.' : '글자 정보가 없습니다. 스캔 PDF라면 먼저 OCR PDF를 사용해 보세요.'}</div>`));
      return {
        items: [{ name: `${f.name.replace(/\.pdf$/i, '')}.txt`, blob: new Blob(['\uFEFF' + text], { type: 'text/plain;charset=utf-8' }) }],
        extra,
      };
    },
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
