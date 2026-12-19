import { t } from '../core/i18n.js';
import { el, $, createDropzone, createProgress, button, showMessage, setBusy, resultPanel } from '../core/ui.js';
import {
  PDFDocument, loadPdf, savePdf, bytesBlob, openPdfJs, renderPageCanvas, canvasToBytes,
} from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  host.innerHTML = '';
  let file = null, bytes = null, pj = null, total = 0, curPage = 1, busy = false;
  const boxes = new Map(); // page -> [{x,y,w,h}] (percent 0-1)
  let boxSeq = 1;

  const dropHost = el('<div class="drop-host"></div>');
  const editor = el('<div class="preview-tool" hidden></div>');
  host.append(dropHost, editor);
  const progress = createProgress();

  const dz = createDropzone({
    accept: '.pdf,application/pdf', multiple: false,
    onFiles: async ([f]) => {
      file = f; boxes.clear(); curPage = 1;
      dz.el.closest('.drop-host').hidden = true;
      editor.hidden = false; editor.innerHTML = '';
      editor.append(progress.el);
      progress.set(0, en ? 'Opening PDF…' : 'PDF 여는 중…');
      try {
        bytes = new Uint8Array(await f.arrayBuffer());
        pj = await openPdfJs(bytes);
        total = pj.numPages;
        progress.hide();
        renderEditor();
        await showPage(1);
      } catch (e) {
        console.error(e); progress.hide();
        showMessage(editor, en ? 'Could not open this PDF.' : 'PDF를 열 수 없습니다.');
      }
    },
  });
  dropHost.appendChild(dz.el);

  let stage, canvasWrap, overlay, msgHost, resultHost, pageLabel, redactBtn, countLabel;
  let start = null, previewBox = null;

  function renderEditor() {
    editor.innerHTML = '';
    const head = el(`<div class="preview-head"><strong>${en ? 'Redact PDF' : 'PDF 검열'}</strong>
      <div class="page-nav"><button type="button" class="btn btn-sm pn-prev">‹</button><span class="pn-label">1 / ${total}</span><button type="button" class="btn btn-sm pn-next">›</button></div></div>`);
    editor.appendChild(head);
    pageLabel = $('.pn-label', head);
    $('.pn-prev', head).addEventListener('click', () => showPage(Math.max(1, curPage - 1)));
    $('.pn-next', head).addEventListener('click', () => showPage(Math.min(total, curPage + 1)));
    editor.appendChild(el(`<p class="tt-hint">${en ? 'Drag over any area to hide. Redacted pages are re-rendered as images so the hidden text is permanently removed.' : '가릴 부분 위를 드래그하세요. 검열한 페이지는 이미지로 다시 그려 숨긴 글자까지 완전히 지웁니다.'}</p>`));
    stage = el('<div class="crop-stage redact-stage"><div class="crop-canvas"></div><div class="crop-overlay redact-overlay"></div></div>');
    editor.appendChild(stage);
    canvasWrap = $('.crop-canvas', stage);
    overlay = $('.crop-overlay', stage);
    overlay.style.cssText = 'left:0;top:0;width:100%;height:100%;border:0;background:transparent;pointer-events:none;';
    countLabel = el(`<p class="result-note"></p>`);
    editor.appendChild(countLabel);
    const actions = el(`<div class="action-row"><button type="button" class="btn btn-primary run-btn">${en ? 'Redact and save' : '검열하고 저장'}</button></div>`);
    editor.appendChild(actions);
    redactBtn = $('.run-btn', actions);
    msgHost = el('<div class="msg-host"></div>');
    resultHost = el('<div class="result-host" hidden></div>');
    editor.append(msgHost, resultHost);

    redactBtn.addEventListener('click', runRedact);

    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.redact-box')) return;
      const r = stage.getBoundingClientRect();
      start = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, r };
      previewBox = document.createElement('div');
      previewBox.className = 'redact-box redact-drawing';
      overlay.appendChild(previewBox);
      stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    stage.addEventListener('pointermove', (e) => {
      if (!start || !previewBox) return;
      const r = start.r;
      const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      setBoxStyle(previewBox, { x: Math.min(start.x, x), y: Math.min(start.y, y), w: Math.abs(x - start.x), h: Math.abs(y - start.y) });
    });
    stage.addEventListener('pointerup', (e) => {
      if (!start || !previewBox) return;
      const r = start.r;
      const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      const box = { x: Math.min(start.x, x), y: Math.min(start.y, y), w: Math.abs(x - start.x), h: Math.abs(y - start.y) };
      previewBox.remove(); previewBox = null; start = null;
      if (box.w < 0.005 || box.h < 0.005) return;
      if (!boxes.has(curPage)) boxes.set(curPage, []);
      boxes.get(curPage).push(box);
      drawBoxes();
    });
  }

  function setBoxStyle(elx, b) {
    elx.style.left = b.x * 100 + '%'; elx.style.top = b.y * 100 + '%';
    elx.style.width = b.w * 100 + '%'; elx.style.height = b.h * 100 + '%';
  }

  function drawBoxes() {
    overlay.innerHTML = '';
    const list = boxes.get(curPage) || [];
    list.forEach((b, idx) => {
      const d = el('<div class="redact-box" title="remove"></div>');
      setBoxStyle(d, b);
      d.addEventListener('click', (e) => { e.stopPropagation(); list.splice(idx, 1); if (!list.length) boxes.delete(curPage); drawBoxes(); });
      d.appendChild(el('<span class="redact-x">×</span>'));
      overlay.appendChild(d);
    });
    const totalBoxes = [...boxes.values()].reduce((a, l) => a + l.length, 0);
    const pagesMarked = boxes.size;
    countLabel.textContent = totalBoxes ? (en ? `${totalBoxes} area(s) on ${pagesMarked} page(s)` : `${pagesMarked}페이지에 ${totalBoxes}개 영역 지정됨`) : (en ? 'No areas marked yet.' : '아직 가릴 영역이 없습니다.');
    redactBtn.disabled = totalBoxes === 0 || busy;
  }

  async function showPage(n) {
    curPage = n;
    pageLabel.textContent = `${n} / ${total}`;
    const { canvas } = await renderPageCanvas(pj, n, { maxWidth: 620 });
    canvas.className = 'preview-canvas';
    canvasWrap.innerHTML = '';
    canvasWrap.appendChild(canvas);
    drawBoxes();
  }

  async function runRedact() {
    if (busy) return;
    busy = true; setBusy(redactBtn, true); showMessage(msgHost, ''); resultHost.hidden = true; resultHost.innerHTML = '';
    try {
      const srcDoc = await loadPdf(bytes);
      const out = await PDFDocument.create();
      const base = file.name.replace(/\.pdf$/i, '');
      let marked = 0;
      for (let i = 1; i <= total; i++) {
        progress.set((i - 1) / total, `${en ? 'Page' : '페이지'} ${i}/${total}`);
        const list = boxes.get(i);
        if (!list || !list.length) {
          const [copied] = await out.copyPages(srcDoc, [i - 1]);
          out.addPage(copied);
          continue;
        }
        marked++;
        const vp = (await pj.getPage(i)).getViewport({ scale: 1 });
        const { canvas } = await renderPageCanvas(pj, i, { dpi: 150 });
        const ctx2d = canvas.getContext('2d');
        ctx2d.fillStyle = '#000000';
        for (const b of list) ctx2d.fillRect(b.x * canvas.width, b.y * canvas.height, b.w * canvas.width, b.h * canvas.height);
        const jpg = await canvasToBytes(canvas, 'image/jpeg', 0.88);
        const img = await out.embedJpg(jpg);
        const page = out.addPage([vp.width, vp.height]);
        page.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
      }
      out.setProducer('ZeroPDF');
      progress.set(1, t('done'));
      const outBytes = await savePdf(out);
      resultHost.hidden = false;
      resultHost.appendChild(resultPanel({
        items: [{ name: `${base}_redacted.pdf`, blob: bytesBlob(outBytes) }],
        extra: el(`<p class="result-note">${en ? `${marked} page(s) permanently redacted; other pages kept as text.` : `${marked}페이지를 영구 검열했습니다. 나머지 페이지는 원본 글자 그대로 유지됩니다.`}</p>`),
      }));
      progress.hide();
    } catch (e) {
      console.error(e); progress.hide(); showMessage(msgHost, `${t('error')}: ${e.message || e}`);
    } finally { busy = false; setBusy(redactBtn, false); drawBoxes(); }
  }
}
