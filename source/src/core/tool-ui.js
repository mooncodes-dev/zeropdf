import { t, getLang } from './i18n.js';
import {
  el, $, fmtBytes, createDropzone, createProgress, button, resultPanel,
  setBusy, showMessage, fileBadge, toast,
} from './ui.js';

export function makeThumb(file) {
  return new Promise((resolve) => {
    if (file.type && file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ url, w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => resolve(null);
      img.src = url;
      return;
    }
    if (/\.pdf$/i.test(file.name)) resolve({ icon: 'PDF' }); else resolve({ icon: fileBadge(file.name) });
  });
}

export function renderFileList(files, { onRemove, onMove, reorder = true, thumbs = false, extraMeta = null } = {}) {
  const list = el('<ol class="file-list"></ol>');
  files.forEach((f, idx) => {
    const row = el(`
      <li class="file-row">
        <span class="file-thumb"><span class="file-badge">${fileBadge(f.name)}</span></span>
        <span class="file-main"><span class="file-name">${escapeHtml(f.name)}</span><span class="file-meta">${fmtBytes(f.size)}${extraMeta ? ' · ' + escapeHtml(extraMeta(f, idx)) : ''}</span></span>
      </li>`);
    if (thumbs) {
      const holder = $('.file-thumb', row);
      makeThumb(f).then((r) => {
        if (!r || !r.url) return;
        const img = document.createElement('img');
        img.src = r.url;
        img.alt = '';
        holder.innerHTML = '';
        holder.appendChild(img);
      });
    }
    if (reorder && files.length > 1) {
      const up = button('↑', { small: true });
      up.title = t('moveUp'); up.setAttribute('aria-label', t('moveUp'));
      up.disabled = idx === 0;
      up.addEventListener('click', (e) => { e.stopPropagation(); onMove && onMove(idx, -1); });
      const down = button('↓', { small: true });
      down.title = t('moveDown'); down.setAttribute('aria-label', t('moveDown'));
      down.disabled = idx === files.length - 1;
      down.addEventListener('click', (e) => { e.stopPropagation(); onMove && onMove(idx, 1); });
      row.appendChild(el('<span class="file-actions"></span>')).appendChild(up);
      row.querySelector('.file-actions').appendChild(down);
    }
    if (onRemove) {
      const rm = button('✕', { small: true });
      rm.title = t('remove'); rm.setAttribute('aria-label', t('remove'));
      rm.addEventListener('click', (e) => { e.stopPropagation(); onRemove(idx); });
      let acts = $('.file-actions', row);
      if (!acts) { acts = el('<span class="file-actions"></span>'); row.appendChild(acts); }
      acts.appendChild(rm);
    }
    list.appendChild(row);
  });
  return list;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/**
 * Standard upload → options → run → result flow.
 * cfg: { accept, multiple, minFiles=1, maxFiles=null, buildOptions(api), run(files, opts, api), renderFiles(files, api), actionLabel, dropLabel, capture, acceptNote }
 */
export function runSimpleTool(host, tool, cfg) {
  const state = { files: [], busy: false };
  host.innerHTML = '';
  const dropHost = el('<div class="drop-host"></div>');
  const filesHost = el('<div class="files-host" hidden></div>');
  const optsHost = el('<div class="options-host" hidden></div>');
  const actionHost = el('<div class="action-host" hidden></div>');
  const progress = createProgress();
  const msgHost = el('<div class="msg-host"></div>');
  const resultHost = el('<div class="result-host" hidden></div>');
  host.append(dropHost, filesHost, optsHost, actionHost, progress.el, msgHost, resultHost);

  const api = {
    progress: (ratio, label) => progress.set(ratio, label),
    message: (text, type = 'error') => showMessage(msgHost, text, type),
    get files() { return state.files; },
    lang: getLang,
  };

  let options = null;
  if (cfg.buildOptions) {
    options = cfg.buildOptions(api);
    if (options && options.el) optsHost.appendChild(options.el);
  }
  const runBtn = button(cfg.actionLabel || t('run'), { primary: true });
  runBtn.classList.add('run-btn');
  actionHost.appendChild(runBtn);

  const dz = createDropzone({
    accept: cfg.accept || '.pdf,application/pdf',
    multiple: cfg.multiple !== false,
    capture: !!cfg.capture,
    label: cfg.dropLabel || null,
    onFiles: (newFiles) => {
      if (cfg.multiple === false) state.files = [newFiles[0]];
      else state.files = [...state.files, ...newFiles];
      if (cfg.maxFiles) state.files = state.files.slice(0, cfg.maxFiles);
      showMessage(msgHost, '');
      resultHost.hidden = true;
      render();
    },
  });
  dropHost.appendChild(dz.el);

  function render() {
    const n = state.files.length;
    if (!n) {
      filesHost.hidden = true; optsHost.hidden = true; actionHost.hidden = true;
      return;
    }
    filesHost.hidden = false;
    if (cfg.multiple !== false) {
      const count = el(`<div class="files-head"><span>${escapeHtml(t('dropMulti', n))}</span></div>`);
      if (cfg.renderFiles) {
        filesHost.innerHTML = '';
        filesHost.appendChild(count);
        filesHost.appendChild(cfg.renderFiles(state.files, api));
      } else {
        filesHost.innerHTML = '';
        const clear = button(t('clear'), { small: true });
        clear.addEventListener('click', () => { state.files = []; showMessage(msgHost, ''); resultHost.hidden = true; render(); });
        count.appendChild(clear);
        filesHost.appendChild(count);
        filesHost.appendChild(renderFileList(state.files, {
          reorder: true, thumbs: cfg.thumbs !== false,
          onRemove: (i) => { state.files.splice(i, 1); render(); },
          onMove: (i, d) => { const j = i + d; if (j < 0 || j >= state.files.length) return; [state.files[i], state.files[j]] = [state.files[j], state.files[i]]; render(); },
        }));
      }
    } else {
      filesHost.innerHTML = '';
      filesHost.appendChild(renderFileList(state.files, {
        reorder: false, thumbs: cfg.thumbs !== false,
        onRemove: () => { state.files = []; showMessage(msgHost, ''); resultHost.hidden = true; render(); },
      }));
    }
    optsHost.hidden = false;
    actionHost.hidden = false;
    const ready = n >= (cfg.minFiles || 1);
    runBtn.disabled = !ready || state.busy;
  }

  runBtn.addEventListener('click', async () => {
    if (state.busy) return;
    if (state.files.length < (cfg.minFiles || 1)) return;
    state.busy = true;
    showMessage(msgHost, '');
    resultHost.hidden = true;
    resultHost.innerHTML = '';
    setBusy(runBtn, true);
    progress.set(0, t('processing'));
    try {
      const opts = options ? options.read() : {};
      const out = await cfg.run(state.files.slice(), opts, api);
      progress.set(1, t('done'));
      const items = out.items || [];
      const panel = resultPanel({
        items,
        extra: out.extra || null,
        onReset: () => {
          state.files = [];
          resultHost.hidden = true;
          showMessage(msgHost, '');
          progress.hide();
          if (options && options.reset) options.reset();
          render();
        },
      });
      resultHost.hidden = false;
      resultHost.appendChild(panel);
      resultHost.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      console.error(err);
      progress.hide();
      const m = err && err.message ? err.message : String(err);
      showMessage(msgHost, `${t('error')}: ${m}`);
      toast(t('error'), 'error');
    } finally {
      state.busy = false;
      setBusy(runBtn, false);
      render();
    }
  });

  render();
  return api;
}

export function optionsGrid(children) {
  const g = el('<div class="options-grid"></div>');
  for (const c of children.flat()) if (c) g.appendChild(c);
  return g;
}
