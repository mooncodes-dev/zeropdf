import { t } from '../core/i18n.js';
import { el, $, createDropzone, createProgress, button, input, textarea, showMessage, setBusy, resultPanel } from '../core/ui.js';
import {
  loadPdf, savePdf, bytesBlob, openPdfJs, renderPageCanvas,
  pickFont, hexColor, wrapText, embedImageData, rgb,
} from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  host.innerHTML = '';
  let file = null, bytes = null, pj = null, total = 0, curPage = 1, busy = false;
  let items = []; // {id, page, type, x,y,w,h, text, size, color, file, url, aspect}
  let selectedId = null, seq = 1;
  let pageSize = { w: 595, h: 842 };
  const progress = createProgress();

  const dropHost = el('<div class="drop-host"></div>');
  const editor = el('<div class="preview-tool" hidden></div>');
  host.append(dropHost, editor);

  const dz = createDropzone({
    accept: '.pdf,application/pdf', multiple: false,
    onFiles: async ([f]) => {
      file = f; items = []; curPage = 1; selectedId = null;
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

  let stage, canvasWrap, layer, propsHost, msgHost, resultHost, pageLabel, saveBtn;

  function renderEditor() {
    editor.innerHTML = '';
    const head = el(`<div class="preview-head"><strong>${en ? 'Edit PDF' : 'PDF 편집'}</strong>
      <div class="page-nav"><button type="button" class="btn btn-sm pn-prev">‹</button><span class="pn-label">1 / ${total}</span><button type="button" class="btn btn-sm pn-next">›</button></div></div>`);
    editor.appendChild(head);
    pageLabel = $('.pn-label', head);
    $('.pn-prev', head).addEventListener('click', () => showPage(Math.max(1, curPage - 1)));
    $('.pn-next', head).addEventListener('click', () => showPage(Math.min(total, curPage + 1)));

    const bar = el(`<div class="edit-bar">
      <button type="button" class="btn btn-sm add-text">＋ ${en ? 'Text' : '글자'}</button>
      <button type="button" class="btn btn-sm add-image">＋ ${en ? 'Image' : '이미지'}</button>
      <button type="button" class="btn btn-sm add-rect">＋ ${en ? 'Rectangle' : '사각형'}</button>
      <button type="button" class="btn btn-sm add-white">＋ ${en ? 'White box' : '흰 사각형'}</button>
    </div>`);
    editor.appendChild(bar);
    bar.querySelector('.add-text').addEventListener('click', () => addItem({ type: 'text', text: en ? 'New text' : '새 글자', size: 20, color: '#e11d48', x: 0.25, y: 0.25, w: 0.5, h: 0.06 }));
    bar.querySelector('.add-rect').addEventListener('click', () => addItem({ type: 'rect', color: '#111827', x: 0.3, y: 0.3, w: 0.25, h: 0.12 }));
    bar.querySelector('.add-white').addEventListener('click', () => addItem({ type: 'rect', color: '#ffffff', x: 0.3, y: 0.3, w: 0.25, h: 0.08 }));
    const imgInput = document.createElement('input');
    imgInput.type = 'file'; imgInput.accept = 'image/png,image/jpeg,image/webp'; imgInput.className = 'sr-only';
    editor.appendChild(imgInput);
    bar.querySelector('.add-image').addEventListener('click', () => imgInput.click());
    imgInput.addEventListener('change', async () => {
      const f = imgInput.files[0]; if (!f) return;
      imgInput.value = '';
      const url = URL.createObjectURL(f);
      const im = new Image(); im.src = url;
      await im.decode().catch(() => {});
      const aspect = (im.naturalWidth || 4) / (im.naturalHeight || 3);
      const w = 0.3;
      const h = (w * pageSize.w / aspect) / pageSize.h;
      addItem({ type: 'image', file: f, url, aspect, x: 0.35, y: 0.35, w, h });
    });

    editor.appendChild(el(`<p class="tt-hint">${en ? 'Add text, images or rectangles, then drag them on the page.' : '글자·이미지·사각형을 추가한 뒤 페이지에서 끌어서 위치를 맞추세요.'}</p>`));
    stage = el('<div class="crop-stage edit-stage"><div class="crop-canvas"></div><div class="edit-layer"></div></div>');
    editor.appendChild(stage);
    canvasWrap = $('.crop-canvas', stage);
    layer = $('.edit-layer', stage);
    propsHost = el('<div class="props-host"></div>');
    editor.appendChild(propsHost);
    const actions = el(`<div class="action-row"><button type="button" class="btn btn-primary run-btn">${en ? 'Save new PDF' : '새 PDF 저장'}</button></div>`);
    editor.appendChild(actions);
    saveBtn = $('.run-btn', actions);
    msgHost = el('<div class="msg-host"></div>');
    resultHost = el('<div class="result-host" hidden></div>');
    editor.append(msgHost, resultHost);
    saveBtn.addEventListener('click', runExport);

    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.edit-item')) return;
      selectedId = null; drawItems(); renderProps();
    });
  }

  function addItem(partial) {
    const it = { id: seq++, page: curPage, ...partial };
    items.push(it);
    selectedId = it.id;
    drawItems(); renderProps();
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
    selectedId = null;
    drawItems(); renderProps();
  }

  function drawItems() {
    layer.innerHTML = '';
    const stageW = stage.clientWidth || 620;
    const scalePxPerPt = stageW / pageSize.w;
    for (const it of items.filter((i) => i.page === curPage)) {
      const div = el(`<div class="edit-item edit-${it.type}${it.id === selectedId ? ' selected' : ''}" data-id="${it.id}"></div>`);
      div.style.left = it.x * 100 + '%';
      div.style.top = it.y * 100 + '%';
      div.style.width = it.w * 100 + '%';
      div.style.height = it.h * 100 + '%';
      if (it.type === 'text') {
        div.textContent = it.text;
        div.style.color = it.color;
        div.style.fontSize = Math.max(6, it.size * scalePxPerPt) + 'px';
        div.style.lineHeight = '1.25';
      } else if (it.type === 'rect') {
        div.style.background = it.color;
      } else if (it.type === 'image') {
        const im = document.createElement('img'); im.src = it.url; im.alt = '';
        im.style.width = '100%'; im.style.height = '100%'; im.style.objectFit = 'fill';
        div.appendChild(im);
      }
      div.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        selectedId = it.id; drawItems(); renderProps();
        const r = stage.getBoundingClientRect();
        const sx = e.clientX, sy = e.clientY, ox = it.x, oy = it.y;
        const move = (ev) => {
          const nx = ox + (ev.clientX - sx) / r.width;
          const ny = oy + (ev.clientY - sy) / r.height;
          it.x = Math.max(-0.1, Math.min(0.98, nx));
          it.y = Math.max(-0.1, Math.min(0.98, ny));
          const cur = layer.querySelector(`[data-id="${it.id}"]`);
          if (cur) { cur.style.left = it.x * 100 + '%'; cur.style.top = it.y * 100 + '%'; }
        };
        const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        e.preventDefault();
      });
      layer.appendChild(div);
    }
  }

  function renderProps() {
    propsHost.innerHTML = '';
    const it = items.find((i) => i.id === selectedId);
    if (!it) return;
    const box = el('<div class="props-box"></div>');
    box.appendChild(el(`<div class="props-title">${it.type === 'text' ? (en ? 'Text properties' : '글자 설정') : it.type === 'image' ? (en ? 'Image properties' : '이미지 설정') : (en ? 'Rectangle properties' : '사각형 설정')}</div>`));
    if (it.type === 'text') {
      const ta = textarea({ rows: '2', text: it.text });
      ta.addEventListener('input', () => { it.text = ta.value; drawItems(); });
      const sizeIn = input({ type: 'number', min: '6', max: '120', value: it.size });
      sizeIn.addEventListener('input', () => { it.size = Math.max(6, Math.min(120, parseFloat(sizeIn.value) || 12)); drawItems(); });
      const colIn = input({ type: 'color', value: it.color, class: 'input color-input' });
      colIn.addEventListener('input', () => { it.color = colIn.value; drawItems(); });
      box.append(ta, el('<div class="props-row"></div>'));
      box.querySelector('.props-row').append(fieldInline(en ? 'Font size' : '글자 크기', sizeIn), fieldInline(en ? 'Color' : '색', colIn));
    } else if (it.type === 'rect') {
      const colIn = input({ type: 'color', value: it.color, class: 'input color-input' });
      colIn.addEventListener('input', () => { it.color = colIn.value; drawItems(); });
      box.appendChild(fieldInline(en ? 'Color' : '색', colIn));
    } else if (it.type === 'image') {
      const wRange = input({ type: 'range', min: '5', max: '100', value: String(Math.round(it.w * 100)) });
      wRange.addEventListener('input', () => {
        const pct = parseInt(wRange.value, 10) / 100;
        it.w = pct;
        it.h = (it.w * pageSize.w / it.aspect) / pageSize.h;
        drawItems();
      });
      box.appendChild(fieldInline(en ? 'Width' : '너비 (%)', wRange));
    }
    const del = button(en ? 'Delete' : '삭제', { small: true, danger: true });
    del.addEventListener('click', () => { items = items.filter((i) => i.id !== it.id); selectedId = null; drawItems(); renderProps(); });
    box.appendChild(del);
    propsHost.appendChild(box);
  }

  function fieldInline(label, control) {
    const f = el(`<label class="field field-inline"><span class="field-label">${label}</span></label>`);
    f.appendChild(control);
    return f;
  }

  async function runExport() {
    if (busy) return;
    if (!items.length) { showMessage(msgHost, en ? 'Add at least one item before saving.' : '저장하기 전에 글자·이미지·사각형을 하나 이상 추가하세요.'); return; }
    busy = true; setBusy(saveBtn, true); showMessage(msgHost, ''); resultHost.hidden = true; resultHost.innerHTML = '';
    progress.set(0.3, en ? 'Applying edits…' : '편집 내용 적용 중…');
    try {
      const doc = await loadPdf(bytes);
      const pages = doc.getPages();
      for (let pi = 0; pi < pages.length; pi++) {
        const list = items.filter((i) => i.page === pi + 1);
        if (!list.length) continue;
        const page = pages[pi];
        const { width, height } = page.getSize();
        for (const it of list) {
          if (it.type === 'rect') {
            page.drawRectangle({ x: it.x * width, y: height - (it.y + it.h) * height, width: it.w * width, height: it.h * height, color: hexColor(it.color) });
          } else if (it.type === 'image' && it.file) {
            const ib = new Uint8Array(await it.file.arrayBuffer());
            const img = await embedImageData(doc, { bytes: ib, mime: it.file.type });
            page.drawImage(img, { x: it.x * width, y: height - (it.y + it.h) * height, width: it.w * width, height: it.h * height });
          } else if (it.type === 'text') {
            const font = await pickFont(doc, it.text);
            const size = it.size;
            const lines = wrapText(it.text, font, size, Math.max(20, it.w * width));
            lines.forEach((ln, idx) => {
              page.drawText(ln.text, { x: it.x * width, y: height - it.y * height - size * (idx + 1) * 1.05, size, font, color: hexColor(it.color) });
            });
          }
        }
      }
      doc.setProducer('ZeroPDF');
      progress.set(0.9, t('done'));
      const out = await savePdf(doc);
      progress.hide();
      resultHost.hidden = false;
      resultHost.appendChild(resultPanel({ items: [{ name: `${file.name.replace(/\.pdf$/i, '')}_edited.pdf`, blob: bytesBlob(out) }] }));
    } catch (e) {
      console.error(e); progress.hide(); showMessage(msgHost, `${t('error')}: ${e.message || e}`);
    } finally { busy = false; setBusy(saveBtn, false); }
  }
}
