import './styles.css';
import { TOOLS, CATEGORIES, UI } from './content/tools.js';
import { iconSvg } from './core/icons.js';
import { getLang, setLang, onLangChange, t, registerDictExtra } from './core/i18n.js';

const app = document.getElementById('home-app');
const langBtn = document.getElementById('lang-toggle');
const POPULAR = ['merge-pdf', 'compress-pdf', 'ocr-pdf', 'pdf-to-word', 'sign-pdf', 'jpg-to-pdf', 'split-pdf', 'protect-pdf'];
let query = '';

const HOME_EXTRA_KO = {
  heroEyebrow: '34가지 무료 PDF 도구 · 설치 없음 · 회원가입 없음',
  searchHint: '인기:',
  directoryTitle: '모든 도구 한눈에 보기',
  homeFaq: [
    { q: 'ZeroPDF는 정말 무료인가요?', a: '네. 모든 도구를 회원가입·결제 없이 무료로 씁니다. 페이지 수나 파일 크기에 따른 유료 결제도 없습니다.' },
    { q: '파일이 서버로 업로드되나요?', a: '아니요. 모든 변환·편집·OCR·요약이 브라우저 안에서 실행되며 파일이 서버로 전송되거나 저장되지 않습니다.' },
    { q: '스마트폰에서도 쓸 수 있나요?', a: '네. Chrome·Safari 모바일 브라우저에서 문서를 촬영해 스캔 PDF로 만들 수 있고, 홈 화면에 추가하면 앱처럼 열립니다.' },
    { q: 'iLovePDF와 무엇이 다른가요?', a: '기능 구성은 iLovePDF의 모든 도구를 닮았지만, 파일을 서버로 보내지 않고 브라우저 안에서만 처리한다는 점이 가장 큰 차이입니다. 그래서 대부분의 도구가 오프라인에서도 동작합니다.' },
  ],
  adLabel: '광고',
  supportTitle: 'ZeroPDF는 서버 없이 돌아갑니다',
  supportText: '파일을 받아 두는 서버가 없어서 운영비가 거의 들지 않고, 그래서 무료로 유지됩니다. 만든 사람의 다른 작업은 Moon Note와 GitHub 저장소에서 볼 수 있습니다.',
  footerNote: 'ZeroPDF · 2026 · 파일은 기기 안에서만 처리됩니다.',
};
const HOME_EXTRA_EN = {
  heroEyebrow: '34 free PDF tools · no install · no sign-up',
  searchHint: 'Popular:',
  directoryTitle: 'All tools at a glance',
  homeFaq: [
    { q: 'Is ZeroPDF really free?', a: 'Yes. Every tool is free with no sign-up or payment, and there are no paid page or file limits.' },
    { q: 'Are files uploaded to a server?', a: 'No. All conversion, editing, OCR and summarization run inside your browser; files are never sent to or stored on a server.' },
    { q: 'Does it work on phones?', a: 'Yes. Scan documents with the camera in mobile Chrome or Safari, and add ZeroPDF to your home screen to use it like an app.' },
    { q: 'How is it different from iLovePDF?', a: 'It mirrors the full iLovePDF tool set, but processes everything locally in your browser without uploading files, so most tools work offline too.' },
  ],
  adLabel: 'Ad',
  supportTitle: 'ZeroPDF runs without servers',
  supportText: 'There is no server storing your files, so running costs stay near zero and the tools stay free. More work by the maker is on Moon Note and GitHub.',
  footerNote: 'ZeroPDF · 2026 · Files are processed only on your device.',
};

function categoryName(cat, lang) { return lang === 'ko' ? cat.ko : cat.en; }
function categoryDesc(cat, lang) { return lang === 'ko' ? cat.descKo : cat.descEn; }

function registerHomeI18n() {
  const lang = getLang();
  const d = lang === 'en' ? HOME_EXTRA_EN : HOME_EXTRA_KO;
  const extra = {};
  extra.heroEyebrow = d.heroEyebrow;
  extra.searchHint = d.searchHint;
  extra.directoryTitle = d.directoryTitle;
  extra.adLabel = d.adLabel;
  extra.supportTitle = d.supportTitle;
  extra.supportText = d.supportText;
  extra.footerNote = d.footerNote;
  d.homeFaq.forEach((f, i) => { extra[`homeFaq.${i}.q`] = f.q; extra[`homeFaq.${i}.a`] = f.a; });
  registerDictExtra(extra);
}

