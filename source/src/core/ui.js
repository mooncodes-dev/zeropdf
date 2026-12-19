import { t } from './i18n.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function el(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html.trim();
  return tpl.content.firstElementChild;
}

export function fmtBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function blobName(originalName, suffix, ext) {
  const base = (originalName || 'document').replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]+/g, '_') || 'document';
  return `${base}${suffix ? '_' + suffix : ''}.${ext}`;
}

export function readBytes(file) {
  if (file.arrayBuffer) return file.arrayBuffer().then((b) => new Uint8Array(b));
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(new Uint8Array(r.result));
    r.onerror = () => rej(r.error);
    r.readAsArrayBuffer(file);
  });
}

const MAX_SIZE = 200 * 1024 * 1024;

export function createDropzone({ accept = '.pdf,application/pdf', multiple = false, capture = false, hint = null, label = null, onFiles }) {
  const wrap = el(`
    <div class="dropzone" tabindex="0" role="button">
      <div class="dropzone-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m0 0-4 4m4-4 4 4"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>
      </div>
      <div class="dropzone-title">${esc(label || (accept.startsWith('image/') ? t('dropImages') : t('drop')))}</div>
      <div class="dropzone-sub">PDF · JPG · PNG · DOCX · XLSX · PPTX · ${t('privacyNote')}</div>
    </div>`);
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = accept;
  input.multiple = !!multiple;
  if (capture) input.setAttribute('capture', 'environment');
  input.className = 'sr-only';
  wrap.appendChild(input);

  const handle = (list) => {
    const files = Array.from(list || []).filter((f) => f && f.size <= MAX_SIZE);
    if (!files.length) return;
    onFiles(files);
  };
  wrap.addEventListener('click', (e) => { if (e.target !== input) input.click(); });
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  input.addEventListener('change', () => { handle(input.files); input.value = ''; });
  wrap.addEventListener('dragover', (e) => { e.preventDefault(); wrap.classList.add('drag'); });
  wrap.addEventListener('dragleave', () => wrap.classList.remove('drag'));
  wrap.addEventListener('drop', (e) => { e.preventDefault(); wrap.classList.remove('drag'); handle(e.dataTransfer.files); });
  return { el: wrap, input };
}

export function createProgress() {
  const p = el(`<div class="progress" hidden><div class="progress-head"><span class="progress-label">${esc(t('processing'))}</span><span class="progress-pct">0%</span></div><div class="progress-track"><div class="progress-bar"></div></div></div>`);
  return {
    el: p,
    show() { p.hidden = false; },
    hide() { p.hidden = true; },
    set(ratio, label) {
      p.hidden = false;
      const pct = Math.max(0, Math.min(100, Math.round(ratio * 100)));
      $('.progress-bar', p).style.width = pct + '%';
      $('.progress-pct', p).textContent = pct + '%';
      if (label) $('.progress-label', p).textContent = label;
    },
  };
}

export function field(labelText, control, hint) {
  const f = el(`<label class="field"><span class="field-label">${esc(labelText)}</span></label>`);
  f.appendChild(control);
  if (hint) f.appendChild(el(`<span class="field-hint">${esc(hint)}</span>`));
  return f;
}

export function select(name, options, value) {
  const s = document.createElement('select');
  s.name = name;
  s.className = 'input';
  for (const o of options) {
    const opt = document.createElement('option');
    opt.value = String(o.value);
    opt.textContent = o.label;
    if (String(o.value) === String(value)) opt.selected = true;
    s.appendChild(opt);
  }
  return s;
}

export function input(props = {}) {
  const i = document.createElement('input');
  i.className = 'input';
  Object.entries(props).forEach(([k, v]) => {
    if (k === 'text') i.value = v; else i.setAttribute(k, v);
  });
  return i;
}

export function checkbox(labelText, checked = false) {
  const w = el(`<label class="check"><input type="checkbox" ${checked ? 'checked' : ''}><span>${esc(labelText)}</span></label>`);
  return w;
}

