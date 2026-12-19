import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, input, el } from '../core/ui.js';
import { PDFDocument, savePdf, bytesBlob, openPdfJs, renderPageCanvas, canvasToBytes, loadPdf } from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let pwIn;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      pwIn = input({ type: 'password', placeholder: en ? 'Enter PDF password if you have one' : '암호가 있다면 입력하세요', autocomplete: 'off' });
      return { el: optionsGrid([field(en ? 'PDF password' : 'PDF 암호 (아는 경우)', pwIn)]), read: () => ({ pw: pwIn.value }), reset: () => { pwIn.value = ''; } };
    },
    async run(files, opts, api) {
      const f = files[0];
      const bytes = new Uint8Array(await f.arrayBuffer());
      const base = f.name.replace(/\.pdf$/i, '');
      api.progress(0.15, en ? 'Checking protection…' : '보호 상태 확인 중…');
      let encrypted = false;
      try {
        const probe = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
        encrypted = !!probe.isEncrypted;
        if (!encrypted) {
          probe.setProducer('ZeroPDF');
          const out = await savePdf(probe);
          return { items: [{ name: `${base}_unlocked.pdf`, blob: bytesBlob(out) }], extra: note(en ? 'This PDF has no password — saved a clean copy.' : '암호가 걸려 있지 않아 그대로 저장했습니다.') };
        }
      } catch { encrypted = true; }

      // Try real decryption with pdf-lib (keeps text).
      if (encrypted) {
        try {
          const doc = await PDFDocument.load(bytes, { password: opts.pw || '', updateMetadata: false });
          doc.setProducer('ZeroPDF');
          api.progress(0.6, en ? 'Removing protection…' : '잠금 푸는 중…');
          const out = await savePdf(doc);
          return { items: [{ name: `${base}_unlocked.pdf`, blob: bytesBlob(out) }], extra: note(en ? 'Protection removed — text remains selectable.' : '잠금을 해제했습니다 — 글자를 그대로 선택·검색할 수 있습니다.') };
        } catch { /* password required or unsupported — fall back to rasterizing with pdf.js */ }
      }

      api.progress(0.25, en ? 'Opening with password…' : '암호로 여는 중…');
      let src;
      try { src = await openPdfJs(bytes, opts.pw || ''); }
      catch (e) {
        const name = String(e && e.name);
        if (/Password/i.test(name)) throw new Error(en ? 'Wrong password or a password is required.' : '암호가 필요하거나 올바르지 않습니다.');
        throw new Error(en ? 'Could not open this PDF.' : 'PDF를 열 수 없습니다.');
      }
      const count = src.numPages;
      const outDoc = await PDFDocument.create();
      for (let i = 1; i <= count; i++) {
        api.progress(0.3 + ((i - 1) / count) * 0.65, `${en ? 'Page' : '페이지'} ${i}/${count}`);
        const page = await src.getPage(i);
        const vp = page.getViewport({ scale: 1 });
        const { canvas } = await renderPageCanvas(src, i, { dpi: 150 });
        const jpg = await canvasToBytes(canvas, 'image/jpeg', 0.86);
        const img = await outDoc.embedJpg(jpg);
        const p = outDoc.addPage([vp.width, vp.height]);
        p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
      }
      try { src.destroy(); } catch { /* ignore */ }
      outDoc.setProducer('ZeroPDF');
      const out = await savePdf(outDoc);
      return {
        items: [{ name: `${base}_unlocked.pdf`, blob: bytesBlob(out) }],
        extra: note(en ? 'Unlocked: pages were re-rendered as images, so text selection is not available in this file.' : '잠금을 해제했습니다. 페이지를 이미지로 다시 만들어 글자 선택·검색은 되지 않습니다.'),
      };
    },
  });
}

function note(text) {
  const p = document.createElement('p'); p.className = 'result-note'; p.textContent = text; return p;
}
