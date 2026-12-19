import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, el } from '../core/ui.js';
import { extractPdfText } from '../core/pdf.js';

const LANGS = [
  { value: 'ko', label: '한국어' }, { value: 'en', label: 'English' }, { value: 'ja', label: '日本語' },
  { value: 'zh', label: '中文' }, { value: 'es', label: 'Español' }, { value: 'fr', label: 'Français' }, { value: 'de', label: 'Deutsch' },
];

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let srcSel, tgtSel;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      srcSel = select('src', [{ value: 'auto', label: en ? 'Auto detect' : '자동 감지' }, ...LANGS], 'auto');
      tgtSel = select('tgt', LANGS, en ? 'ko' : 'en');
      return {
        el: optionsGrid([
          field(en ? 'Source language' : '원문 언어', srcSel),
          field(en ? 'Translate to' : '번역 언어', tgtSel),
        ]),
        read: () => ({ src: srcSel.value, tgt: tgtSel.value }),
      };
    },
    async run(files, opts, api) {
      const f = files[0];
      const bytes = new Uint8Array(await f.arrayBuffer());
      api.progress(0.1, en ? 'Reading PDF text…' : 'PDF 글자 읽는 중…');
      const pages = await extractPdfText(bytes);
      const text = pages.map((p) => p.text).join('\n\n').trim();
      if (!text) throw new Error(en ? 'No text found. Scanned PDFs need OCR PDF first.' : '글자를 찾지 못했습니다. 스캔 PDF는 먼저 OCR PDF를 사용하세요.');
      const src = opts.src === 'auto' ? detectLang(text) : opts.src;
      const tgt = opts.tgt;
      if (src === tgt) throw new Error(en ? 'Source and target languages are the same.' : '원문과 번역 언어가 같습니다. 다른 언어를 골라 주세요.');
      const TranslatorAPI = globalThis.Translator;
      if (!TranslatorAPI || !TranslatorAPI.create) {
        throw new Error(en
          ? 'This browser does not provide the built-in on-device Translator API. Use the latest Chrome or Edge (138+) to translate without sending text to any server.'
          : '이 브라우저에는 기기 내 번역 엔진(Translator API)이 없습니다. 문서를 외부 서버로 보내지 않고 번역하려면 최신 Chrome·Edge(138 이상)에서 사용해 주세요.');
      }
      let availability = 'available';
      try {
        availability = await withTimeout(TranslatorAPI.availability({ sourceLanguage: src, targetLanguage: tgt }), 10000, 'availability');
      } catch { /* some builds don't expose availability */ }
      if (availability === 'unavailable') {
        throw new Error(en ? `This browser cannot translate ${src} → ${tgt} on this device.` : `이 브라우저에서는 ${src} → ${tgt} 기기 내 번역을 지원하지 않습니다.`);
      }
      api.progress(0.25, en ? 'Preparing language model…' : '번역 모델 준비 중…');
      let translator;
      try {
        translator = await withTimeout(TranslatorAPI.create({
          sourceLanguage: src, targetLanguage: tgt,
          monitor(m) {
            m.addEventListener('downloadprogress', (e) => {
              api.progress(0.25 + Math.min(0.3, (e.loaded || 0) * 0.3), en ? `Downloading model ${Math.round((e.loaded || 0) * 100)}%` : `번역 모델 내려받는 중 ${Math.round((e.loaded || 0) * 100)}%`);
            });
          },
        }), 45000, 'create');
      } catch (e) {
        throw new Error(en ? 'Could not start the on-device translation model. The model download may be blocked or offline — check your connection and try again in Chrome or Edge.' : '기기 내 번역 모델을 시작하지 못했습니다. 모델 내려받기가 막혔거나 오프라인일 수 있습니다. 연결을 확인한 뒤 최신 Chrome·Edge에서 다시 시도해 주세요.');
      }
      try {
        const paragraphs = buildParagraphs(pages);
        const outPairs = [];
        for (let i = 0; i < paragraphs.length; i++) {
          api.progress(0.55 + (i / paragraphs.length) * 0.4, `${en ? 'Translating' : '번역 중'} ${i + 1}/${paragraphs.length}`);
          const p = paragraphs[i];
          let tr = '';
          try { tr = await translator.translate(p); } catch { tr = '[번역 실패]'; }
          outPairs.push({ src: p, tgt: tr });
        }
        const txt = outPairs.map((p) => `[${src}] ${p.src}\n[${tgt}] ${p.tgt}`).join('\n\n');
        const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const html = `<!doctype html><html lang="${tgt}"><head><meta charset="utf-8"><title>${esc(f.name)} (${src} → ${tgt})</title><style>body{font-family:"Noto Sans KR",-apple-system,sans-serif;max-width:900px;margin:24px auto;padding:0 16px;color:#111827;line-height:1.7}table{border-collapse:collapse;width:100%}td{border:1px solid #cbd5e1;padding:8px 10px;vertical-align:top;width:50%}tr:first-child td{background:#f1f5f9;font-weight:700}</style></head><body><h1>${esc(f.name)} — ${src} → ${tgt}</h1><table><tr><td>${src}</td><td>${tgt}</td></tr>${outPairs.map((p) => `<tr><td>${esc(p.src)}</td><td>${esc(p.tgt)}</td></tr>`).join('')}</table></body></html>`;
        const preview = el('<div class="text-result"></div>');
        preview.appendChild(el(`<p class="result-note">${en ? `Translated ${outPairs.length} paragraphs (${src} → ${tgt}) on this device.` : `문단 ${outPairs.length}개를 기기 안에서 번역했습니다 (${src} → ${tgt}).`}</p>`));
        const pre = el(`<pre class="text-preview">${esc(txt.slice(0, 4000))}${txt.length > 4000 ? '\n…' : ''}</pre>`);
        preview.appendChild(pre);
        const base = f.name.replace(/\.pdf$/i, '');
        return {
          items: [
            { name: `${base}_${tgt}.txt`, blob: new Blob(['\uFEFF' + txt], { type: 'text/plain;charset=utf-8' }), label: 'TXT' },
            { name: `${base}_${tgt}.html`, blob: new Blob([html], { type: 'text/html;charset=utf-8' }), label: 'HTML (side by side)' },
          ],
          extra: preview,
        };
      } finally {
        try { translator.destroy && translator.destroy(); } catch { /* ignore */ }
      }
    },
  });
}

