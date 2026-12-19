import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, el, button, toast } from '../core/ui.js';
import { extractPdfText } from '../core/pdf.js';

const STOP = new Set(('a,an,the,and,or,but,if,then,so,of,to,in,on,at,by,for,from,with,as,is,are,was,were,be,been,being,it,its,this,that,these,those,we,you,they,he,she,i,not,no,do,does,did,will,would,can,could,should,have,has,had,about,into,than,too,very,also,such,more,most,some,any,each,other').split(','));
const KO_STOP = new Set(['그리고', '그러나', '하지만', '그래서', '또는', '및', '위해', '대한', '통해', '있는', '있다', '하는', '한다', '된다', '이다', '이러한', '그것', '이것', '저것', '때문', '경우', '수', '것', '등', '및', '더', '매우', '가장', '또한', '다만']);

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let lenSel;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      lenSel = select('len', [
        { value: 'short', label: en ? 'Short (about 15%)' : '짧게 (약 15%)' },
        { value: 'medium', label: en ? 'Medium (about 25%)' : '보통 (약 25%)' },
        { value: 'detailed', label: en ? 'Detailed (about 40%)' : '자세히 (약 40%)' },
      ], 'medium');
      return { el: optionsGrid([field(en ? 'Summary length' : '요약 길이', lenSel)]), read: () => ({ len: lenSel.value }) };
    },
    async run(files, opts, api) {
      const f = files[0];
      const bytes = new Uint8Array(await f.arrayBuffer());
      api.progress(0.15, en ? 'Reading PDF text…' : 'PDF 글자 읽는 중…');
      const pages = await extractPdfText(bytes);
      const rawText = pages.map((p) => p.text).join('\n\n');
      API_PROGRESS: api.progress(0.5, en ? 'Scoring sentences…' : '문장 중요도 계산 중…');
      const sentences = splitSentences(rawText);
      if (!sentences.length) throw new Error(en ? 'No text found. Scanned PDFs need OCR PDF first.' : '글자를 찾지 못했습니다. 스캔 PDF는 먼저 OCR PDF를 사용하세요.');
      const freq = new Map();
      for (const s of sentences) for (const w of tokenize(s)) {
        if (STOP.has(w) || KO_STOP.has(w)) continue;
        freq.set(w, (freq.get(w) || 0) + 1);
      }
      const n = sentences.length;
      const scored = sentences.map((s, idx) => {
        const words = tokenize(s).filter((w) => !STOP.has(w) && !KO_STOP.has(w));
        if (!words.length) return { idx, s, score: 0 };
        let score = words.reduce((a, w) => a + Math.sqrt(freq.get(w) || 0), 0) / Math.sqrt(words.length + 2);
        // position bonus: beginning and end of document carry more weight
        if (idx < n * 0.15) score *= 1.25; else if (idx > n * 0.85) score *= 1.1;
        if (/\d/.test(s)) score *= 1.05;
        if (s.length < 15) score *= 0.6;
        return { idx, s, score };
      });
      const ratio = opts.len === 'short' ? 0.15 : opts.len === 'detailed' ? 0.4 : 0.25;
      const k = Math.max(3, Math.min(n, Math.round(n * ratio)));
      const top = [...scored].sort((a, b) => b.score - a.score).slice(0, k);
      const chosen = [...top].sort((a, b) => a.idx - b.idx).map((x) => x.s);
      const highlights = [...top].sort((a, b) => b.score - a.score).slice(0, Math.min(5, k)).map((x) => x.s);
      const summary = chosen.join('\n\n');
      const title = (en ? 'Summary' : '요약') + ` · ${f.name}`;
      const txt = `${title}\n${'='.repeat(40)}\n\n${summary}\n\n${en ? 'Key sentences' : '핵심 문장'}\n${'-'.repeat(40)}\n${highlights.map((s) => `• ${s}`).join('\n')}\n\n${en ? 'Extractive summary (on-device, no external AI server)' : '기기 내 추출식 요약 · 외부 AI 서버 없음'}\n`;
      api.progress(0.95);
      const pre = el(`<pre class="text-preview">${escapeHtml(txt)}</pre>`);
      const copyBtn = button(en ? 'Copy summary' : '요약 복사');
      copyBtn.addEventListener('click', async () => { try { await navigator.clipboard.writeText(summary); toast(en ? 'Copied' : '복사됨'); } catch { toast('Copy failed', 'error'); } });
      const meta = el(`<p class="result-note">${en ? `${n} sentences analyzed → ${k} selected` : `문장 ${n}개 분석 → ${k}개 선택`}</p>`);
      const extra = el('<div class="text-result"></div>');
      extra.append(meta, copyBtn, pre);
      return {
        items: [{ name: `${f.name.replace(/\.pdf$/i, '')}_summary.txt`, blob: new Blob(['\uFEFF' + txt], { type: 'text/plain;charset=utf-8' }) }],
        extra,
      };
    },
  });
}

function splitSentences(text) {
  const out = [];
  for (const block of text.split(/\n{2,}/)) {
    const cleaned = block.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleaned) continue;
    const parts = cleaned.split(/(?<=[.!?。！？])\s+|(?<=[다요음임])\.\s*/);
    for (const p of parts) {
      const s = p.trim();
      if (s.length >= 25) out.push(s);
    }
  }
  // fallback: split long blocks by sentence punctuation
  if (!out.length) {
    text.replace(/\s+/g, ' ').split(/(?<=[.!?。！？])\s+/).forEach((s) => { if (s.trim().length >= 15) out.push(s.trim()); });
  }
  return out;
}

function tokenize(s) {
  return (s.toLowerCase().match(/[가-힣a-z0-9]{2,}/g) || []);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
