import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, input } from '../core/ui.js';
import {
  PDFDocument, savePdf, bytesBlob, canvasToBytes, fileToCanvas, A4, A4_LANDSCAPE,
} from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let sizeSel, orientSel, marginIn;
  runSimpleTool(host, ctx.tool, {
    accept: 'image/jpeg,image/png,image/webp,image/gif,image/bmp', multiple: true, thumbs: true,
    dropLabel: en ? 'Drop images here or click to choose' : '이미지를 끌어다 놓거나 클릭해서 선택하세요',
    buildOptions() {
      sizeSel = select('size', [
        { value: 'fit', label: en ? 'Fit to image size' : '이미지 크기에 맞춤' },
        { value: 'a4', label: 'A4' },
        { value: 'letter', label: 'Letter' },
      ], 'a4');
      orientSel = select('orient', [
        { value: 'auto', label: en ? 'Auto' : '자동' },
        { value: 'portrait', label: en ? 'Portrait' : '세로' },
        { value: 'landscape', label: en ? 'Landscape' : '가로' },
      ], 'auto');
      marginIn = input({ type: 'number', value: '10', min: '0', max: '40' });
      return {
        el: optionsGrid([
          field(en ? 'Page size' : '용지 크기', sizeSel),
          field(en ? 'Orientation' : '방향', orientSel),
          field(en ? 'Margin (mm)' : '여백 (mm)', marginIn),
        ]),
        read: () => ({ size: sizeSel.value, orient: orientSel.value, margin: Math.max(0, Math.min(60, parseFloat(marginIn.value) || 0)) }),
      };
    },
    async run(files, opts, api) {
      const doc = await PDFDocument.create();
      const mm = 72 / 25.4;
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        api.progress(i / files.length, `${f.name} (${i + 1}/${files.length})`);
        let canvas;
        try { canvas = await fileToCanvas(f, 4500); }
        catch { throw new Error(`"${f.name}": ${en ? 'unsupported image' : '지원하지 않는 이미지'}`); }
        const jpg = await canvasToBytes(canvas, 'image/jpeg', 0.9);
        const img = await doc.embedJpg(jpg);
        if (opts.size === 'fit') {
          const w = canvas.width * 0.75, h = canvas.height * 0.75;
          const page = doc.addPage([w, h]);
          page.drawImage(img, { x: 0, y: 0, width: w, height: h });
        } else {
          const base = opts.size === 'letter' ? [612, 792] : A4;
          let [pw, ph] = base;
          if (opts.orient === 'landscape' || (opts.orient === 'auto' && canvas.width > canvas.height)) [pw, ph] = [Math.max(pw, ph), Math.min(pw, ph)];
          else if (opts.orient === 'portrait') { [pw, ph] = [Math.min(pw, ph), Math.max(pw, ph)]; }
          else { [pw, ph] = [Math.min(pw, ph), Math.max(pw, ph)]; }
          const page = doc.addPage([pw, ph]);
          const m = opts.margin * mm;
          const aw = pw - 2 * m, ah = ph - 2 * m;
          const scale = Math.min(aw / canvas.width, ah / canvas.height);
          const w = canvas.width * scale, h = canvas.height * scale;
          page.drawImage(img, { x: m + (aw - w) / 2, y: m + (ah - h) / 2, width: w, height: h });
        }
      }
      doc.setTitle('Images to PDF');
      doc.setProducer('ZeroPDF');
      const out = await savePdf(doc);
      const name = files.length > 1 ? `${files[0].name.replace(/\.[^.]+$/, '')}_images.pdf` : `${files[0].name.replace(/\.[^.]+$/, '')}.pdf`;
      return { items: [{ name, blob: bytesBlob(out) }], extra: note(`${files.length} ${en ? 'images → ' : '장 → '}${files.length} ${en ? 'pages' : '페이지'}`) };
    },
  });
}

function note(text) {
  const p = document.createElement('p'); p.className = 'result-note'; p.textContent = text; return p;
}
