import { t } from '../core/i18n.js';
import { el, $, createDropzone, createProgress, button, showMessage, setBusy, resultPanel, fmtBytes } from '../core/ui.js';
import {
  PDFDocument, savePdf, bytesBlob, openPdfJs, renderPageCanvas, canvasToBytes,
  pageTextItems, groupItemsToLines, pickFont, hexColor, wrapText, A4,
} from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  host.innerHTML = '';
  let fileA = null, fileB = null, busy = false;
  const progress = createProgress();

  const picker = el(`
    <div class="compare-picker">
      <div class="compare-slot" data-slot="A"><span class="cs-badge">A</span><span class="cs-name">${en ? 'Choose PDF A' : 'PDF A 선택'}</span></div>
      <div class="compare-slot" data-slot="B"><span class="cs-badge">B</span><span class="cs-name">${en ? 'Choose PDF B' : 'PDF B 선택'}</span></div>
    </div>`);
  const dropWrap = el('<div class="drop-host"></div>');
  const actionRow = el(`<div class="action-row" hidden><button type="button" class="btn btn-primary run-btn">${en ? 'Compare PDFs' : 'PDF 비교'}</button></div>`);
  const msgHost = el('<div class="msg-host"></div>');
  const resultHost = el('<div class="result-host" hidden></div>');
  host.append(picker, dropWrap, actionRow, progress.el, msgHost, resultHost);

  const dz = createDropzone({
    accept: '.pdf,application/pdf', multiple: true,
    label: en ? 'Drop two PDFs here or click to choose' : '비교할 PDF 두 개를 끌어다 놓거나 클릭해서 선택하세요',
    onFiles: (files) => {
      for (const f of files) {
        if (!fileA) fileA = f; else if (!fileB) fileB = f;
      }
      showMessage(msgHost, '');
      syncSlots();
    },
  });
  dropWrap.appendChild(dz.el);

  function syncSlots() {
    picker.querySelector('[data-slot="A"] .cs-name').textContent = fileA ? `${fileA.name} (${fmtBytes(fileA.size)})` : (en ? 'Choose PDF A' : 'PDF A 선택');
    picker.querySelector('[data-slot="B"] .cs-name').textContent = fileB ? `${fileB.name} (${fmtBytes(fileB.size)})` : (en ? 'Choose PDF B' : 'PDF B 선택');
    picker.querySelector('[data-slot="A"]').classList.toggle('filled', !!fileA);
    picker.querySelector('[data-slot="B"]').classList.toggle('filled', !!fileB);
    actionRow.hidden = !(fileA && fileB);
    $('.run-btn', actionRow).disabled = !(fileA && fileB) || busy;
  }
  picker.querySelector('[data-slot="A"]').addEventListener('click', () => { fileA = null; syncSlots(); dz.input.click(); });
  picker.querySelector('[data-slot="B"]').addEventListener('click', () => { fileB = null; syncSlots(); dz.input.click(); });

  const runBtn = $('.run-btn', actionRow);
  runBtn.addEventListener('click', async () => {
    if (busy || !fileA || !fileB) return;
    busy = true; setBusy(runBtn, true); showMessage(msgHost, ''); resultHost.hidden = true; resultHost.innerHTML = '';
    try {
      await compare();
    } catch (e) {
      console.error(e); showMessage(msgHost, `${t('error')}: ${e.message || e}`);
    } finally { busy = false; setBusy(runBtn, false); syncSlots(); }
  });

  async function textLinesOf(pj, n) {
    try {
      const page = await pj.getPage(n);
      const items = await pageTextItems(page);
      return groupItemsToLines(items).map((l) => l.text.trim()).filter(Boolean);
    } catch { return []; }
  }

  async function compare() {
    progress.set(0.05, en ? 'Opening PDFs…' : 'PDF 여는 중…');
    const bytesA = new Uint8Array(await fileA.arrayBuffer());
    const bytesB = new Uint8Array(await fileB.arrayBuffer());
    let pjA, pjB;
    try { pjA = await openPdfJs(bytesA); } catch { throw new Error(en ? 'Could not open PDF A.' : 'PDF A를 열 수 없습니다.'); }
    try { pjB = await openPdfJs(bytesB); } catch { throw new Error(en ? 'Could not open PDF B.' : 'PDF B를 열 수 없습니다.'); }
    const maxPages = Math.max(pjA.numPages, pjB.numPages);
    const limit = Math.min(maxPages, 40);
    const results = [];
    let diffPages = 0;

    for (let i = 1; i <= limit; i++) {
      progress.set(0.1 + (i / limit) * 0.75, `${en ? 'Page' : '페이지'} ${i}/${limit}`);
      const res = { page: i, status: 'same', diffRatio: 0, added: [], removed: [], aUrl: null, bUrl: null, dUrl: null, aCanvas: null, bCanvas: null, dCanvas: null };
      const hasA = i <= pjA.numPages, hasB = i <= pjB.numPages;
      if (hasA && !hasB) { res.status = 'removed'; diffPages++; }
      else if (!hasA && hasB) { res.status = 'added'; diffPages++; }
      else {
        const ra = await renderPageCanvas(pjA, i, { maxWidth: 520 });
        const rb = await renderPageCanvas(pjB, i, { maxWidth: 520 });
        res.aCanvas = ra.canvas; res.bCanvas = rb.canvas;
        // compare on common size
        const W = Math.max(ra.canvas.width, rb.canvas.width);
        const H = Math.max(ra.canvas.height, rb.canvas.height);
        const ca = normCanvas(ra.canvas, W, H);
        const cb = normCanvas(rb.canvas, W, H);
        const da = ca.getContext('2d').getImageData(0, 0, W, H);
        const db = cb.getContext('2d').getImageData(0, 0, W, H);
        const diff = document.createElement('canvas'); diff.width = W; diff.height = H;
        const dctx = diff.getContext('2d');
        const outImg = dctx.createImageData(W, H);
        let diffN = 0;
        for (let p = 0; p < da.data.length; p += 4) {
          const dr = Math.abs(da.data[p] - db.data[p]) + Math.abs(da.data[p + 1] - db.data[p + 1]) + Math.abs(da.data[p + 2] - db.data[p + 2]);
          const g = Math.round((da.data[p] * 0.299 + da.data[p + 1] * 0.587 + da.data[p + 2] * 0.114) * 0.35 + 165);
          if (dr > 48) { outImg.data[p] = 225; outImg.data[p + 1] = 29; outImg.data[p + 2] = 72; outImg.data[p + 3] = 255; diffN++; }
          else { outImg.data[p] = g; outImg.data[p + 1] = g; outImg.data[p + 2] = g; outImg.data[p + 3] = 255; }
        }
        dctx.putImageData(outImg, 0, 0);
        res.dCanvas = diff;
        res.diffRatio = diffN / (W * H);
        if (res.diffRatio > 0.00002) { res.status = 'different'; diffPages++; } else res.status = 'same';
        // text diff
        const la = await textLinesOf(pjA, i);
        const lb = await textLinesOf(pjB, i);
        const setA = new Set(la), setB = new Set(lb);
        res.removed = la.filter((x) => !setB.has(x)).slice(0, 30);
        res.added = lb.filter((x) => !setA.has(x)).slice(0, 30);
      }
      if (res.aCanvas) { res.aUrl = res.aCanvas.toDataURL('image/jpeg', 0.75); }
      if (res.bCanvas) { res.bUrl = res.bCanvas.toDataURL('image/jpeg', 0.75); }
      if (res.dCanvas) { res.dUrl = res.dCanvas.toDataURL('image/jpeg', 0.8); }
      results.push(res);
    }
    try { pjA.destroy(); pjB.destroy(); } catch { /* ignore */ }

    progress.set(0.9, en ? 'Building report…' : '비교 보고서 만드는 중…');
    // Build report PDF
    const doc = await PDFDocument.create();
    const font = await pickFont(doc, '가');
    for (const r of results) {
      if (r.status === 'same') continue;
      const page = doc.addPage(A4);
      const { width, height } = page.getSize();
      const statusTxt = r.status === 'different' ? (en ? 'Different' : '다름') : r.status === 'added' ? (en ? 'Added (only in B)' : '추가됨 (B에만 있음)') : (en ? 'Removed (only in A)' : '삭제됨 (A에만 있음)');
      page.drawText(`${en ? 'Page' : '페이지'} ${r.page} — ${statusTxt}${r.status === 'different' ? ` (${(r.diffRatio * 100).toFixed(2)}%)` : ''}`, { x: 36, y: height - 46, size: 16, font, color: hexColor('#0f172a') });
      page.drawText(`${fileA.name}  ↔  ${fileB.name}`, { x: 36, y: height - 64, size: 9, font, color: hexColor('#64748b') });
      const colW = (width - 72 - 16) / 3;
      const maxH = 260;
      const imgs = [];
      for (const [label, cv] of [[en ? 'A' : 'A', r.aCanvas], [en ? 'B' : 'B', r.bCanvas], [en ? 'Diff' : '차이', r.dCanvas]]) {
        if (!cv) continue;
        const jpg = await canvasToBytes(cv, 'image/jpeg', 0.82);
        const img = await doc.embedJpg(jpg);
        const scale = Math.min(colW / img.width, maxH / img.height);
        imgs.push({ label, img, w: img.width * scale, h: img.height * scale });
      }
      let x = 36;
      const rowH = Math.max(...imgs.map((i) => i.h), 10);
      for (const im of imgs) {
        page.drawText(im.label, { x, y: height - 84, size: 9, font: await pickFont(doc, im.label), color: hexColor('#334155') });
        page.drawImage(im.img, { x, y: height - 96 - im.h, width: im.w, height: im.h });
        x += colW + 8;
      }
      let ty = height - 96 - rowH - 24;
      if (r.removed.length) {
        page.drawText(en ? 'Removed text:' : '삭제된 글자:', { x: 36, y: ty, size: 10, font: await pickFont(doc, 'a삭제'), color: hexColor('#be123c') });
        ty -= 14;
        for (const line of r.removed.slice(0, 8)) {
          const f = await pickFont(doc, line);
          for (const ln of wrapText('- ' + line, f, 8.5, width - 72).slice(0, 2)) { page.drawText(ln.text, { x: 40, y: ty, size: 8.5, font: f, color: hexColor('#334155') }); ty -= 11; }
        }
      }
      if (r.added.length) {
        ty -= 4;
        page.drawText(en ? 'Added text:' : '추가된 글자:', { x: 36, y: ty, size: 10, font: await pickFont(doc, 'a추가'), color: hexColor('#15803d') });
        ty -= 14;
        for (const line of r.added.slice(0, 8)) {
          const f = await pickFont(doc, line);
          for (const ln of wrapText('+ ' + line, f, 8.5, width - 72).slice(0, 2)) { page.drawText(ln.text, { x: 40, y: ty, size: 8.5, font: f, color: hexColor('#334155') }); ty -= 11; }
        }
      }
    }
    if (diffPages === 0) {
      const page = doc.addPage(A4);
      const { width, height } = page.getSize();
      const msg = en ? 'No differences were found in the compared pages.' : '비교한 페이지에서 차이를 찾지 못했습니다.';
      page.drawText(msg, { x: 36, y: height - 60, size: 14, font: await pickFont(doc, msg), color: hexColor('#0f172a') });
    }
    doc.setTitle('Comparison report');
    doc.setProducer('ZeroPDF');
    const reportBytes = await savePdf(doc);
    progress.set(1, t('done'));
    progress.hide();

    // UI results
    const wrap = el('<div class="compare-results"></div>');
    wrap.appendChild(el(`<p class="result-note"><strong>${en ? `${diffPages} of ${limit} compared pages differ` : `비교한 ${limit}페이지 중 ${diffPages}페이지가 다릅니다`}</strong>${maxPages > limit ? (en ? ` (first ${limit} of ${maxPages} pages compared)` : ` (전체 ${maxPages}페이지 중 앞 ${limit}페이지 비교)`) : ''}</p>`));
    for (const r of results) {
      const badgeCls = r.status === 'same' ? 'badge-same' : 'badge-diff';
      const label = r.status === 'same' ? (en ? 'Same' : '같음') : r.status === 'different' ? (en ? `Different ${(r.diffRatio * 100).toFixed(2)}%` : `다름 ${(r.diffRatio * 100).toFixed(2)}%`) : r.status === 'added' ? (en ? 'Only in B' : 'B에만 있음') : (en ? 'Only in A' : 'A에만 있음');
      const card = el(`<div class="compare-card"><div class="cc-head"><strong>${en ? 'Page' : '페이지'} ${r.page}</strong><span class="badge ${badgeCls}">${label}</span></div></div>`);
      if (r.status !== 'same') {
        const imgs = el('<div class="cc-imgs"></div>');
        if (r.aUrl) imgs.appendChild(el(`<figure><img src="${r.aUrl}" alt="A"><figcaption>A</figcaption></figure>`));
        if (r.bUrl) imgs.appendChild(el(`<figure><img src="${r.bUrl}" alt="B"><figcaption>B</figcaption></figure>`));
        if (r.dUrl) imgs.appendChild(el(`<figure><img src="${r.dUrl}" alt="diff"><figcaption>${en ? 'Diff' : '차이'}</figcaption></figure>`));
        card.appendChild(imgs);
        if (r.removed.length || r.added.length) {
          const det = el('<details class="cc-text"><summary>' + (en ? 'Text differences' : '글자 차이 보기') + '</summary></details>');
          const ul = el('<ul></ul>');
          r.removed.slice(0, 8).forEach((l) => ul.appendChild(el(`<li class="li-del">− ${escapeHtml(l)}</li>`)));
          r.added.slice(0, 8).forEach((l) => ul.appendChild(el(`<li class="li-add">+ ${escapeHtml(l)}</li>`)));
          det.appendChild(ul);
          card.appendChild(det);
        }
      }
      wrap.appendChild(card);
    }
    const items = [{ name: `${fileA.name.replace(/\.pdf$/i, '')}_vs_${fileB.name.replace(/\.pdf$/i, '')}_report.pdf`, blob: bytesBlob(reportBytes), label: en ? 'Comparison report PDF' : '비교 보고서 PDF' }];
    resultHost.hidden = false;
    resultHost.appendChild(resultPanel({ items, extra: wrap }));
  }
}

function normCanvas(src, W, H) {
  if (src.width === W && src.height === H) return src;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(src, 0, 0);
  return c;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