function withTimeout(promise, ms, label) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timeout`)), ms);
    Promise.resolve(promise).then((v) => { clearTimeout(timer); resolve(v); }, (e) => { clearTimeout(timer); reject(e); });
  });
}

function detectLang(text) {
  const sample = text.slice(0, 4000);
  const hangul = (sample.match(/[가-힣]/g) || []).length;
  const kana = (sample.match(/[ぁ-んァ-ン]/g) || []).length;
  const cjk = (sample.match(/[\u4e00-\u9fff]/g) || []).length;
  if (hangul > sample.length * 0.1) return 'ko';
  if (kana > sample.length * 0.05) return 'ja';
  if (cjk > sample.length * 0.2) return 'zh';
  return 'en';
}

function buildParagraphs(pages) {
  const paras = [];
  for (const p of pages) {
    let buf = '';
    for (const l of p.lines) {
      const s = l.text.trim();
      if (!s) { if (buf) { paras.push(buf); buf = ''; } continue; }
      buf += (buf && /[A-Za-z0-9,;]$/.test(buf) && /^[A-Za-z0-9]/.test(s) ? ' ' : '') + s;
      if (/[.!?。！？]$/.test(s) && buf.length > 120) { paras.push(buf); buf = ''; }
      if (buf.length > 600) { paras.push(buf); buf = ''; }
    }
    if (buf) paras.push(buf);
  }
  return paras.length ? paras : [];
}
