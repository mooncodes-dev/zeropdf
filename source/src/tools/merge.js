import { t } from '../core/i18n.js';
import { runSimpleTool } from '../core/tool-ui.js';
import { loadPdf, savePdf, bytesBlob } from '../core/pdf.js';

export function mount(host, ctx) {
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: true, minFiles: 2, thumbs: true,
    actionLabel: t('run') === 'Process' ? 'Merge PDF' : 'PDF 합치기',
    async run(files, _opts, api) {
      const out = await ctx.lib.PDFDocument.create();
      let total = 0;
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        api.progress(i / files.length, `${f.name} · ${i + 1}/${files.length}`);
        const bytes = new Uint8Array(await f.arrayBuffer());
        let src;
        try {
          src = await loadPdf(bytes);
        } catch (e) {
          if (String(e && e.name).includes('Encrypted') || /encrypt/i.test(String(e))) {
            throw new Error(`"${f.name}" is password-protected. Unlock it first.`);
          }
          throw new Error(`"${f.name}": ${e.message || e}`);
        }
        const pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach((p) => out.addPage(p));
        total += pages.length;
      }
      out.setTitle('Merged with ZeroPDF');
      out.setProducer('ZeroPDF');
      out.setCreator('ZeroPDF');
      const bytes = await savePdf(out);
      return {
        items: [{ name: 'merged.pdf', blob: bytesBlob(bytes) }],
        extra: el(`<p class="result-note">${total} ${ctx.lang === 'en' ? 'pages merged' : '페이지를 합쳤습니다'}</p>`),
      };
    },
  });
}

function el(html) {
  const d = document.createElement('template');
  d.innerHTML = html.trim();
  return d.content.firstElementChild;
}
