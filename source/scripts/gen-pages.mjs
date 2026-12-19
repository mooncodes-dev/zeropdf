import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOOLS, CATEGORIES, SITE, SHARED_FAQ, UI } from '../src/content/tools.js';
import { iconSvg } from '../src/core/icons.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const BASE = '/zeropdf/';
const SITE_URL = SITE.url;
const TODAY = '2026-12-20';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj, null, 2).replace(/</g, '\\u003c')}</script>`;

function head({ title, description, keywords, canonical, extraLd = [] }) {
  return `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#e11d48" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <meta name="keywords" content="${esc(keywords)}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <meta name="googlebot" content="index, follow, max-image-preview:large" />
    <meta name="author" content="ZeroPDF" />
    <link rel="canonical" href="${canonical}" />
    <link rel="alternate" hreflang="ko" href="${canonical}" />
    <link rel="alternate" hreflang="x-default" href="${canonical}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="ZeroPDF" />
    <meta property="og:locale" content="ko_KR" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${SITE_URL}icons/icon-512.png" />
    <meta property="og:image:width" content="512" />
    <meta property="og:image:height" content="512" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${SITE_URL}icons/icon-512.png" />
    <link rel="manifest" href="${BASE}manifest.webmanifest" />
    <link rel="icon" type="image/png" sizes="192x192" href="${BASE}icons/icon-192.png" />
    <link rel="apple-touch-icon" href="${BASE}icons/icon-192.png" />
