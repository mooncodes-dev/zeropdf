import { t } from '../core/i18n.js';
import { el, $, createDropzone, createProgress, button, select, input, showMessage, setBusy, resultPanel, fmtBytes, toast } from '../core/ui.js';
import { PDFDocument, savePdf, bytesBlob, fileToCanvas, canvasToBytes, A4, A4_LANDSCAPE, rgb } from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  host.innerHTML = '';
  let photos = []; // {id, name, blob, url}
  let seq = 1, busy = false;
  const progress = createProgress();

  const top = el(`<div class="scan-top">
    <button type="button" class="btn cam-btn">📷 ${en ? 'Take a photo' : '카메라로 촬영'}</button>
  </div>`);
  const dropHost = el('<div class="drop-host"></div>');
  const optHost = el('<div class="options-host" hidden></div>');
  const listHost = el('<div class="files-host" hidden></div>');
  const actionRow = el(`<div class="action-row" hidden><button type="button" class="btn btn-primary run-btn">${en ? 'Save as PDF' : 'PDF로 저장'}</button></div>`);
  const msgHost = el('<div class="msg-host"></div>');
  const resultHost = el('<div class="result-host" hidden></div>');
  host.append(top, dropHost, optHost, listHost, actionRow, progress.el, msgHost, resultHost);

  const dz = createDropzone({
    accept: 'image/*', multiple: true, capture: false,
    label: en ? 'Drop photos here or click to choose' : '사진을 끌어다 놓거나 클릭해서 선택하세요',
    onFiles: (files) => addPhotos(files),
  });
  dropHost.appendChild(dz.el);
  top.querySelector('.cam-btn').addEventListener('click', openCamera);

  let filterSel, bookSel, rotateSel, sizeSel;
  {
    filterSel = select('filter', [
      { value: 'auto', label: en ? 'Auto enhance (document)' : '자동 보정 (문서)' },
      { value: 'gray', label: en ? 'Grayscale' : '회색' },
      { value: 'bw', label: en ? 'Black & white' : '흑백' },
      { value: 'original', label: en ? 'Original' : '원본 그대로' },
    ], 'auto');
    bookSel = select('book', [
      { value: 'none', label: en ? 'No split' : '분할 안 함' },
      { value: 'center', label: en ? 'Split book spread at center' : '펼친 책 가운데 분할' },
      { value: 'auto', label: en ? 'Split book spread (auto gutter)' : '펼친 책 자동 감지 분할' },
    ], 'none');
    rotateSel = select('rotate', [
      { value: '0', label: '0°' }, { value: '90', label: '90°' }, { value: '180', label: '180°' }, { value: '270', label: '270°' },
    ], '0');
    sizeSel = select('size', [
      { value: 'a4', label: 'A4' }, { value: 'fit', label: en ? 'Fit to image size' : '이미지 크기에 맞춤' },
    ], 'a4');
    optHost.append(el(`<div class="options-grid">
      <label class="field"><span class="field-label">${en ? 'Enhance' : '보정'}</span></label>
      <label class="field"><span class="field-label">${en ? 'Book mode' : '책 모드'}</span></label>
      <label class="field"><span class="field-label">${en ? 'Rotate' : '회전'}</span></label>
      <label class="field"><span class="field-label">${en ? 'Page size' : '용지 크기'}</span></label>
    </div>`));
    const grid = optHost.querySelector('.options-grid');
    grid.children[0].appendChild(filterSel);
    grid.children[1].appendChild(bookSel);
    grid.children[2].appendChild(rotateSel);
    grid.children[3].appendChild(sizeSel);
  }

  function addPhotos(files) {
    for (const f of files) {
      if (!f.type.startsWith('image/')) continue;
      photos.push({ id: seq++, name: f.name || `photo_${seq}.jpg`, blob: f, url: URL.createObjectURL(f) });
    }
    showMessage(msgHost, ''); resultHost.hidden = true;
    renderList();
  }

  function renderList() {
    const n = photos.length;
    listHost.hidden = optHost.hidden = actionRow.hidden = n === 0;
    dropHost.hidden = n > 0;
    listHost.innerHTML = '';
    if (!n) return;
    const head = el(`<div class="files-head"><span>${en ? `${n} photo(s)` : `사진 ${n}장`}</span></div>`);
    const clear = button(t('clear'), { small: true });
    clear.addEventListener('click', () => { photos.forEach((p) => URL.revokeObjectURL(p.url)); photos = []; renderList(); });
    head.appendChild(clear);
    listHost.appendChild(head);
    const grid = el('<div class="scan-grid"></div>');
    photos.forEach((p, idx) => {
      const card = el(`<div class="scan-card"><div class="scan-img"><img src="${p.url}" alt=""></div><div class="scan-foot"><span>${idx + 1}</span><span class="scan-btns"></span></div></div>`);
      const btns = card.querySelector('.scan-btns');
      const mk = (label, fn, dis) => { const b = button(label, { small: true }); b.disabled = dis; b.addEventListener('click', fn); btns.appendChild(b); };
      mk('↑', () => { if (idx > 0) { [photos[idx - 1], photos[idx]] = [photos[idx], photos[idx - 1]]; renderList(); } }, idx === 0);
      mk('↓', () => { if (idx < n - 1) { [photos[idx + 1], photos[idx]] = [photos[idx], photos[idx + 1]]; renderList(); } }, idx === n - 1);
      mk('✕', () => { URL.revokeObjectURL(p.url); photos.splice(idx, 1); renderList(); }, false);
      grid.appendChild(card);
    });
    listHost.appendChild(grid);
  }

  // ───────── Camera modal ─────────
  async function openCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showMessage(msgHost, en ? 'Camera is not available in this browser. Use “Choose photos” instead.' : '이 브라우저에서는 카메라를 쓸 수 없습니다. “사진 선택”을 이용해 주세요.');
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 2600 }, height: { ideal: 2000 } }, audio: false });
    } catch (e) {
      showMessage(msgHost, en ? 'Camera permission was denied or no camera is available. Use “Choose photos” instead.' : '카메라 권한이 거부되었거나 카메라가 없습니다. “사진 선택”을 이용해 주세요.');
      return;
    }
    const modal = el(`<div class="cam-modal" role="dialog" aria-modal="true">
      <div class="cam-box">
        <video autoplay playsinline muted></video>
        <div class="cam-controls">
          <button type="button" class="btn cam-shoot">● ${en ? 'Capture' : '촬영'}</button>
          <span class="cam-count">0</span>
          <button type="button" class="btn cam-close">${en ? 'Done' : '완료'}</button>
        </div>
      </div>
    </div>`);
    document.body.appendChild(modal);
    const video = $('video', modal);
    video.srcObject = stream;
    let shots = 0;
    const close = () => {
      try { stream.getTracks().forEach((tr) => tr.stop()); } catch { /* ignore */ }
      modal.remove();
    };
    $('.cam-close', modal).addEventListener('click', close);
    $('.cam-shoot', modal).addEventListener('click', async () => {
      if (!video.videoWidth) return;
      const c = document.createElement('canvas');
      c.width = video.videoWidth; c.height = video.videoHeight;
      c.getContext('2d').drawImage(video, 0, 0);
      const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.92));
      addPhotos([new File([blob], `scan_${Date.now()}.jpg`, { type: 'image/jpeg' })]);
      shots++;
      $('.cam-count', modal).textContent = shots;
    });
  }

  // ───────── Processing ─────────
  function rotateCanvas(src, deg) {
    if (!deg) return src;
    const c = document.createElement('canvas');
    const swap = deg % 180 !== 0;
    c.width = swap ? src.height : src.width;
    c.height = swap ? src.width : src.height;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.translate(c.width / 2, c.height / 2);
    x.rotate((deg * Math.PI) / 180);
    x.drawImage(src, -src.width / 2, -src.height / 2);
    return c;
  }

  function enhance(canvas, mode) {
    if (mode === 'original') return canvas;
    const ctx2d = canvas.getContext('2d', { willReadFrequently: true });
    const img = ctx2d.getImageData(0, 0, canvas.width, canvas.height);
    const d = img.data;
    const hist = new Uint32Array(256);
    for (let i = 0; i < d.length; i += 4) {
      const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0;
      hist[lum]++;
    }
    const total = d.length / 4;
    let lo = 0, hi = 255, acc = 0;
    const cutLo = total * 0.02, cutHi = total * 0.98;
    for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= cutLo) { lo = i; break; } }
    acc = 0;
    for (let i = 255; i >= 0; i--) { acc += hist[i]; if (acc >= total - cutHi) { hi = i; break; } }
    if (hi - lo < 30) { lo = 0; hi = 255; }
    const range = hi - lo;
    if (mode === 'auto') {
      for (let i = 0; i < d.length; i += 4) {
        const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
        const f = Math.max(0, Math.min(1.25, (lum - lo) / range)) * (255 / Math.max(1, lum));
        d[i] = Math.min(255, d[i] * f);
        d[i + 1] = Math.min(255, d[i + 1] * f);
        d[i + 2] = Math.min(255, d[i + 2] * f);
      }
    } else if (mode === 'gray') {
      for (let i = 0; i < d.length; i += 4) {
        const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
        const g = Math.max(0, Math.min(255, ((lum - lo) / range) * 255));
        d[i] = d[i + 1] = d[i + 2] = g;
      }
    } else if (mode === 'bw') {
      const thr = 150;
      for (let i = 0; i < d.length; i += 4) {
        const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
        const g = ((lum - lo) / range) * 255 > thr ? 255 : 0;
        d[i] = d[i + 1] = d[i + 2] = g;
      }
    }
    ctx2d.putImageData(img, 0, 0);
    return canvas;
  }

  function detectGutter(canvas) {
    // Find the darkest column in the middle 30%–70% of the spread.
    const W = 80, H = 60;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.drawImage(canvas, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data;
    const col = new Array(W).fill(0);
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      const i = (y * W + xx) * 4;
      col[xx] += d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    }
    let best = Math.round(W * 0.5), min = Infinity;
    const from = Math.floor(W * 0.3), to = Math.ceil(W * 0.7);
    for (let xx = from; xx <= to; xx++) { if (col[xx] < min) { min = col[xx]; best = xx; } }
    const avg = col.reduce((a, b) => a + b, 0) / W;
    if (min > avg * 0.9) return 0.5; // no clear gutter — center
    return best / W;
  }

  function splitSpread(canvas, mode) {
    const gx = mode === 'auto' ? detectGutter(canvas) : 0.5;
    const cut = Math.round(canvas.width * gx);
    const margin = Math.round(canvas.width * 0.004);
    const halves = [
      { x: 0, w: Math.max(1, cut - margin) },
      { x: Math.min(canvas.width - 1, cut + margin), w: Math.max(1, canvas.width - cut - margin) },
    ];
    return halves.map((h) => {
      const out = document.createElement('canvas');
      out.width = h.w; out.height = canvas.height;
      const x = out.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, out.width, out.height);
      x.drawImage(canvas, h.x, 0, h.w, canvas.height, 0, 0, h.w, canvas.height);
      return out;
    });
  }

  const runBtn = $('.run-btn', actionRow);
  runBtn.addEventListener('click', async () => {
    if (busy || !photos.length) return;
    busy = true; setBusy(runBtn, true); showMessage(msgHost, ''); resultHost.hidden = true; resultHost.innerHTML = '';
    progress.set(0, t('processing'));
    try {
      const mode = filterSel.value, book = bookSel.value, rot = parseInt(rotateSel.value, 10), size = sizeSel.value;
      const doc = await PDFDocument.create();
      const mm = 72 / 25.4;
      let pages = 0;
      for (let i = 0; i < photos.length; i++) {
        progress.set(i / photos.length, `${en ? 'Photo' : '사진'} ${i + 1}/${photos.length}`);
        let c = await fileToCanvas(photos[i].blob, 3600);
        c = rotateCanvas(c, rot);
        c = enhance(c, mode);
        const pagesCanvases = book === 'none' ? [c] : splitSpread(c, book);
        for (const pc of pagesCanvases) {
          const jpg = await canvasToBytes(pc, 'image/jpeg', 0.86);
          const img = await doc.embedJpg(jpg);
          if (size === 'fit') {
            const w = pc.width * 0.75, h = pc.height * 0.75;
            const page = doc.addPage([w, h]);
            page.drawImage(img, { x: 0, y: 0, width: w, height: h });
          } else {
            let [pw, ph] = pc.width > pc.height ? A4_LANDSCAPE : A4;
            const page = doc.addPage([pw, ph]);
            const m = 8 * mm;
            const scale = Math.min((pw - 2 * m) / pc.width, (ph - 2 * m) / pc.height);
            const w = pc.width * scale, h = pc.height * scale;
            page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
          }
          pages++;
        }
      }
      doc.setTitle('Scanned with ZeroPDF');
      doc.setProducer('ZeroPDF');
      const out = await savePdf(doc);
      progress.set(1, t('done'));
      progress.hide();
      resultHost.hidden = false;
      resultHost.appendChild(resultPanel({
        items: [{ name: `scan_${new Date().toISOString().slice(0, 10)}.pdf`, blob: bytesBlob(out) }],
        extra: el(`<p class="result-note">${en ? `${photos.length} photo(s) → ${pages} page(s)` : `사진 ${photos.length}장 → ${pages}페이지`}</p>`),
      }));
    } catch (e) {
      console.error(e); progress.hide(); showMessage(msgHost, `${t('error')}: ${e.message || e}`);
    } finally { busy = false; setBusy(runBtn, false); }
  });
}
