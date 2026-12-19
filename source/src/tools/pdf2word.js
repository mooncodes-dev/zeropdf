import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, input, el, parseRanges } from '../core/ui.js';
import { openPdfJs, pageTextItems, groupItemsToLines } from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let pagesIn;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      pagesIn = input({ type: 'text', placeholder: en ? 'Leave empty for all pages (e.g. 1-3, 5)' : '비워 두면 전체 (예: 1-3, 5)' });
      return { el: optionsGrid([field(en ? 'Pages' : '페이지 범위', pagesIn)]), read: () => ({ pages: pagesIn.value.trim() }) };
    },
    async run(files, opts, api) {
      const f = files[0];
      const bytes = new Uint8Array(await f.arrayBuffer());
      api.progress(0.05, en ? 'Reading PDF…' : 'PDF 읽는 중…');
      const src = await openPdfJs(bytes);
      const total = src.numPages;
      let pageNums = Array.from({ length: total }, (_, i) => i + 1);
      if (opts.pages) {
        const p = parseRanges(opts.pages, total);
        if (p.err.length) throw new Error((en ? 'Invalid range: ' : '잘못된 범위: ') + p.err.join(', '));
        if (p.pages.length) pageNums = p.pages;
      }
      const allLines = [];
      for (let i = 0; i < pageNums.length; i++) {
        api.progress(0.1 + (i / pageNums.length) * 0.7, `${en ? 'Page' : '페이지'} ${pageNums[i]}`);
        const page = await src.getPage(pageNums[i]);
        const vp = page.getViewport({ scale: 1 });
        const items = await pageTextItems(page);
        const lines = groupItemsToLines(items);
        lines.forEach((l) => allLines.push({ ...l, page: pageNums[i], pageW: vp.width, pageH: vp.height }));
      }
      try { src.destroy(); } catch { /* ignore */ }
      if (!allLines.length) throw new Error(en ? 'No text found. This looks like a scanned PDF — run OCR PDF first.' : '글자를 찾지 못했습니다. 스캔 PDF라면 먼저 OCR PDF를 사용하세요.');
      const docx = await import('docx');
      const { Document, Packer, Paragraph, TextRun, HeadingLevel } = docx;
      const sizes = allLines.map((l) => l.size).sort((a, b) => a - b);
      const bodySize = sizes[Math.floor(sizes.length * 0.5)] || 11;
      const children = [];
      let i = 0;
      while (i < allLines.length) {
        const l = allLines[i];
        const text = l.text.trim();
        if (!text) { i++; continue; }
        const ratio = l.size / bodySize;
        if (ratio >= 1.8) { children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text, size: Math.round(l.size * 2), bold: true })] })); i++; continue; }
        if (ratio >= 1.35) { children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text, size: Math.round(l.size * 2), bold: true })] })); i++; continue; }
        if (ratio >= 1.12) { children.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text, size: Math.round(l.size * 2), bold: true })] })); i++; continue; }
        // merge continuation lines into a paragraph
        let buf = text;
        const lastItem = l.items[l.items.length - 1];
        const endX = lastItem ? lastItem.x + lastItem.width : 0;
        let j = i + 1;
        while (j < allLines.length && allLines[j].page === l.page) {
          const n = allLines[j];
          const nt = n.text.trim();
          if (!nt) { j++; break; }
          const nr = n.size / bodySize;
          if (nr >= 1.12 || nr < 0.75) break;
          if (Math.abs(n.size - l.size) > l.size * 0.25) break;
          const gap = l.y - n.y;
          if (gap < 0 || gap > l.size * 2.4) break;
          const prevEndsSentence = /[.!?。！？:：]$/.test(buf);
          const prevShort = endX < l.pageW * 0.75 && buf.length < 40;
          if (prevEndsSentence && prevShort) break;
          // Korean text: join without a space if previous ends with a Hangul/Latin word piece; use space for latin.
          const needsSpace = /[A-Za-z0-9,;]$/.test(buf) && /^[A-Za-z0-9]/.test(nt);
          buf += (needsSpace ? ' ' : '') + nt;
          j++;
        }
        children.push(new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: buf, size: Math.round(l.size * 2) })] }));
        i = j;
      }
      const d = new Document({
        styles: { default: { document: { run: { font: 'Malgun Gothic', size: 22 } } } },
        sections: [{ children }],
      });
      api.progress(0.9, en ? 'Building DOCX…' : 'DOCX 만드는 중…');
      const blob = await Packer.toBlob(d);
      return {
        items: [{ name: `${f.name.replace(/\.pdf$/i, '')}.docx`, blob }],
        extra: el(`<p class="result-note">${pageNums.length} ${en ? 'pages' : '페이지'} · ${children.length} ${en ? 'paragraphs' : '문단'}</p>`),
      };
    },
  });
}