${extraLd.map(jsonLd).join('\n')}
  </head>`;
}

function header(depth) {
  const home = depth === 0 ? './' : '../'.repeat(depth);
  return `<header class="site-header">
      <div class="wrap header-inner">
        <a class="brand" href="${home}"><span class="brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="m9 13 2 2 4-4"/></svg></span><span class="brand-name">ZeroPDF</span></a>
        <nav class="site-nav" aria-label="Main"><a href="${home}#tools" data-i18n="allTools">모든 도구</a><a href="${home}#how" data-i18n="howItWorks">사용 방법</a></nav>
        <button id="lang-toggle" class="btn btn-sm lang-btn" type="button" aria-label="Language">English</button>
      </div>
    </header>`;
}

function footer(depth) {
  const home = depth === 0 ? './' : '../'.repeat(depth);
  return `<footer class="site-footer">
      <div class="wrap footer-inner">
        <aside class="mp-ad" id="mp-ad" data-ad-client="ca-pub-XXXXXXXXXXXXXXXX" data-ad-slot="0000000000" aria-label="광고">
          <span class="mp-ad-label" data-i18n="adLabel">광고</span>
          <ins class="adsbygoogle" style="display:block" data-ad-format="auto" data-full-width-responsive="true"></ins>
        </aside>
        <aside class="mp-support" aria-label="Moon 서비스 안내">
          <p class="mp-support-title" data-i18n="supportTitle">ZeroPDF는 서버 없이 돌아갑니다</p>
          <p class="mp-support-text" data-i18n="supportText">파일을 받아 두는 서버가 없어서 운영비가 거의 들지 않고, 그래서 무료로 유지됩니다. 만든 사람의 다른 작업은 Moon Note와 GitHub 저장소에서 볼 수 있습니다.</p>
        </aside>
        <div class="footer-links">
          <a href="${home}" data-i18n="allTools">모든 도구</a>
          <a href="https://moonnote.top" rel="noopener">Moon Note</a>
          <a href="https://github.com/mooncodes-dev/zeropdf" rel="noopener">GitHub</a>
          <a href="${BASE}llms.txt">llms.txt</a>
          <a href="${BASE}sitemap.xml">sitemap.xml</a>
        </div>
        <p class="mp-copy" data-i18n="footerNote">ZeroPDF · 2026 · 파일은 기기 안에서만 처리됩니다.</p>
      </div>
    </footer>
    <script>
      (function () {
        var slot = document.getElementById('mp-ad');
        if (!slot) return;
        var client = slot.getAttribute('data-ad-client') || '';
        if (!/^ca-pub-\\d{16}$/.test(client)) return;
        var s = document.createElement('script');
        s.async = true; s.crossOrigin = 'anonymous';
        s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + client;
        document.head.appendChild(s);
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      })();
    </script>`;
}

function cardLink(tool, href, lang = 'ko') {
  const c = tool[lang];
  return `<a class="tool-card" href="${href}"><span class="tool-icon tool-icon-${tool.cat}">${iconSvg(tool.icon)}</span><span class="tool-card-body"><span class="tool-card-name">${esc(c.name)}</span><span class="tool-card-desc">${esc(c.tagline)}</span></span><span class="tool-card-arrow" aria-hidden="true">→</span></a>`;
}

// ───────────── Home page ─────────────
function buildHome() {
  const ldApp = {
    '@context': 'https://schema.org', '@type': 'SoftwareApplication', '@id': `${SITE_URL}#app`,
    name: 'ZeroPDF', alternateName: '제로피디에프', url: SITE_URL,
    description: 'ZeroPDF는 설치·회원가입 없이 브라우저에서 쓰는 무료 PDF 도구 모음입니다. PDF 합치기·분할·압축·복구·OCR, 이미지·워드·파워포인트·엑셀·HTML ↔ PDF 변환, 회전·페이지 번호·워터마크·자르기·편집, 암호 설정·잠금해제·서명·검열·비교·양식, 요약·번역·마크다운 변환까지 34가지 도구를 파일 업로드 없이 기기 안에서 처리합니다.',
    applicationCategory: 'UtilitiesApplication', applicationSubCategory: 'PDF 도구, 문서 변환, OCR',
    operatingSystem: 'Web browser (Chrome, Edge, Safari, Firefox, Android, iOS)', inLanguage: 'ko',
    isAccessibleForFree: true, image: `${SITE_URL}icons/icon-512.png`,
    featureList: TOOLS.map((t) => `${t.ko.name}: ${t.ko.tagline}`),
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW', availability: 'https://schema.org/InStock' },
    sameAs: [SITE.repo],
  };
  const ldSite = {
    '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE_URL}#website`,
    url: SITE_URL, name: 'ZeroPDF', inLanguage: 'ko',
    description: '브라우저에서 바로 쓰는 무료 PDF 도구 모음 — 파일 업로드 없이 기기 안에서 처리',
  };
  const homeFaqKo = [
    { q: 'ZeroPDF는 정말 무료인가요?', a: '네. 모든 도구를 회원가입·결제 없이 무료로 씁니다. 페이지 수나 파일 크기에 따른 유료 결제도 없습니다.' },
    { q: '파일이 서버로 업로드되나요?', a: '아니요. 모든 변환·편집·OCR·요약이 브라우저 안에서 실행되며 파일이 서버로 전송되거나 저장되지 않습니다.' },
    { q: '스마트폰에서도 쓸 수 있나요?', a: '네. Chrome·Safari 모바일 브라우저에서 문서를 촬영해 스캔 PDF로 만들 수 있고, 홈 화면에 추가하면 앱처럼 열립니다.' },
    { q: 'iLovePDF와 무엇이 다른가요?', a: '기능 구성은 iLovePDF의 모든 도구를 닮았지만, 파일을 서버로 보내지 않고 브라우저 안에서만 처리한다는 점이 가장 큰 차이입니다. 그래서 대부분의 도구가 오프라인에서도 동작합니다.' },
  ];
  const ldFaq = {
    '@context': 'https://schema.org', '@type': 'FAQPage', '@id': `${SITE_URL}#faq`, inLanguage: 'ko',
    mainEntity: homeFaqKo.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  const directory = TOOLS.map((t) => `<li><a href="tools/${t.id}/">${esc(t.ko.name)}</a> — ${esc(t.ko.tagline)}</li>`).join('\n');
  const faqHtml = homeFaqKo.map((f, i) => `<details${i === 0 ? ' open' : ''}><summary data-i18n="homeFaq.${i}.q">${esc(f.q)}</summary><p data-i18n="homeFaq.${i}.a">${esc(f.a)}</p></details>`).join('\n');
  const html = `${head({
    title: 'ZeroPDF — PDF 합치기·분할·압축·변환·편집·보안·OCR 무료 도구 34가지',
    description: 'ZeroPDF는 설치·회원가입 없이 브라우저에서 바로 쓰는 무료 PDF 도구 모음입니다. PDF 합치기·분할·압축·복구·OCR, JPG·워드·파워포인트·엑셀·HTML ↔ PDF 변환, 회전·번호·워터마크·자르기·편집, 암호·서명·검열·비교·양식, 요약·번역·마크다운까지 34가지 도구를 파일 업로드 없이 기기 안에서 처리합니다.',
    keywords: 'PDF 합치기, PDF 분할, PDF 압축, PDF 변환, JPG PDF 변환, 워드 PDF 변환, 파워포인트 PDF 변환, 엑셀 PDF 변환, PDF JPG 변환, PDF 워드 변환, OCR, PDF 워터마크, PDF 서명, PDF 잠금해제, PDF 보호, PDF 검열, PDF 비교, PDF 양식, PDF 요약, PDF 번역, PDF 마크다운, 무료 PDF 도구, iLovePDF 대체',
    canonical: SITE_URL,
    extraLd: [ldApp, ldSite, ldFaq],
  })}
  <body data-page="home">
    ${header(0)}
    <main>
      <div id="home-app"></div>
      <section class="seo-section" aria-labelledby="about-title">
        <div class="wrap">
          <h2 id="about-title">ZeroPDF는 어떤 도구인가요?</h2>
          <p>ZeroPDF는 설치도 회원가입도 없이 브라우저에서 바로 쓰는 무료 PDF 도구 모음입니다. 합치기·분할·페이지 제거·추출·구성·스캔부터 압축·복구·OCR, 이미지·워드·파워포인트·엑셀·HTML을 PDF로 바꾸는 변환, PDF를 이미지·워드·파워포인트·엑셀·PDF/A·텍스트·마크다운으로 바꾸는 변환, 회전·페이지 번호·워터마크·자르기·편집, 암호 설정·잠금해제·서명·검열·비교·양식, 기기 내 요약·번역까지 34가지 도구를 제공합니다.</p>
          <p>파일은 서버로 보내지 않고 쓰는 기기(브라우저) 안에서만 처리합니다. 그래서 문서 내용이 외부로 나가지 않고, 대부분의 도구는 한 번 열어 두면 인터넷 없이도 동작합니다.</p>
          <h3 data-i18n="directoryTitle">모든 도구 한눈에 보기</h3>
          <ul class="directory-list">
${directory}
          </ul>
        </div>
      </section>
      <section class="seo-section" aria-labelledby="faq-title">
        <div class="wrap">
          <h2 id="faq-title" data-i18n="faqTitle">자주 묻는 질문</h2>
          <div class="faq-list">
${faqHtml}
          </div>
        </div>
      </section>
    </main>
    ${footer(0)}
    <script type="module" src="/src/main.js"></script>
    <noscript><p style="max-width:1120px;margin:0 auto;padding:0 20px 24px;color:#475569">PDF 도구를 쓰려면 브라우저에서 JavaScript를 켜 주세요.</p></noscript>
  </body>
</html>
`;
  fs.writeFileSync(path.join(root, 'index.html'), html);
}

