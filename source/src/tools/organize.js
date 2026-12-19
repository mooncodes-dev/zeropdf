import { t } from '../core/i18n.js';
import { el, $, createDropzone, createProgress, button, showMessage, setBusy, resultPanel } from '../core/ui.js';
import { loadPdf, savePdf, bytesBlob, degrees } from '../core/pdf.js';
import { buildThumbs, thumbCard } from '../core/thumbs.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  host.innerHTML = '';
  let file = null, thumbsData = null, pdfBytes = null, busy = false;
  let order = []; // [{src, rot}]

  const dropHost = el('<div class="drop-host"></div>');
  const panel = el('<div class="thumb-tool" hidden></div>');
  host.append(dropHost, panel);
  const progress = createProgress();

  function resetAll() {
    file = null; thumbsData = null; pdfBytes = null; order = [];
    panel.hidden = true; panel.innerHTML = ''; progress.hide();
    dz.el.closest('.drop-host').hidden = false;
  }

  const dz = createDropzone({
    accept: '.pdf,application/pdf', multiple: false,
    onFiles: async ([f]) => {
      file = f;
      dz.el.closest('.drop-host').hidden = true;
      panel.hidden = false; panel.innerHTML = '';
      panel.append(progress.el);
      progress.set(0, en ? 'Loading pages…' : '페이지를 불러오는 중…');
      try {
        pdfBytes = new Uint8Array(await f.arrayBuffer());
        thumbsData = await buildThumbs(pdfBytes, { onProgress: (r) => progress.set(r, en ? 'Rendering thumbnails…' : '썸네일 만드는 중…'), maxWidth: 150 });
        order = thumbsData.thumbs.map((th) => ({ src: th.n, rot: 0 }));
        progress.hide();
        renderPanel();
      } catch (e) {
        console.error(e); progress.hide();
        showMessage(panel, en ? 'Could not read this PDF. Try Repair PDF first.' : 'PDF를 읽을 수 없습니다. 먼저 PDF 복구를 사용해 보세요.');
        const back = button(en ? 'Choose another file' : '다른 파일 고르기'); back.addEventListener('click', resetAll); panel.appendChild(back);
      }
    },
  });
  dropHost.appendChild(dz.el);

  function renderPanel() {
    panel.innerHTML = '';
    const { total, thumbs, limit } = thumbsData;
    const urlByPage = new Map(thumbs.map((th) => [th.n, th.url]));
    const head = el(`
      <div class="thumb-toolbar">
        <div class="tt-left"><strong class="tt-title">${en ? 'Organize PDF' : 'PDF 구성'}</strong><span class="tt-sub">${total}${en ? ' pages' : '페이지'}</span></div>
        <div class="tt-right">
          <button type="button" class="btn btn-sm bulk-rot">${en ? 'Rotate all 90°' : '전체 90° 회전'}</button>
          <button type="button" class="btn btn-sm bulk-rev">${en ? 'Reverse' : '순서 뒤집기'}</button>
          <button type="button" class="btn btn-sm bulk-reset">${en ? 'Reset' : '되돌리기'}</button>
        </div>
      </div>`);
    panel.appendChild(head);
    const hint = el(`<p class="tt-hint">${en ? 'Drag pages to reorder. Use ⟳ to rotate and ✕ to delete.' : '페이지를 끌어서 순서를 바꾸고, ⟳ 회전 · ✕ 삭제를 누르세요.'}</p>`);
    panel.appendChild(hint);
    const grid = el('<div class="thumb-grid"></div>');
    panel.appendChild(grid);
    const actions = el(`<div class="action-row"><button type="button" class="btn btn-primary run-btn">${en ? 'Save new PDF' : '새 PDF 저장'}</button></div>`);
    panel.appendChild(actions);
    const resultHost = el('<div class="result-host" hidden></div>');
    const msg2 = el('<div class="msg-host"></div>');
    panel.append(msg2, resultHost);
    const runBtn = $('.run-btn', actions);
    if (total > limit) panel.appendChild(el(`<div class="alert alert-info">${en ? `Showing the first ${limit} of ${total} pages. Later pages are kept in their original order.` : `전체 ${total}페이지 중 앞 ${limit}페이지만 표시합니다. 나머지 페이지는 원래 순서대로 뒤에 유지됩니다.`}</div>`));

    let dragIdx = null;

    function draw() {
      grid.innerHTML = '';
      order.forEach((item, idx) => {
        const card = thumbCard({
          n: item.src, url: urlByPage.get(item.src), selected: false, rotation: item.rot,
          index: thumbsData.total > limit ? idx : null,
          showRotate: true, showDelete: true, draggable: true,
          onRotate: (n) => { item.rot = (item.rot + 90) % 360; draw(); },
          onDelete: (n) => { order.splice(idx, 1); draw(); },
        });
        card.addEventListener('dragstart', (e) => { dragIdx = idx; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(idx)); card.classList.add('dragging'); });
        card.addEventListener('dragend', () => { card.classList.remove('dragging'); });
        card.addEventListener('dragover', (e) => { e.preventDefault(); card.classList.add('dragover'); });
        card.addEventListener('dragleave', () => card.classList.remove('dragover'));
        card.addEventListener('drop', (e) => {
          e.preventDefault(); card.classList.remove('dragover');
          const from = dragIdx !== null ? dragIdx : parseInt(e.dataTransfer.getData('text/plain'), 10);
          if (!Number.isFinite(from) || from === idx) return;
          const [m] = order.splice(from, 1);
          order.splice(idx, 0, m);
          dragIdx = null;
          draw();
        });
        grid.appendChild(card);
      });
      runBtn.disabled = order.length === 0 || busy;
    }

    $('.bulk-rot', head).addEventListener('click', () => { order.forEach((it) => { it.rot = (it.rot + 90) % 360; }); draw(); });
    $('.bulk-rev', head).addEventListener('click', () => { order.reverse(); draw(); });
    $('.bulk-reset', head).addEventListener('click', () => { order = thumbsData.thumbs.map((th) => ({ src: th.n, rot: 0 })); draw(); });

    runBtn.addEventListener('click', async () => {
      if (busy || !order.length) return;
      busy = true; setBusy(runBtn, true); resultHost.hidden = true; resultHost.innerHTML = '';
      try {
        const src = await loadPdf(pdfBytes);
        const out = await ctx.lib.PDFDocument.create();
        // Append any non-thumbnailed pages at the end (large PDFs).
        const finalOrder = [...order];
        if (thumbsData.total > limit) for (let i = limit + 1; i <= thumbsData.total; i++) finalOrder.push({ src: i, rot: 0 });
        const copied = await out.copyPages(src, finalOrder.map((o) => o.src - 1));
        copied.forEach((p, i) => {
          const add = finalOrder[i].rot;
          const cur = p.getRotation().angle || 0;
          if (add) p.setRotation(degrees((cur + add) % 360));
          out.addPage(p);
        });
        out.setProducer('ZeroPDF');
        const bytes = await savePdf(out);
        resultHost.hidden = false;
        resultHost.appendChild(resultPanel({
          items: [{ name: `${file.name.replace(/\.pdf$/i, '')}_organized.pdf`, blob: bytesBlob(bytes) }],
          extra: el(`<p class="result-note">${en ? `${finalOrder.length} pages saved` : `${finalOrder.length}페이지로 저장했습니다`}</p>`),
        }));
      } catch (e) {
        console.error(e); showMessage(msg2, `${t('error')}: ${e.message || e}`);
      } finally { busy = false; setBusy(runBtn, false); draw(); }
    });

    draw();
  }
}