function matches(tool, q) {
  if (!q) return true;
  const hay = [tool.id, tool.ko.name, tool.en.name, tool.ko.tagline, tool.en.tagline, tool.ko.desc, tool.en.desc, tool.cat].join(' ').toLowerCase();
  return q.split(/\s+/).every((w) => hay.includes(w));
}

function cardHtml(tool, lang) {
  const c = tool[lang];
  return `<a class="tool-card" href="tools/${tool.id}/" data-id="${tool.id}">
    <span class="tool-icon tool-icon-${tool.cat}">${iconSvg(tool.icon)}</span>
    <span class="tool-card-body"><span class="tool-card-name">${c.name}</span><span class="tool-card-desc">${c.tagline}</span></span>
    <span class="tool-card-arrow" aria-hidden="true">→</span>
  </a>`;
}

function render() {
  const lang = getLang();
  registerHomeI18n();
  if (langBtn) langBtn.textContent = t('langSwitch');
  document.documentElement.lang = lang;
  const q = query.trim().toLowerCase();
  const list = TOOLS.filter((x) => matches(x, q));
  const sections = CATEGORIES.map((cat) => {
    const items = list.filter((x) => x.cat === cat.id);
    if (!items.length) return '';
    return `<section class="cat-section" id="cat-${cat.id}" aria-labelledby="cat-title-${cat.id}">
      <div class="cat-head"><div><h2 id="cat-title-${cat.id}">${categoryName(cat, lang)}</h2><p>${categoryDesc(cat, lang)}</p></div><span class="cat-count">${items.length}</span></div>
      <div class="tool-grid">${items.map((x) => cardHtml(x, lang)).join('')}</div>
    </section>`;
  }).join('');

  app.innerHTML = `
    <section class="hero">
      <div class="wrap hero-inner">
        <p class="hero-eyebrow">${t('siteTag')} · ${lang === 'ko' ? HOME_EXTRA_KO.heroEyebrow : HOME_EXTRA_EN.heroEyebrow}</p>
        <h1>${t('heroTitle')}</h1>
        <p class="hero-sub">${t('heroSub')}</p>
        <div class="search-box">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input id="tool-search" type="search" placeholder="${t('searchPlaceholder')}" aria-label="${t('searchPlaceholder')}" value="${escapeAttr(query)}" autocomplete="off">
        </div>
        <div class="popular-row"><span>${lang === 'ko' ? HOME_EXTRA_KO.searchHint : HOME_EXTRA_EN.searchHint}</span>${POPULAR.map((id) => { const tl = TOOLS.find((x) => x.id === id); return tl ? `<button type="button" class="chip-btn" data-q="${escapeAttr(tl[lang].name)}">${tl[lang].name}</button>` : ''; }).join('')}</div>
      </div>
    </section>
    <section class="catalog wrap" id="tools" aria-label="${t('allTools')}">
      ${sections || `<div class="search-empty"><p>${t('searchEmpty')}</p></div>`}
    </section>
    <section class="how-section" id="how">
      <div class="wrap">
        <h2>${t('howTitle')}</h2>
        <ol class="how-grid">
          <li><span class="how-num">1</span><div><strong>${t('step1')}</strong><p>${t('step1d')}</p></div></li>
          <li><span class="how-num">2</span><div><strong>${t('step2')}</strong><p>${t('step2d')}</p></div></li>
          <li><span class="how-num">3</span><div><strong>${t('step3')}</strong><p>${t('step3d')}</p></div></li>
        </ol>
        <p class="privacy-line">${t('privacy')}</p>
      </div>
    </section>`;

  const search = document.getElementById('tool-search');
  if (search) {
    search.addEventListener('input', () => {
      query = search.value;
      const pos = search.selectionStart;
      render();
      const s2 = document.getElementById('tool-search');
      if (s2) { s2.focus(); try { s2.setSelectionRange(pos, pos); } catch { /* ignore */ } }
    });
  }
  app.querySelectorAll('.chip-btn').forEach((b) => b.addEventListener('click', () => { query = b.dataset.q; render(); }));
  app.querySelectorAll('.tool-card').forEach((a) => a.addEventListener('click', () => {
    // keep link navigation; no action needed
  }));
}

function escapeAttr(s) { return String(s).replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

if (langBtn) langBtn.addEventListener('click', () => setLang(getLang() === 'ko' ? 'en' : 'ko'));
onLangChange(() => render());
registerHomeI18n();
render();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const base = import.meta.env.BASE_URL || '/';
    navigator.serviceWorker.register(`${base}sw.js`).catch(() => {});
  });
}
