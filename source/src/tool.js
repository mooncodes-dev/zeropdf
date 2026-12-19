import './styles.css';
import { toolById } from './content/tools.js';
import { getLang, setLang, onLangChange, registerToolI18n, t } from './core/i18n.js';
import * as pdfLib from './core/pdf.js';
import { TOOL_MODULES } from './tools/index.js';

const toolId = document.body.dataset.tool;
const tool = toolById(toolId);
const host = document.getElementById('tool-app');
const langBtn = document.getElementById('lang-toggle');

function syncChrome() {
  if (langBtn) langBtn.textContent = t('langSwitch');
  document.documentElement.lang = getLang();
}

async function mountTool() {
  host.innerHTML = '';
  try {
    const loader = TOOL_MODULES[toolId];
    if (!loader) throw new Error(`Unknown tool: ${toolId}`);
    const mod = await loader();
    const impl = mod.default || mod;
    await impl.mount(host, { tool, lang: getLang(), lib: pdfLib });
  } catch (e) {
    console.error(e);
    host.innerHTML = `<div class="alert alert-error">${t('error')}: ${String(e.message || e)}</div>`;
  }
}

if (tool) {
  registerToolI18n(tool);
  document.title = document.title || `${tool.ko.name} — ZeroPDF`;
} else {
  console.error('Unknown tool id', toolId);
}

if (langBtn) {
  langBtn.addEventListener('click', () => setLang(getLang() === 'ko' ? 'en' : 'ko'));
}
syncChrome();
onLangChange(() => {
  syncChrome();
  mountTool();
});
mountTool();

// Register service worker (best-effort; GitHub Pages project path).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const base = import.meta.env.BASE_URL || '/';
    navigator.serviceWorker.register(`${base}sw.js`).catch(() => {});
  });
}
