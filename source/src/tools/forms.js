import { t } from '../core/i18n.js';
import { el, $, createDropzone, createProgress, button, input, textarea, showMessage, setBusy, resultPanel } from '../core/ui.js';
import { loadPdf, savePdf, bytesBlob } from '../core/pdf.js';
import {
  PDFTextField, PDFCheckBox, PDFRadioGroup, PDFDropdown, PDFOptionList,
} from '@cantoo/pdf-lib';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  host.innerHTML = '';
  let file = null, bytes = null, busy = false;
  const progress = createProgress();
  const dropHost = el('<div class="drop-host"></div>');
  const panel = el('<div class="forms-tool" hidden></div>');
  host.append(dropHost, panel);

  const dz = createDropzone({
    accept: '.pdf,application/pdf', multiple: false,
    onFiles: async ([f]) => {
      file = f;
      dz.el.closest('.drop-host').hidden = true;
      panel.hidden = false; panel.innerHTML = '';
      panel.append(progress.el);
      progress.set(0.2, en ? 'Reading form fields…' : '양식 필드 읽는 중…');
      try {
        bytes = new Uint8Array(await f.arrayBuffer());
        const doc = await loadPdf(bytes, { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error(en ? 'This PDF is protected. Unlock it first.' : '암호가 걸린 PDF입니다. 먼저 PDF 잠금해제를 사용하세요.');
        progress.hide();
        renderForm(doc);
      } catch (e) {
        progress.hide();
        showMessage(panel, `${t('error')}: ${e.message || e}`);
        const back = button(en ? 'Choose another file' : '다른 파일 고르기');
        back.addEventListener('click', () => { panel.hidden = true; dz.el.closest('.drop-host').hidden = false; });
        panel.appendChild(back);
      }
    },
  });
  dropHost.appendChild(dz.el);

  function renderForm(doc) {
    panel.innerHTML = '';
    const form = doc.getForm();
    const fields = form.getFields();
    const supported = fields.filter((f) => f instanceof PDFTextField || f instanceof PDFCheckBox || f instanceof PDFRadioGroup || f instanceof PDFDropdown || f instanceof PDFOptionList);
    if (!fields.length) {
      panel.appendChild(el(`<div class="alert alert-info">${en ? 'This PDF has no fillable form fields.' : '이 PDF에는 입력할 수 있는 양식 필드가 없습니다.'}</div>`));
      const back = button(en ? 'Choose another file' : '다른 파일 고르기');
      back.addEventListener('click', () => { panel.hidden = true; dz.el.closest('.drop-host').hidden = false; });
      panel.appendChild(back);
      return;
    }
    panel.appendChild(el(`<p class="result-note">${en ? `${supported.length} fillable field(s) found` : `입력 가능한 필드 ${supported.length}개를 찾았습니다`}</p>`));
    const list = el('<div class="form-fields"></div>');
    const values = [];
    for (const f of supported) {
      const name = f.getName();
      const row = el(`<label class="field form-field"></label>`);
      if (f instanceof PDFTextField) {
        const isMulti = f.isMultiline && f.isMultiline();
        const ctl = isMulti ? textarea({ rows: '3' }) : input({ type: 'text' });
        ctl.value = f.getText() || '';
        row.appendChild(el(`<span class="field-label">${escapeHtml(name)}</span>`));
        row.appendChild(ctl);
        values.push({ field: f, type: 'text', ctl, max: f.getMaxLength ? f.getMaxLength() : undefined });
      } else if (f instanceof PDFCheckBox) {
        const ctl = document.createElement('input'); ctl.type = 'checkbox'; ctl.checked = f.isChecked();
        const span = el(`<span>${escapeHtml(name)}</span>`);
        row.classList.add('check');
        row.append(ctl, span);
        values.push({ field: f, type: 'check', ctl });
      } else if (f instanceof PDFRadioGroup) {
        const ctl = document.createElement('select'); ctl.className = 'input';
        ctl.appendChild(new Option(en ? '— none —' : '— 선택 안 함 —', ''));
        for (const o of f.getOptions()) { const opt = new Option(o, o); if (f.getSelected() === o) opt.selected = true; ctl.appendChild(opt); }
        row.appendChild(el(`<span class="field-label">${escapeHtml(name)}</span>`));
        row.appendChild(ctl);
        values.push({ field: f, type: 'radio', ctl });
      } else if (f instanceof PDFDropdown || f instanceof PDFOptionList) {
        const ctl = document.createElement('select'); ctl.className = 'input';
        const sel = f.getSelected ? f.getSelected() : [];
        for (const o of f.getOptions()) { const opt = new Option(o, o); if (sel.includes(o)) opt.selected = true; ctl.appendChild(opt); }
        row.appendChild(el(`<span class="field-label">${escapeHtml(name)}</span>`));
        row.appendChild(ctl);
        values.push({ field: f, type: 'dropdown', ctl });
      }
      list.appendChild(row);
    }
    panel.appendChild(list);
    if (supported.length < fields.length) {
      panel.appendChild(el(`<p class="field-hint">${en ? `${fields.length - supported.length} other field(s) (buttons/signature) are not editable here.` : `버튼·서명 등 ${fields.length - supported.length}개 필드는 이 도구에서 편집하지 않습니다.`}</p>`));
    }
    const optChk = el(`<label class="check"><input type="checkbox"><span>${en ? 'Flatten values (lock the answers into the page)' : '값 고정 (Flatten) — 입력 칸을 없애고 글자를 페이지에 박기'}</span></label>`);
    panel.appendChild(optChk);
    const actions = el(`<div class="action-row"><button type="button" class="btn btn-primary run-btn">${en ? 'Save form' : '양식 저장'}</button></div>`);
    panel.appendChild(actions);
    const msgHost = el('<div class="msg-host"></div>');
    const resultHost = el('<div class="result-host" hidden></div>');
    panel.append(msgHost, resultHost);
    const saveBtn = $('.run-btn', actions);
    saveBtn.addEventListener('click', async () => {
      if (busy) return;
      busy = true; setBusy(saveBtn, true); showMessage(msgHost, ''); resultHost.hidden = true; resultHost.innerHTML = '';
      try {
        for (const v of values) {
          if (v.type === 'text') {
            let val = v.ctl.value;
            if (v.max && val.length > v.max) val = val.slice(0, v.max);
            v.field.setText(val || undefined);
          } else if (v.type === 'check') { if (v.ctl.checked) v.field.check(); else v.field.uncheck(); }
          else if (v.type === 'radio') { if (v.ctl.value) v.field.select(v.ctl.value); else v.field.clear(); }
          else if (v.type === 'dropdown') { if (v.ctl.value) v.field.select(v.ctl.value); }
        }
        const flatten = optChk.querySelector('input').checked;
        if (flatten) {
          progress.set(0.7, en ? 'Flattening…' : '값 고정 중…');
          try { form.flatten(); } catch (e) { console.warn('flatten failed', e); }
          progress.hide();
        }
        doc.setProducer('ZeroPDF');
        const out = await savePdf(doc);
        resultHost.hidden = false;
        resultHost.appendChild(resultPanel({
          items: [{ name: `${file.name.replace(/\.pdf$/i, '')}_filled.pdf`, blob: bytesBlob(out) }],
          extra: el(`<p class="result-note">${en ? `${values.length} field(s) saved${flatten ? ' (flattened)' : ''}.` : `필드 ${values.length}개를 저장했습니다${flatten ? ' (값 고정)' : ''}.`}</p>`),
        }));
      } catch (e) {
        console.error(e); progress.hide(); showMessage(msgHost, `${t('error')}: ${e.message || e}`);
      } finally { busy = false; setBusy(saveBtn, false); }
    });
  }
}

function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
