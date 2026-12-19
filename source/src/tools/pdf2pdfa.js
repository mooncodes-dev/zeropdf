import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, el } from '../core/ui.js';
import {
  PDFDocument, savePdf, bytesBlob, openPdfJs, renderPageCanvas, canvasToBytes,
  PDFName, fetchAsset,
} from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let dpiSel;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      dpiSel = select('dpi', [
        { value: '150', label: en ? '150 DPI (recommended)' : '150 DPI (권장)' },
        { value: '200', label: en ? '200 DPI (higher quality)' : '200 DPI (고화질)' },
        { value: '300', label: en ? '300 DPI (archive, large)' : '300 DPI (보관용, 큰 용량)' },
      ], '150');
      return { el: optionsGrid([field(en ? 'Image resolution' : '페이지 해상도', dpiSel)]), read: () => ({ dpi: parseInt(dpiSel.value, 10) }) };
    },
    async run(files, opts, api) {
      const f = files[0];
      const src = await openPdfJs(new Uint8Array(await f.arrayBuffer()));
      const count = src.numPages;
      const out = await PDFDocument.create();
      for (let i = 1; i <= count; i++) {
        api.progress((i - 1) / count, `${en ? 'Page' : '페이지'} ${i}/${count} · ${opts.dpi} DPI`);
        const page = await src.getPage(i);
        const vp = page.getViewport({ scale: 1 });
        const { canvas } = await renderPageCanvas(src, i, { dpi: opts.dpi });
        const jpg = await canvasToBytes(canvas, 'image/jpeg', 0.86);
        const img = await out.embedJpg(jpg);
        const p = out.addPage([vp.width, vp.height]);
        p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
      }
      try { src.destroy(); } catch { /* ignore */ }
      api.progress(0.9, en ? 'Writing PDF/A metadata…' : 'PDF/A 메타데이터 작성 중…');

      const now = new Date();
      const iso = now.toISOString().replace(/\.\d{3}Z$/, 'Z');
      const title = f.name.replace(/\.pdf$/i, '');
      out.setTitle(title);
      out.setProducer('ZeroPDF');
      out.setCreator('ZeroPDF');
      out.setCreationDate(now);
      out.setModificationDate(now);
      try { out.catalog.set(PDFName.of('Lang'), ctx.lib.PDFString.of('ko-KR')); } catch { /* optional */ }

      // Output intent (sRGB ICC)
      try {
        const icc = await fetchAsset('sRGB.icc');
        const c = out.context;
        const iccRef = c.register(c.flateStream(icc, { N: 3, Alternate: 'DeviceRGB' }));
        const oi = c.obj({
          Type: 'OutputIntent', S: 'GTS_PDFA1',
          OutputConditionIdentifier: 'sRGB IEC61966-2.1',
          Info: 'sRGB IEC61966-2.1', RegistryName: 'http://www.color.org',
          DestOutputProfile: iccRef,
        });
        const arr = c.obj([]);
        arr.push(oi);
        out.catalog.set(PDFName.of('OutputIntents'), arr);
      } catch (e) { console.warn('output intent failed', e); }

      // XMP metadata with PDF/A-2b identification
      try {
        const esc = (s) => String(s).replace(/[<>&]/g, (m) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[m]));
        const xmp = `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/">
   <pdfaid:part>2</pdfaid:part>
   <pdfaid:conformance>B</pdfaid:conformance>
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">
   <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${esc(title)}</rdf:li></rdf:Alt></dc:title>
   <dc:creator><rdf:Seq><rdf:li>ZeroPDF</rdf:li></rdf:Seq></dc:creator>
   <dc:description><rdf:Alt><rdf:li xml:lang="x-default">Converted to PDF/A-2b structure with ZeroPDF</rdf:li></rdf:Alt></dc:description>
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/">
   <xmp:CreatorTool>ZeroPDF</xmp:CreatorTool>
   <xmp:Producer>ZeroPDF</xmp:Producer>
   <xmp:CreateDate>${iso}</xmp:CreateDate>
   <xmp:ModifyDate>${iso}</xmp:ModifyDate>
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:pdf="http://ns.adobe.com/pdf/1.3/">
   <pdf:Producer>ZeroPDF</pdf:Producer>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
        const c = out.context;
        const xmpStream = c.stream(xmp, { Type: 'Metadata', Subtype: 'XML' });
        const ref = c.register(xmpStream);
        out.catalog.set(PDFName.of('Metadata'), ref);
      } catch (e) { console.warn('xmp failed', e); }

      const bytes = await savePdf(out);
      return {
        items: [{ name: `${title}_PDFA.pdf`, blob: bytesBlob(bytes) }],
        extra: el(`<p class="result-note">${en ? 'PDF/A-2b structure: image-only pages, sRGB output intent, XMP metadata.' : 'PDF/A-2b 구조: 이미지 전용 페이지 · sRGB 출력 의도 · XMP 메타데이터 · 암호/글꼴/투명도 제거'}</p>`),
      };
    },
  });
}
