import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, input, el, parseRanges, button, toast } from '../core/ui.js';
import { openPdfJs, pageTextItems, groupItemsToLines } from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let sensSel, pagesIn;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      sensSel = select('sens', [
        { value: 'normal', label: en ? 'Normal' : '보통' },
        { value: 'sensitive', label: en ? 'Sensitive (more headings)' : '민감 (제목 많이 감지)' },
        { value: 'off', label: en ? 'No headings' : '제목 감지 안 함' },
      ], 'normal');
      pagesIn = input({ type: 'text', placeholder: en ? 'Leave empty for all pages (e.g. 1-3, 5)' : '비워 두면 전체 (예: 1-3, 5)' });
      return { el: optionsGrid([field(en ? 'Heading detection' : '제목 감지', sensSel), field(en ? 'Pages' : '페이지 범위', pagesIn)]), read: () => ({ sens: sensSel.value, pages: pagesIn.value.trim() }) };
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
      const pages = [];
      for (let pi = 0; pi < pageNums.length; pi++) {
        api.progress(0.1 + (pi / pageNums.length) * 0.75, `${en ? 'Page' : '페이지'} ${pageNums[pi]}`);
        const page = await src.getPage(pageNums[pi]);
        const vp = page.getViewport({ scale: 1 });
        const items = await pageTextItems(page);
        const lines = groupItemsToLines(items).map((l) => ({ ...l, cells: splitCells(l.items, l.size) }));
        pages.push({ n: pageNums[pi], vp, lines });
      }
      try { src.destroy(); } catch { /* ignore */ }
      const allSizes = [];
      pages.forEach((p) => p.lines.forEach((l) => { if (l.text.trim()) allSizes.push(l.size); }));
      if (!allSizes.length) throw new Error(en ? 'No text found. Scanned PDFs need OCR PDF first.' : '글자를 찾지 못했습니다. 스캔 PDF는 먼저 OCR PDF를 사용하세요.');
      allSizes.sort((a, b) => a - b);
      const body = allSizes[Math.floor(allSizes.length * 0.55)];
      const h1 = opts.sens === 'sensitive' ? body * 1.25 : opts.sens === 'off' ? 99 : body * 1.55;
      const h2 = opts.sens === 'sensitive' ? body * 1.12 : opts.sens === 'off' ? 99 : body * 1.28;
      const h3 = opts.sens === 'sensitive' ? body * 1.05 : opts.sens === 'off' ? 99 : body * 1.14;
      const md = [];
      let tableBuf = [];
      let listBuf = [];
      let paraBuf = [];
      const flushPara = () => { if (paraBuf.length) { md.push(paraBuf.join(' ')); md.push(''); paraBuf = []; } };
      const flushList = () => { if (listBuf.length) { md.push(...listBuf); md.push(''); listBuf = []; } };
      const flushTable = () => {
        if (tableBuf.length >= 2) {
          const cols = Math.max(...tableBuf.map((r) => r.length));
          const norm = tableBuf.map((r) => { const c = r.slice(); while (c.length < cols) c.push(''); return c.map((x) => x.replace(/\|/g, '\\|').replace(/\n/g, ' ')); });
          md.push(`| ${norm[0].join(' | ')} |`);
          md.push(`| ${norm[0].map(() => '---').join(' | ')} |`);
          for (let i = 1; i < norm.length; i++) md.push(`| ${norm[i].join(' | ')} |`);
          md.push('');
        } else if (tableBuf.length === 1) {
          md.push(tableBuf[0].join('  '));
          md.push('');
        }
        tableBuf = [];
      };
      for (let pi = 0; pi < pages.length; pi++) {
        const pg = pages[pi];
        if (pi > 0 && md.length && md[md.length - 1] !== '') md.push('');
        for (const l of pg.lines) {
          const text = l.text.trim();
          if (!text) { flushPara(); continue; }
          const isHeading = l.size >= h3 && text.length < 120;
          const isTableRow = !isHeading && l.cells.length >= 2 && l.cells.every((c) => c.x < pg.vp.width * 0.95);
          const bullet = text.match(/^([•·▪◦●○■□▫◆◇▶►‣⁃\-*])\s+(.*)$/);
          const numbered = text.match(/^(\d+)[.)]\s+(.*)$/);
          if (isHeading) {
            flushPara(); flushList(); flushTable();
            const lvl = l.size >= h1 ? '#' : l.size >= h2 ? '##' : '###';
            md.push(`${lvl} ${text}`);
            md.push('');
            continue;
          }
          if (isTableRow) {
            flushPara(); flushList();
            tableBuf.push(l.cells.map((c) => c.text.trim()));
            continue;
          }
          if (tableBuf.length) flushTable();
          if (bullet) { flushPara(); listBuf.push(`- ${bullet[2].trim()}`); continue; }
          if (numbered) { flushPara(); listBuf.push(`${numbered[1]}. ${numbered[2].trim()}`); continue; }
          flushList();
          paraBuf.push(text);
        }
        flushPara(); flushList(); flushTable();
      }
      const out = md.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
      const pre = el(`<pre class="text-preview">${escapeHtml(out.slice(0, 6000))}${out.length > 6000 ? '\n…' : ''}</pre>`);
      const copyBtn = button(en ? 'Copy Markdown' : 'Markdown 복사');
      copyBtn.addEventListener('click', async () => { try { await navigator.clipboard.writeText(out); toast(en ? 'Copied' : '복사됨'); } catch { toast('Copy failed', 'error'); } });
      const extra = el('<div class="text-result"></div>');
      extra.append(copyBtn, pre);
      return {
        items: [{ name: `${f.name.replace(/\.pdf$/i, '')}.md`, blob: new Blob(['\uFEFF' + out], { type: 'text/markdown;charset=utf-8' }) }],
        extra,
      };
    },
  });
}

function splitCells(items, size) {
  const cells = [];
  let cur = null, prevEnd = null;
  for (const it of items) {
    const gap = prevEnd === null ? 0 : it.x - prevEnd;
    if (!cur || gap > Math.max(6, size * 1.4)) {
      if (cur && cur.text.trim()) cells.push({ x: cur.x, text: cur.text });
      cur = { x: it.x, text: it.str };
    } else {
      cur.text += (/^\s+$/.test(it.str) || gap > size * 0.25 ? ' ' : '') + it.str;
    }
    prevEnd = it.x + it.width;
  }
  if (cur && cur.text.trim()) cells.push({ x: cur.x, text: cur.text });
  return cells;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
