import { t } from '../core/i18n.js';
import { el, $, createDropzone, createProgress, button, input, select, showMessage, setBusy, resultPanel } from '../core/ui.js';
import {
  loadPdf, savePdf, bytesBlob, openPdfJs, renderPageCanvas, embedImageData,
} from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  host.innerHTML = '';
  let file = null, bytes = null, pj = null, total = 0, curPage = 1, busy = false;
  let pageSize = { w: 595, h: 842 };
  let sig = null; // {canvas, blob, url, aspect, bytes, mime}
  let placement = { x: 0.62, y: 0.76, w: 0.28 };
  let allPages = false;
  const progress = createProgress();

  const dropHost = el('<div class="drop-host"></div>');
  const editor = el('<div class="preview-tool" hidden></div>');
  host.append(dropHost, editor);

  const dz = createDropzone({
    accept: '.pdf,application/pdf', multiple: false,
    onFiles: async ([f]) => {
      file = f; sig = null; curPage = 1; allPages = false; placement = { x: 0.62, y: 0.76, w: 0.28 };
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

  let stage, canvasWrap, layer, sigHost, msgHost, resultHost, pageLabel, saveBtn, tabs, drawCanvas, drawCtx, drawing = false, sigColor = '#111827', sigMode = 'draw', typedText = '';

  function renderEditor() {
    editor.innerHTML = '';
    const head = el(`<div class="preview-head"><strong>${en ? 'Sign PDF' : 'PDF에 서명하기'}</strong>
      <div class="page-nav"><button type="button" class="btn btn-sm pn-prev">‹</button><span class="pn-label">1 / ${total}</span><button type="button" class="btn btn-sm pn-next">›</button></div></div>`);
    editor.appendChild(head);
    pageLabel = $('.pn-label', head);
    $('.pn-prev', head).addEventListener('click', () => showPage(Math.max(1, curPage - 1)));
    $('.pn-next', head).addEventListener('click', () => showPage(Math.min(total, curPage + 1)));

    // Signature creation block
    const creator = el(`<div class="sig-creator">
      <div class="sig-tabs">
        <button type="button" class="sig-tab active" data-mode="draw">${en ? 'Draw' : '그리기'}</button>
        <button type="button" class="sig-tab" data-mode="type">${en ? 'Type' : '글자 입력'}</button>
        <button type="button" class="sig-tab" data-mode="upload">${en ? 'Upload image' : '이미지 업로드'}</button>
      </div>
      <div class="sig-panel sig-panel-draw">
        <canvas class="sig-pad" width="460" height="150"></canvas>
        <div class="sig-row">
          <select class="input sig-color"><option value="#111827">${en ? 'Black' : '검정'}</option><option value="#1d4ed8">${en ? 'Blue' : '파랑'}</option></select>
          <button type="button" class="btn btn-sm sig-clear">${en ? 'Clear' : '지우기'}</button>
          <button type="button" class="btn btn-sm btn-primary sig-use">${en ? 'Use this signature' : '이 서명 사용'}</button>
        </div>
      </div>
      <div class="sig-panel sig-panel-type" hidden>
        <div class="sig-row">
          <input class="input sig-text" type="text" placeholder="${en ? 'Type your name' : '이름을 입력하세요'}" value="">
          <button type="button" class="btn btn-sm btn-primary sig-use-type">${en ? 'Use this signature' : '이 서명 사용'}</button>
        </div>
      </div>
      <div class="sig-panel sig-panel-upload" hidden>
        <div class="sig-row">
          <input class="input sig-file" type="file" accept="image/png,image/jpeg,image/webp">
        </div>
        <p class="field-hint">${en ? 'A transparent PNG gives the cleanest result.' : '투명 배경 PNG가 가장 깔끔합니다.'}</p>
      </div>
      <div class="sig-preview" hidden><span class="sig-preview-label">${en ? 'Current signature' : '현재 서명'}</span><img alt="signature"></div>
    </div>`);
    editor.appendChild(creator);
    sigHost = creator;
    tabs = creator.querySelectorAll('.sig-tab');
    tabs.forEach((tab) => tab.addEventListener('click', () => {
      sigMode = tab.dataset.mode;
      tabs.forEach((x) => x.classList.toggle('active', x === tab));
      creator.querySelector('.sig-panel-draw').hidden = sigMode !== 'draw';
      creator.querySelector('.sig-panel-type').hidden = sigMode !== 'type';
      creator.querySelector('.sig-panel-upload').hidden = sigMode !== 'upload';
    }));

    drawCanvas = creator.querySelector('.sig-pad');
    drawCtx = drawCanvas.getContext('2d');
    drawCtx.lineWidth = 3.2; drawCtx.lineCap = 'round'; drawCtx.lineJoin = 'round';
    let lastPt = null;
    const getPt = (e) => {
      const r = drawCanvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * drawCanvas.width, y: ((e.clientY - r.top) / r.height) * drawCanvas.height };
    };
    drawCanvas.addEventListener('pointerdown', (e) => { drawing = true; lastPt = getPt(e); drawCanvas.setPointerCapture(e.pointerId); e.preventDefault(); });
    drawCanvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const pt = getPt(e);
      drawCtx.strokeStyle = sigColor;
      drawCtx.beginPath(); drawCtx.moveTo(lastPt.x, lastPt.y); drawCtx.lineTo(pt.x, pt.y); drawCtx.stroke();
      lastPt = pt;
    });
    drawCanvas.addEventListener('pointerup', () => { drawing = false; });
    drawCanvas.addEventListener('pointerleave', () => { drawing = false; });
    creator.querySelector('.sig-color').addEventListener('change', (e) => { sigColor = e.target.value; });
    creator.querySelector('.sig-clear').addEventListener('click', () => { drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height); });
    creator.querySelector('.sig-use').addEventListener('click', async () => {
      if (!hasInk(drawCtx, drawCanvas)) { showMessage(msgHost, en ? 'Draw your signature first.' : '먼저 서명을 그려 주세요.'); return; }
      const blob = await new Promise((res) => drawCanvas.toBlob(res, 'image/png'));
      await setSignature({ blob, mime: 'image/png', aspect: 460 / 150 });
    });
    creator.querySelector('.sig-use-type').addEventListener('click', async () => {
      const text = creator.querySelector('.sig-text').value.trim();
      if (!text) { showMessage(msgHost, en ? 'Type your name first.' : '이름을 입력하세요.'); return; }
      const c = document.createElement('canvas'); c.width = 520; c.height = 160;
      const x = c.getContext('2d');
      x.font = `italic 64px "Noto Sans KR", "Malgun Gothic", serif`; x.fillStyle = sigColor; x.textBaseline = 'middle';
      x.fillText(text, 16, c.height / 2, 488);
      const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
      await setSignature({ blob, mime: 'image/png', aspect: c.width / c.height });
    });
    creator.querySelector('.sig-file').addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      const url = URL.createObjectURL(f);
      const im = new Image(); im.src = url; await im.decode().catch(() => {});
      await setSignature({ blob: f, mime: f.type || 'image/png', aspect: (im.naturalWidth || 4) / (im.naturalHeight || 1.5) });
    });

    editor.appendChild(el(`<p class="tt-hint">${en ? 'Drag the signature on the page to move it, and set its width below.' : '페이지에서 서명을 끌어 위치를 옮기고, 아래에서 너비를 조절하세요.'}</p>`));
    stage = el('<div class="crop-stage edit-stage"><div class="crop-canvas"></div><div class="edit-layer"></div></div>');
    editor.appendChild(stage);
    canvasWrap = $('.crop-canvas', stage);
    layer = $('.edit-layer', stage);
    editor.appendChild(el('<div class="props-host sign-props"></div>'));

    const actions = el(`<div class="action-row"><button type="button" class="btn btn-primary run-btn">${en ? 'Sign and save' : '서명 넣고 저장'}</button></div>`);
    editor.appendChild(actions);
    saveBtn = $('.run-btn', actions);
    msgHost = el('<div class="msg-host"></div>');
    resultHost = el('<div class="result-host" hidden></div>');
    editor.append(msgHost, resultHost);
    saveBtn.addEventListener('click', runSign);
    renderSignProps();
  }

  function hasInk(ctx2d, canvas) {
    const d = ctx2d.getImageData(0, 0, canvas.width, canvas.height).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 10) return true;
    return false;
  }

  async function setSignature({ blob, mime, aspect }) {
    const buf = new Uint8Array(await blob.arrayBuffer());
    sig = { blob, mime, aspect, bytes: buf, url: URL.createObjectURL(blob) };
    const prev = sigHost.querySelector('.sig-preview');
    prev.hidden = false;
    prev.querySelector('img').src = sig.url;
    showMessage(msgHost, '');
    drawSigBox(); renderSignProps();
  }

  function renderSignProps() {
    const hostP = editor.querySelector('.sign-props');
    if (!hostP) return;
    hostP.innerHTML = '';
    if (!sig) return;
    const box = el('<div class="props-box"></div>');
    const wRange = input({ type: 'range', min: '5', max: '100', value: String(Math.round(placement.w * 100)) });
    wRange.addEventListener('input', () => { placement.w = parseInt(wRange.value, 10) / 100; drawSigBox(); });
    const f1 = el(`<label class="field field-inline"><span class="field-label">${en ? 'Width (%)' : '너비 (%)'}</span></label>`);
    f1.appendChild(wRange);
    box.appendChild(f1);
    const chk = el(`<label class="check"><input type="checkbox" ${allPages ? 'checked' : ''}><span>${en ? 'Apply to all pages' : '모든 페이지에 넣기'}</span></label>`);
    chk.querySelector('input').addEventListener('change', (e) => { allPages = e.target.checked; drawSigBox(); });
    box.appendChild(chk);
    hostP.appendChild(box);
  }

  async function showPage(n) {
    curPage = n;
    pageLabel.textContent = `${n} / ${total}`;
    const { canvas, page } = await renderPageCanvas(pj, n, { maxWidth: 620 });
    const vp = page.getViewport({ scale: 1 });
    pageSize = { w: vp.width, h: vp.height };
    canvas.className = 'preview-canvas';
    canvasWrap.innerHTML = '';
    canvasWrap.appendChild(canvas);
    drawSigBox();
  }

  function drawSigBox() {
    if (!layer) return;
    layer.innerHTML = '';
    if (!sig) return;
    const h = (placement.w * pageSize.w / sig.aspect) / pageSize.h;
    const box = el('<div class="edit-item edit-image sig-box selected"><img alt="signature"></div>');
    box.style.left = placement.x * 100 + '%';
    box.style.top = placement.y * 100 + '%';
    box.style.width = placement.w * 100 + '%';
    box.style.height = h * 100 + '%';
    box.querySelector('img').src = sig.url;
    box.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const r = stage.getBoundingClientRect();
      const sx = e.clientX, sy = e.clientY, ox = placement.x, oy = placement.y;
      const move = (ev) => {
        placement.x = Math.max(-0.2, Math.min(1, ox + (ev.clientX - sx) / r.width));
        placement.y = Math.max(-0.2, Math.min(1, oy + (ev.clientY - sy) / r.height));
        box.style.left = placement.x * 100 + '%';
        box.style.top = placement.y * 100 + '%';
      };
      const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      e.preventDefault();
    });
    layer.appendChild(box);
  }

  async function runSign() {
    if (busy) return;
    if (!sig) { showMessage(msgHost, en ? 'Create a signature first.' : '먼저 서명을 만들어 주세요.'); return; }
    busy = true; setBusy(saveBtn, true); showMessage(msgHost, ''); resultHost.hidden = true; resultHost.innerHTML = '';
    progress.set(0.3, en ? 'Placing signature…' : '서명 넣는 중…');
    try {
      const doc = await loadPdf(bytes);
      const img = await embedImageData(doc, { bytes: sig.bytes, mime: sig.mime });
      const pages = doc.getPages();
      const targets = allPages ? pages.map((_, i) => i) : [curPage - 1];
      for (const pi of targets) {
        const page = pages[pi];
        const { width, height } = page.getSize();
        const w = placement.w * width;
        const h = w / sig.aspect;
        const x = placement.x * width;
        const yBottom = height - (placement.y * height) - h;
        page.drawImage(img, { x, y: yBottom, width: w, height: h });
      }
      doc.setProducer('ZeroPDF');
      progress.set(0.9, t('done'));
      const out = await savePdf(doc);
      progress.hide();
      resultHost.hidden = false;
      resultHost.appendChild(resultPanel({
        items: [{ name: `${file.name.replace(/\.pdf$/i, '')}_signed.pdf`, blob: bytesBlob(out) }],
        extra: el(`<p class="result-note">${en ? `Signature placed on ${targets.length} page(s).` : `${targets.length}페이지에 서명을 넣었습니다.`}</p>`),
      }));
    } catch (e) {
      console.error(e); progress.hide(); showMessage(msgHost, `${t('error')}: ${e.message || e}`);
    } finally { busy = false; setBusy(saveBtn, false); }
  }
}
