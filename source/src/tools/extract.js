import { t } from '../core/i18n.js';
import { el, $, createDropzone, createProgress, button, input, showMessage, parseRanges, setBusy, resultPanel, fmtBytes } from '../core/ui.js';
import { loadPdf, savePdf, bytesBlob } from '../core/pdf.js';
import { buildThumbs, thumbCard } from '../core/thumbs.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  host.innerHTML = '';
  let file = null, thumbsData = null, pdfBytes = null, busy = false;
  const order = []; // selection order (1-based page numbers)

  const dropHost = el('<div class="drop-host"></div>');
  const panel = el('<div class="thumb-tool" hidden></div>');
  host.append(dropHost, panel);

  const progress = createProgress();
  const msg = el('<div class="msg-host"></div>');

  function resetAll() {
    file = null; thumbsData = null; pdfBytes = null; order.length = 0;
    panel.hidden = true; panel.innerHTML = ''; showMessage(msg, ''); progress.hide();
    dz.el.closest('.drop-host').hidden = false;
  }

  const dz = createDropzone({
    accept: '.pdf,application/pdf', multiple: false,
    onFiles: async ([f]) => {
      file = f; order.length = 0;
      showMessage(msg, '');
      dz.el.closest('.drop-host').hidden = true;
      panel.hidden = false;
      panel.innerHTML = '';
      panel.append(progress.el, msg);
      progress.set(0, en ? 'Loading pages…' : '페이지를 불러오는 중…');
      try {
        pdfBytes = new Uint8Array(await f.arrayBuffer());
        thumbsData = await buildThumbs(pdfBytes, { onProgress: (r) => progress.set(r, en ? 'Rendering thumbnails…' : '썸네일 만드는 중…'), maxWidth: 150 });
        progress.hide();
        renderPanel();
      } catch (e) {
        console.error(e);
        progress.hide();
        showMessage(msg, en ? 'Could not read this PDF. Try Repair PDF first.' : 'PDF를 읽을 수 없습니다. 먼저 PDF 복구를 사용해 보세요.');
        const back = button(en ? 'Choose another file' : '다른 파일 고르기');
        back.addEventListener('click', resetAll);
        msg.appendChild(back);
      }
    },
  });
  dropHost.appendChild(dz.el);

  function renderPanel() {
    panel.innerHTML = '';
    const { total, thumbs, limit } = thumbsData;
    const head = el(`
      <div class="thumb-toolbar">
        <div class="tt-left">
          <strong class="tt-title">${en ? 'Extract pages' : '페이지 추출'}</strong>
          <span class="tt-sub">${total}${en ? ' pages' : '페이지'}</span>
        </div>
        <div class="tt-right">
          <input class="input tt-range" type="text" placeholder="${en ? 'e.g. 1-3, 7' : '예: 1-3, 7'}">
          <button type="button" class="btn btn-sm tt-apply">${en ? 'Select range' : '범위로 선택'}</button>
          <button type="button" class="btn btn-sm tt-all">${en ? 'Select all' : '전체 선택'}</button>
          <button type="button" class="btn btn-sm tt-clear">${en ? 'Clear' : '선택 해제'}</button>
        </div>
      </div>`);
    panel.appendChild(head);
    const selInfo = el('<div class="selected-bar"></div>');
    panel.appendChild(selInfo);
    const grid = el('<div class="thumb-grid"></div>');
    panel.appendChild(grid);
    if (total > limit) panel.appendChild(el(`<div class="alert alert-info">${en ? `Showing the first ${limit} of ${total} pages.` : `전체 ${total}페이지 중 앞 ${limit}페이지만 표시합니다.`}</div>`));

    const actions = el(`<div class="action-row"><button type="button" class="btn btn-primary run-btn">${en ? 'Extract pages' : '페이지 추출'}</button></div>`);
    panel.appendChild(actions);
    const resultHost = el('<div class="result-host" hidden></div>');
    const msg2 = el('<div class="msg-host"></div>');
    panel.append(msg2, resultHost);
    const runBtn = $('.run-btn', actions);

    const rangeIn = $('.tt-range', head);
    $('.tt-apply', head).addEventListener('click', () => {
      const p = parseRanges(rangeIn.value, total);
      if (p.err.length) { showMessage(msg2, (en ? 'Invalid range: ' : '잘못된 범위: ') + p.err.join(', ')); return; }
      showMessage(msg2, '');
      p.pages.forEach((n) => { if (n <= limit && !order.includes(n)) order.push(n); });
      draw();
    });
    $('.tt-all', head).addEventListener('click', () => { order.length = 0; for (let i = 1; i <= limit; i++) order.push(i); draw(); });
    $('.tt-clear', head).addEventListener('click', () => { order.length = 0; draw(); });

    function draw() {
      // selected order bar
      selInfo.innerHTML = '';
      const label = el(`<span class="sel-label">${en ? 'Selected' : '선택'} ${order.length}${en ? '' : '장'}</span>`);
      selInfo.appendChild(label);
      const chips = el('<span class="sel-chips"></span>');
      order.forEach((n, i) => {
        const chip = el(`<span class="chip">${n}<button type="button" class="chip-x" aria-label="remove">×</button></span>`);
        $('.chip-x', chip).addEventListener('click', () => { order.splice(i, 1); draw(); });
        if (order.length > 1) {
          chip.draggable = true;
          chip.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', String(i)));
          chip.addEventListener('dragover', (e) => e.preventDefault());
          chip.addEventListener('drop', (e) => { e.preventDefault(); const from = parseInt(e.dataTransfer.getData('text/plain'), 10); if (Number.isFinite(from) && from !== i) { const [m] = order.splice(from, 1); order.splice(i, 0, m); draw(); } });
        }
        chips.appendChild(chip);
      });
      selInfo.appendChild(chips);
      // grid
      grid.innerHTML = '';
      for (const th of thumbs) {
        grid.appendChild(thumbCard({ n: th.n, url: th.url, selected: order.includes(th.n), onToggle: (n) => { const i = order.indexOf(n); if (i >= 0) order.splice(i, 1); else order.push(n); draw(); } }));
      }
      runBtn.disabled = order.length === 0 || busy;
    }

    runBtn.addEventListener('click', async () => {
      if (busy || !order.length) return;
      busy = true; setBusy(runBtn, true); showMessage(msg2, ''); resultHost.hidden = true; resultHost.innerHTML = '';
      try {
        const src = await loadPdf(pdfBytes);
        const out = await ctx.lib.PDFDocument.create();
        const copied = await out.copyPages(src, order.map((n) => n - 1));
        copied.forEach((p) => out.addPage(p));
        out.setProducer('ZeroPDF');
        const bytes = await savePdf(out);
        resultHost.hidden = false;
        resultHost.appendChild(resultPanel({
          items: [{ name: `${file.name.replace(/\.pdf$/i, '')}_extracted.pdf`, blob: bytesBlob(bytes) }],
          extra: (() => { const p = el(`<p class="result-note">${en ? 'Pages: ' : '추출한 페이지: '}${order.join(', ')} · ${fmtBytes(bytes.length)}</p>`); return p; })(),
        }));
      } catch (e) {
        console.error(e); showMessage(msg2, `${t('error')}: ${e.message || e}`);
      } finally {
        busy = false; setBusy(runBtn, false); draw();
      }
    });

    draw();
  }
}
