import { openPdfJs, renderPageCanvas } from './pdf.js';
import { el, esc } from './ui.js';

export async function buildThumbs(bytes, { onProgress, maxWidth = 150, maxPages = 400 } = {}) {
  const doc = await openPdfJs(bytes);
  const total = doc.numPages;
  const limit = Math.min(total, maxPages);
  const thumbs = [];
  for (let i = 1; i <= limit; i++) {
    const { canvas } = await renderPageCanvas(doc, i, { maxWidth });
    thumbs.push({ n: i, url: canvas.toDataURL('image/jpeg', 0.72) });
    if (onProgress) onProgress(i / total);
  }
  return { doc, total, limit, thumbs };
}

export function thumbCard({ n, url, selected = false, mode = 'toggle', rotation = 0, showRotate = false, showDelete = false, draggable = false, onToggle, onRotate, onDelete, index = null }) {
  const card = el(`
    <div class="thumb-card${selected ? ' selected' : ''}${mode === 'remove' && selected ? ' marked-remove' : ''}" data-page="${n}" ${draggable ? 'draggable="true"' : ''}>
      <div class="thumb-img-wrap"><img src="${url}" alt="${esc(String(n))}" style="transform:rotate(${rotation}deg)"></div>
      <div class="thumb-foot"><span class="thumb-num">${index !== null ? `<b>${index + 1}</b> · ` : ''}${n}</span><span class="thumb-btns"></span></div>
      ${selected ? '<span class="thumb-check" aria-hidden="true">✓</span>' : ''}
    </div>`);
  const btns = card.querySelector('.thumb-btns');
  if (showRotate) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'thumb-btn'; b.title = '회전'; b.innerHTML = '⟳';
    b.addEventListener('click', (e) => { e.stopPropagation(); onRotate && onRotate(n); });
    btns.appendChild(b);
  }
  if (showDelete) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'thumb-btn thumb-btn-danger'; b.title = '삭제'; b.innerHTML = '✕';
    b.addEventListener('click', (e) => { e.stopPropagation(); onDelete && onDelete(n); });
    btns.appendChild(b);
  }
  if (onToggle) {
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-pressed', selected ? 'true' : 'false');
    card.addEventListener('click', () => onToggle(n));
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(n); } });
  }
  return card;
}
