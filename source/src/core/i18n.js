import { UI, SHARED_FAQ, CATEGORIES } from '../content/tools.js';

const KEY = 'zeropdf-lang';
let lang = 'ko';
try { lang = localStorage.getItem(KEY) || 'ko'; } catch { /* storage blocked */ }
if (lang !== 'en' && lang !== 'ko') lang = 'ko';

const listeners = new Set();

export function getLang() { return lang; }

export function t(key, ...args) {
  const table = UI[lang] || UI.ko;
  let v = table[key] ?? UI.ko[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
}

export function setLang(next) {
  if (next !== 'ko' && next !== 'en') return;
  lang = next;
  try { localStorage.setItem(KEY, lang); } catch { /* ignore */ }
  document.documentElement.lang = lang;
  applyI18n();
  listeners.forEach((fn) => fn(lang));
}

export function onLangChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// Apply translations to static [data-i18n] nodes. Tool-specific keys are handled
// by the page bootstrap which registers them via registerStaticDict.
let staticDict = null;
export function registerToolI18n(tool) {
  staticDict = {
    ko: buildToolDict(tool, 'ko'),
    en: buildToolDict(tool, 'en'),
  };
  applyI18n();
}

function buildToolDict(tool, l) {
  const c = tool[l];
  const cat = CATEGORIES.find((x) => x.id === tool.cat);
  const d = {
    'tool.name': c.name, 'tool.tagline': c.tagline, 'tool.desc': c.desc,
    'tool.stepsTitle': l === 'ko' ? '이렇게 사용하세요' : 'How to use',
    'tool.cat': cat ? (l === 'ko' ? cat.ko : cat.en) : '',
  };
  c.steps.forEach((s, i) => { d[`tool.step.${i}`] = s; });
  c.faq.forEach((f, i) => { d[`tool.faq.${i}.q`] = f.q; d[`tool.faq.${i}.a`] = f.a; });
  (SHARED_FAQ[l] || []).forEach((f, i) => { d[`shared.${i}.q`] = f.q; d[`shared.${i}.a`] = f.a; });
  return d;
}

export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((node) => {
    const key = node.getAttribute('data-i18n');
    let val;
    const table = UI[lang] || {};
    if (table[key] !== undefined) val = table[key];
    else if (staticDict && staticDict[lang] && staticDict[lang][key] !== undefined) val = staticDict[lang][key];
    else if (dictExtra[key] !== undefined) val = typeof dictExtra[key] === 'function' ? dictExtra[key]() : dictExtra[key];
    if (val !== undefined) node.textContent = typeof val === 'function' ? val() : val;
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
    const key = node.getAttribute('data-i18n-placeholder');
    const table = UI[lang] || {};
    const v = table[key] ?? dictExtra[key];
    if (v !== undefined) node.setAttribute('placeholder', typeof v === 'function' ? v() : v);
  });
  root.querySelectorAll('[data-i18n-html]').forEach((node) => {
    const key = node.getAttribute('data-i18n-html');
    const v = dictExtra[key];
    if (v !== undefined) node.innerHTML = typeof v === 'function' ? v() : v;
  });
}

// Additional page-level strings (home page static blocks).
export const dictExtra = {};
export function registerDictExtra(d) { Object.assign(dictExtra, d); applyI18n(); }

document.documentElement.lang = lang;
