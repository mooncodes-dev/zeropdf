import { t } from '../core/i18n.js';
import { el, $, createDropzone, createProgress, button, input, showMessage, setBusy, resultPanel } from '../core/ui.js';
import { loadPdf, savePdf, bytesBlob, openPdfJs, renderPageCanvas } from '../core/pdf.js';

const MM = 25.4 / 72;

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  host.innerHTML = '';
  let file = null, bytes = null, pj = null, total = 0, curPage = 1, busy = false;
  let crop = { l: 0, t: 0, r: 0, b: 0 }; // mm
  let pageDims = { wMm: 210, hMm: 297 };

  const dropHost = el('<div class="drop-host"></div>');
  const editor = el('<div class="preview-tool" hidden></div>');
  host.append(dropHost, editor);
  const progress = createProgress();

  const dz = createDropzone({
    accept: '.pdf,application/pdf', multiple: false,
    onFiles: async ([f]) => {
      file = f; crop = { l: 0, t: 0, r: 0, b: 0 }; curPage = 1;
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

  let canvasHost, overlay, nums, msgHost, resultHost, pageLabel, applyBtn;

  function renderEditor() {
    editor.innerHTML = '';
    const head = el(`<div class="preview-head"><strong>${en ? 'Crop PDF' : 'PDF 자르기'}</strong>
      <div class="page-nav"><button type="button" class="btn btn-sm pn-prev">‹</button><span class="pn-label">1 / ${total}</span><button type="button" class="btn btn-sm pn-next">›</button></div></div>`);
    editor.appendChild(head);
    pageLabel = $('.pn-label', head);
    $('.pn-prev', head).addEventListener('click', () => showPage(Math.max(1, curPage - 1)));
    $('.pn-next', head).addEventListener('click', () => showPage(Math.min(total, curPage + 1)));

    editor.appendChild(el(`<p class="tt-hint">${en ? 'Drag a rectangle on the page to choose the area to keep, or type margins in mm.' : '페이지에서 남길 영역을 드래그하거나, 아래 여백(mm)을 직접 입력하세요.'}</p>`));
    canvasHost = el('<div class="crop-stage"><div class="crop-canvas"></div><div class="crop-overlay"></div></div>');
    editor.appendChild(canvasHost);
    overlay = $('.crop-overlay', canvasHost);

    nums = el(`<div class="options-grid crop-nums">
      <label class="field"><span class="field-label">${en ? 'Left (mm)' : '왼쪽 (mm)'}</span><input class="input" type="number" data-k="l" min="0" step="1" value="0"></label>
      <label class="field"><span class="field-label">${en ? 'Top (mm)' : '위 (mm)'}</span><input class="input" type="number" data-k="t" min="0" step="1" value="0"></label>
      <label class="field"><span class="field-label">${en ? 'Right (mm)' : '오른쪽 (mm)'}</span><input class="input" type="number" data-k="r" min="0" step="1" value="0"></label>
      <label class="field"><span class="field-label">${en ? 'Bottom (mm)' : '아래 (mm)'}</span><input class="input" type="number" data-k="b" min="0" step="1" value="0"></label>
    </div>`);
    editor.appendChild(nums);
    nums.querySelectorAll('input').forEach((inp) => inp.addEventListener('input', () => {
      crop[inp.dataset.k] = Math.max(0, parseFloat(inp.value) || 0);
      if (crop.l + crop.r >= pageDims.wMm - 10) crop[inp.dataset.k] = 0;
      if (crop.t + crop.b >= pageDims.hMm - 10) crop[inp.dataset.k] = 0;
      drawOverlay();
    }));

    const actions = el(`<div class="action-row"><button type="button" class="btn btn-primary run-btn">${en ? 'Crop PDF' : 'PDF 자르기'}</button></div>`);
    editor.appendChild(actions);
    applyBtn = $('.run-btn', actions);
    msgHost = el('<div class="msg-host"></div>');
    resultHost = el('<div class="result-host" hidden></div>');
    editor.append(msgHost, resultHost);

    applyBtn.addEventListener('click', async () => {
      if (busy) return;
      busy = true; setBusy(applyBtn, true); showMessage(msgHost, ''); resultHost.hidden = true; resultHost.innerHTML = '';
      try {
        const doc = await loadPdf(bytes);
        const pages = doc.getPages();
        const l = crop.l / MM, r = crop.r / MM, tp = crop.t / MM, b = crop.b / MM;
        pages.forEach((p, i) => {
          const { width, height } = p.getSize();
          const w = width - l - r, h = height - tp - b;
          if (w > 20 && h > 20) p.setCropBox(Math.max(0, l), Math.max(0, b), w, h);
        });
        doc.setProducer('ZeroPDF');
        const out = await savePdf(doc);
        resultHost.hidden = false;
        resultHost.appendChild(resultPanel({
          items: [{ name: `${file.name.replace(/\.pdf$/i, '')}_cropped.pdf`, blob: bytesBlob(out) }],
          extra: el(`<p class="result-note">${en ? `Margins applied to ${pages.length} pages: L ${crop.l} · T ${crop.t} · R ${crop.r} · B ${crop.b} mm` : `전체 ${pages.length}페이지에 여백 적용: 좌 ${crop.l} · 상 ${crop.t} · 우 ${crop.r} · 하 ${crop.b} mm`}</p>`),
        }));
      } catch (e) {
        console.error(e); showMessage(msgHost, `${t('error')}: ${e.message || e}`);
      } finally { busy = false; setBusy(applyBtn, false); }
    });
  }

  let dragStart = null, dragging = false;

  async function showPage(n) {
    curPage = n;
    pageLabel.textContent = `${n} / ${total}`;
    const { canvas, page } = await renderPageCanvas(pj, n, { maxWidth: 620 });
    const vp = page.getViewport({ scale: 1 });
    pageDims = { wMm: vp.width * MM, hMm: vp.height * MM };
    const holder = $('.crop-canvas', canvasHost);
    holder.innerHTML = '';
    canvas.className = 'preview-canvas';
    holder.appendChild(canvas);
    drawOverlay();
  }

  function drawOverlay() {
    if (!overlay) return;
    const { wMm, hMm } = pageDims;
    const left = Math.min(95, (crop.l / wMm) * 100);
    const top = Math.min(95, (crop.t / hMm) * 100);
    const width = Math.max(2, 100 - left - (crop.r / wMm) * 100);
    const height = Math.max(2, 100 - top - (crop.b / hMm) * 100);
    overlay.style.left = left + '%';
    overlay.style.top = top + '%';
    overlay.style.width = width + '%';
    overlay.style.height = height + '%';
  }

  // Drag to draw a new keep-area
  if (true) {
    document.addEventListener('pointerdown', (e) => {
      if (!canvasHost || !canvasHost.contains(e.target) || e.target.closest('.crop-overlay')?.dataset.handle) return;
      const r = canvasHost.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      dragStart = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
      dragging = true;
      overlay.dataset.dragging = '1';
      e.preventDefault();
    });
    document.addEventListener('pointermove', (e) => {
      if (!dragging || !dragStart) return;
      const r = canvasHost.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      const x0 = Math.min(dragStart.x, x), x1 = Math.max(dragStart.x, x);
      const y0 = Math.min(dragStart.y, y), y1 = Math.max(dragStart.y, y);
      overlay.style.left = x0 * 100 + '%';
      overlay.style.top = y0 * 100 + '%';
      overlay.style.width = (x1 - x0) * 100 + '%';
      overlay.style.height = (y1 - y0) * 100 + '%';
    });
    document.addEventListener('pointerup', (e) => {
      if (!dragging || !dragStart) return;
      dragging = false;
      const r = canvasHost.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      if (Math.abs(x - dragStart.x) < 0.01 || Math.abs(y - dragStart.y) < 0.01) { drawOverlay(); dragStart = null; return; }
      const x0 = Math.min(dragStart.x, x), x1 = Math.max(dragStart.x, x);
      const y0 = Math.min(dragStart.y, y), y1 = Math.max(dragStart.y, y);
      crop = {
        l: Math.round(x0 * pageDims.wMm),
        r: Math.round((1 - x1) * pageDims.wMm),
        t: Math.round(y0 * pageDims.hMm),
        b: Math.round((1 - y1) * pageDims.hMm),
      };
      if (nums) nums.querySelectorAll('input').forEach((inp) => { inp.value = crop[inp.dataset.k]; });
      drawOverlay();
      dragStart = null;
    });
  }
}