export function textarea(props = {}) {
  const a = document.createElement('textarea');
  a.className = 'input';
  Object.entries(props).forEach(([k, v]) => { if (k === 'text') a.value = v; else a.setAttribute(k, v); });
  return a;
}

export function button(label, { primary = false, small = false, danger = false } = {}) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `btn${primary ? ' btn-primary' : ''}${small ? ' btn-sm' : ''}${danger ? ' btn-danger' : ''}`;
  b.innerHTML = label;
  return b;
}

export function parseRanges(str, maxPages) {
  const out = [];
  const err = [];
  if (!str || !str.trim()) return { pages: [], err };
  for (const part of str.split(',')) {
    const p = part.trim();
    if (!p) continue;
    const m = p.match(/^(\d+)\s*(?:[-~–]\s*(\d+))?$/);
    if (!m) { err.push(p); continue; }
    let a = parseInt(m[1], 10);
    let b = m[2] ? parseInt(m[2], 10) : a;
    if (a > b) [a, b] = [b, a];
    if (a < 1 || b > maxPages) { err.push(p); continue; }
    for (let i = a; i <= b; i++) if (!out.includes(i)) out.push(i);
  }
  return { pages: out, err };
}

export function parseRangeGroups(str, maxPages) {
  const groups = [];
  const err = [];
  for (const part of (str || '').split(',')) {
    const p = part.trim();
    if (!p) continue;
    const m = p.match(/^(\d+)\s*(?:[-~–]\s*(\d+))?$/);
    if (!m) { err.push(p); continue; }
    let a = parseInt(m[1], 10);
    let b = m[2] ? parseInt(m[2], 10) : a;
    if (a > b) [a, b] = [b, a];
    if (a < 1 || b > maxPages) { err.push(p); continue; }
    groups.push({ from: a, to: b, label: a === b ? `${a}` : `${a}-${b}` });
  }
  return { groups, err };
}

export function showMessage(container, text, type = 'error') {
  container.innerHTML = '';
  if (!text) return;
  container.appendChild(el(`<div class="alert alert-${type}" role="${type === 'error' ? 'alert' : 'status'}">${esc(text)}</div>`));
}

export function resultPanel({ title = null, items = [], extra = null, onReset = null }) {
  // items: [{ name, blob, size, label? }]
  const box = el(`<div class="result-panel"></div>`);
  if (title) box.appendChild(el(`<h3 class="result-title">${esc(title)}</h3>`));
  for (const it of items) {
    const row = el(`<div class="result-item"><div class="result-info"><span class="result-name">${esc(it.label || it.name)}</span><span class="result-meta">${it.blob ? esc(fmtBytes(it.blob.size)) : ''}</span></div></div>`);
    if (it.blob) {
      const b = button(`⬇ ${esc(t('download'))}`, { primary: true });
      b.classList.add('dl-btn');
      b.dataset.filename = it.name;
      b.addEventListener('click', () => downloadBlob(it.blob, it.name));
      row.appendChild(b);
    }
    box.appendChild(row);
  }
  if (extra) box.appendChild(extra);
  if (onReset) {
    const r = button(esc(t('tryAgain')));
    r.addEventListener('click', onReset);
    box.appendChild(el('<div class="result-actions"></div>')).appendChild(r);
  }
  return box;
}

export function setBusy(btn, busy) {
  if (!btn) return;
  btn.disabled = busy;
  if (busy) { btn.dataset.label = btn.innerHTML; btn.innerHTML = `<span class="spinner"></span>${esc(t('processing'))}`; }
  else if (btn.dataset.label) btn.innerHTML = btn.dataset.label;
}

export function toast(msg, type = 'info') {
  let host = $('#toasts');
  if (!host) { host = el('<div id="toasts" class="toasts"></div>'); document.body.appendChild(host); }
  const n = el(`<div class="toast toast-${type}">${esc(msg)}</div>`);
  host.appendChild(n);
  setTimeout(() => { n.classList.add('out'); setTimeout(() => n.remove(), 300); }, 3200);
}

export function fileBadge(name) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  return ext.slice(0, 4).toUpperCase() || 'FILE';
}
