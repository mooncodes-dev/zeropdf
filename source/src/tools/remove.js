import { t } from '../core/i18n.js';
import { el, $, createDropzone, createProgress, button, showMessage, parseRanges, setBusy, resultPanel } from '../core/ui.js';
import { loadPdf, savePdf, bytesBlob } from '../core/pdf.js';
import { buildThumbs, thumbCard } from '../core/thumbs.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  host.innerHTML = '';
  let file = null, thumbsData = null, pdfBytes = null, busy = false;
  const removed = new Set();

  const dropHost = el('<div class="drop-host"></div>');
  const panel = el('<div class="thumb-tool" hidden></div>');
  host.append(dropHost, panel);
  const progress = createProgress();

  function resetAll() {
    file = null; thumbsData = null; pdfBytes = null; removed.clear();
    panel.hidden = true; panel.innerHTML = ''; progress.hide();
    dz.el.closest('.drop-host').hidden = false;
  }

  const dz = createDropzone({
    accept: '.pdf,application/pdf', multiple: false,
    onFiles: async ([f]) => {
      file = f; removed.clear();
      dz.el.closest('.drop-host').hidden = true;
      panel.hidden = false; panel.innerHTML = '';
      panel.append(progress.el);
      progress.set(0, en ? 'Loading pages…' : '페이지를 불러오는 중…');
      try {
        pdfBytes = new Uint8Array(await f.arrayBuffer());
        thumbsData = await buildThumbs(pdfBytes, { onProgress: (r) => progress.set(r, en ? 'Rendering thumbnails…' : '썸네일 만드는 중…'), maxWidth: 150 });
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
    const head = el(`
      <div class="thumb-toolbar">
        <div class="tt-left"><strong class="tt-title">${en ? 'Remove pages' : '페이지 제거'}</strong><span class="tt-sub">${total}${en ? ' pages' : '페이지'}</span></div>
        <div class="tt-right">
          <input class="input tt-range" type="text" placeholder="${en ? 'e.g. 2, 5-7' : '예: 2, 5-7'}">
          <button type="button" class="btn btn-sm tt-apply">${en ? 'Mark range' : '범위로 표시'}</button>
          <button type="button" class="btn btn-sm tt-clear">${en ? 'Clear' : '선택 해제'}</button>
        </div>
      </div>`);
    panel.appendChild(head);
    const info = el('<div class="selected-bar"></div>');
    panel.appendChild(info);
    const grid = el('<div class="thumb-grid"></div>');
    panel.appendChild(grid);
    const actions = el(`<div class="action-row"><button type="button" class="btn btn-primary run-btn">${en ? 'Remove pages' : '페이지 제거'}</button></div>`);
    panel.appendChild(actions);
    const resultHost = el('<div class="result-host" hidden></div>');
    const msg2 = el('<div class="msg-host"></div>');
    panel.append(msg2, resultHost);
    const runBtn = $('.run-btn', actions);

    $('.tt-apply', head).addEventListener('click', () => {
      const p = parseRanges($('.tt-range', head).value, total);
      if (p.err.length) { showMessage(msg2, (en ? 'Invalid range: ' : '잘못된 범위: ') + p.err.join(', ')); return; }
      showMessage(msg2, '');
      p.pages.forEach((n) => { if (n <= limit) removed.add(n); });
      draw();
    });
    $('.tt-clear', head).addEventListener('click', () => { removed.clear(); draw(); });

    function draw() {
      info.innerHTML = '';
      if (removed.size) {
        const arr = [...removed].sort((a, b) => a - b);
        info.appendChild(el(`<span class="sel-label">${en ? 'Remove' : '삭제'} ${removed.size}${en ? ' pages: ' : '페이지: '}${arr.join(', ')}</span>`));
      } else info.appendChild(el(`<span class="sel-label">${en ? 'Click pages to delete them.' : '지울 페이지를 클릭하세요.'}</span>`));
      grid.innerHTML = '';
      for (const th of thumbs) {
        grid.appendChild(thumbCard({
          n: th.n, url: th.url, mode: 'remove', selected: removed.has(th.n),
          onToggle: (n) => { if (removed.has(n)) removed.delete(n); else removed.add(n); draw(); },
        }));
      }
      const remaining = total - removed.size;
      runBtn.disabled = removed.size === 0 || remaining <= 0 || busy;
      if (remaining <= 0) showMessage(msg2, en ? 'At least one page must remain.' : '최소 한 페이지는 남아야 합니다.');
    }

    runBtn.addEventListener('click', async () => {
      if (busy) return;
      busy = true; setBusy(runBtn, true); resultHost.hidden = true; resultHost.innerHTML = '';
      try {
        const src = await loadPdf(pdfBytes);
        const keep = [];
        for (let i = 1; i <= total; i++) if (!removed.has(i)) keep.push(i - 1);
        const out = await ctx.lib.PDFDocument.create();
        const copied = await out.copyPages(src, keep);
        copied.forEach((p) => out.addPage(p));
        const bytes = await savePdf(out);
        resultHost.hidden = false;
        resultHost.appendChild(resultPanel({
          items: [{ name: `${file.name.replace(/\.pdf$/i, '')}_removed.pdf`, blob: bytesBlob(bytes) }],
          extra: el(`<p class="result-note">${en ? `${removed.size} removed · ${keep.length} pages left` : `${removed.size}페이지 삭제 · ${keep.length}페이지 남음`}</p>`),
        }));
      } catch (e) {
        console.error(e); showMessage(msg2, `${t('error')}: ${e.message || e}`);
      } finally { busy = false; setBusy(runBtn, false); draw(); }
    });

    draw();
  }
}