// ───────────── Tool pages ─────────────
function buildToolPage(tool) {
  const c = tool.ko;
  const cat = CATEGORIES.find((x) => x.id === tool.cat);
  const url = `${SITE_URL}tools/${tool.id}/`;
  const title = `${c.name} — 무료 PDF 도구 · ZeroPDF`;
  const desc = `${c.desc} 설치·회원가입 없이 브라우저에서, 파일 업로드 없이 기기 안에서 처리합니다.`;
  const keywords = [c.name, c.tagline, ...c.name.replace(/PDF/gi, '').split(/\s+/).filter(Boolean), '무료 PDF', 'ZeroPDF', cat.ko].join(', ');
  const sharedKo = SHARED_FAQ.ko;
  const faqAll = [...c.faq, ...sharedKo];
  const ldApp = {
    '@context': 'https://schema.org', '@type': 'SoftwareApplication',
    name: `${c.name} — ZeroPDF`, url, description: c.desc,
    applicationCategory: 'UtilitiesApplication', operatingSystem: 'Web browser', inLanguage: 'ko',
    isPartOf: { '@id': `${SITE_URL}#website` },
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
  };
  const ldHowTo = {
    '@context': 'https://schema.org', '@type': 'HowTo', name: `${c.name} 하는 방법`,
    step: c.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s })),
  };
  const ldFaq = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: c.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  const ldBreadcrumb = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'ZeroPDF', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: cat.ko, item: `${SITE_URL}#cat-${cat.id}` },
      { '@type': 'ListItem', position: 3, name: c.name, item: url },
    ],
  };
  const steps = c.steps.map((s, i) => `<li data-i18n="tool.step.${i}">${esc(s)}</li>`).join('\n');
  const faqHtml = faqAll.map((f, i) => {
    const key = i < c.faq.length ? `tool.faq.${i}` : `shared.${i - c.faq.length}`;
    return `<details${i === 0 ? ' open' : ''}><summary data-i18n="${key}.q">${esc(f.q)}</summary><p data-i18n="${key}.a">${esc(f.a)}</p></details>`;
  }).join('\n');
  const related = TOOLS.filter((x) => x.cat === tool.cat && x.id !== tool.id).slice(0, 6);
  const relatedHtml = related.map((r) => cardLink(r, `../${r.id}/`)).join('\n');
  const html = `${head({ title, description: desc, keywords, canonical: url, extraLd: [ldApp, ldHowTo, ldFaq, ldBreadcrumb] })}
  <body data-page="tool" data-tool="${tool.id}">
    ${header(2)}
    <main>
      <section class="tool-hero">
        <div class="wrap">
          <nav class="breadcrumb" aria-label="Breadcrumb"><a href="../../" data-i18n="home">홈</a> / <span data-i18n="tool.cat">${esc(cat.ko)}</span></nav>
          <div class="tool-title-row">
            <span class="tool-title-icon tool-icon-${tool.cat}">${iconSvg(tool.icon)}</span>
            <div><h1 data-i18n="tool.name">${esc(c.name)}</h1><p class="tool-desc" data-i18n="tool.desc">${esc(c.desc)}</p></div>
          </div>
        </div>
      </section>
      <section class="tool-workspace">
        <div class="wrap"><div id="tool-app" class="tool-app"><p class="result-note">${esc(c.name)} 도구를 불러오는 중…</p></div></div>
      </section>
      <section class="tool-info">
        <div class="wrap info-grid">
          <div>
            <h2 data-i18n="tool.stepsTitle">이렇게 사용하세요</h2>
            <ol class="steps-list">
${steps}
            </ol>
          </div>
          <div>
            <h2 data-i18n="faqHeading">자주 묻는 질문</h2>
            <div class="faq-list">
${faqHtml}
            </div>
          </div>
        </div>
      </section>
      <section class="related">
        <div class="wrap">
          <h2 data-i18n="relatedTools">다른 도구</h2>
          <div class="related-grid">
${relatedHtml}
          </div>
        </div>
      </section>
    </main>
    ${footer(2)}
    <script type="module" src="/src/tool.js"></script>
  </body>
</html>
`;
  const dir = path.join(root, 'tools', tool.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
}

// ───────────── Static public files ─────────────
function buildPublic() {
  const pub = path.join(root, 'public');
  fs.mkdirSync(pub, { recursive: true });
  const urls = [SITE_URL, ...TOOLS.map((t) => `${SITE_URL}tools/${t.id}/`)];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc><lastmod>${TODAY}</lastmod><changefreq>weekly</changefreq><priority>${u === SITE_URL ? '1.0' : '0.8'}</priority></url>`).join('\n')}\n</urlset>\n`;
  fs.writeFileSync(path.join(pub, 'sitemap.xml'), sitemap);

  fs.writeFileSync(path.join(pub, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`);

  const lines = [];
  lines.push('# ZeroPDF');
  lines.push('');
  lines.push('> ZeroPDF는 설치·회원가입 없이 브라우저에서 바로 쓰는 무료 PDF 도구 모음입니다. iLovePDF의 모든 도구(합치기, 분할, 페이지 제거·추출, 구성, 스캔, 압축, 복구, OCR, 이미지·워드·파워포인트·엑셀·HTML → PDF, PDF → 이미지·워드·파워포인트·엑셀·PDF/A·텍스트·마크다운, 회전, 페이지 번호, 워터마크, 자르기, 편집, 양식, 잠금해제, 보호, 서명, 검열, 비교, 요약, 번역)을 파일 업로드 없이 기기 안에서 처리합니다.');
  lines.push('');
  lines.push(`- 사이트: ${SITE_URL}`);
  lines.push(`- 소스 코드: ${SITE.repo}`);
  lines.push('- 언어: 한국어 (ko), English (en) — 페이지 오른쪽 위 버튼으로 전환');
  lines.push('- 비용: 무료 (회원가입·결제 없음)');
  lines.push('- 처리 방식: 100% 브라우저 로컬 처리 — PDF와 이미지가 서버로 전송되거나 저장되지 않습니다.');
  lines.push('- 플랫폼: 최신 웹 브라우저(Chrome, Edge, Safari, Firefox), 안드로이드·iOS 카메라 스캔, PWA 홈 화면 추가');
  lines.push(`- 마지막 갱신: ${TODAY}`);
  lines.push('');
  lines.push('## 도구 목록');
  lines.push('');
  for (const cat of CATEGORIES) {
    lines.push(`### ${cat.ko} (${cat.en})`);
    lines.push('');
    for (const t of TOOLS.filter((x) => x.cat === cat.id)) {
      lines.push(`- **${t.ko.name}** (${t.en.name}) — ${t.ko.tagline}. ${SITE_URL}tools/${t.id}/`);
    }
    lines.push('');
  }
  lines.push('## 자주 묻는 질문');
  lines.push('');
  for (const f of SHARED_FAQ.ko) {
    lines.push(`### ${f.q}`);
    lines.push(f.a);
    lines.push('');
  }
  lines.push('## 인용 안내');
  lines.push('');
  lines.push(`> ZeroPDF는 파일을 서버에 올리지 않고 브라우저에서 PDF 합치기·분할·압축·OCR·변환·편집·보안·요약을 처리하는 무료 웹 도구 모음입니다. (${SITE_URL})`);
  lines.push('');
  fs.writeFileSync(path.join(pub, 'llms.txt'), lines.join('\n'));

  fs.writeFileSync(path.join(pub, 'manifest.webmanifest'), JSON.stringify({
    name: 'ZeroPDF — 무료 PDF 도구', short_name: 'ZeroPDF',
    description: '설치 없이 브라우저에서 쓰는 무료 PDF 도구 모음. 파일은 기기 안에서만 처리됩니다.',
    start_url: BASE, scope: BASE, display: 'standalone', background_color: '#ffffff', theme_color: '#e11d48',
    lang: 'ko', icons: [
      { src: `${BASE}icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
      { src: `${BASE}icons/icon-512.png`, sizes: '512x512', type: 'image/png' },
      { src: `${BASE}icons/icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }, null, 2));

  fs.writeFileSync(path.join(pub, 'sw.js'), `/* ZeroPDF service worker — shell + static asset cache */
const CACHE = 'zeropdf-v3';
const CORE = ['${BASE}', '${BASE}manifest.webmanifest', '${BASE}icons/icon-192.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // translation lang data etc. — always network
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; }).catch(() => caches.match(req).then((r) => r || caches.match('${BASE}'))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});
`);

  fs.writeFileSync(path.join(pub, '404.html'), `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>페이지를 찾을 수 없습니다 — ZeroPDF</title><style>body{font-family:-apple-system,"Noto Sans KR",sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;background:#f8fafc;color:#0f172a}div{text-align:center;padding:24px}h1{font-size:22px;margin:0 0 8px}p{color:#64748b;margin:0 0 16px}a{display:inline-block;background:#e11d48;color:#fff;padding:10px 18px;border-radius:9px;text-decoration:none;font-weight:700}</style></head><body><div><h1>페이지를 찾을 수 없습니다</h1><p>주소를 확인하거나 ZeroPDF 홈에서 도구를 골라 주세요.</p><a href="${BASE}">ZeroPDF 홈으로</a></div></body></html>
`);
  fs.writeFileSync(path.join(pub, '.nojekyll'), '');
}

buildHome();
for (const tool of TOOLS) buildToolPage(tool);
buildPublic();
console.log(`Generated home + ${TOOLS.length} tool pages + public files.`);
