// Minimal line icons (24×24, stroke = currentColor). No external icon fonts.
const P = {
  merge: '<path d="M8 3h6l4 4v6H8z"/><path d="M4 9h4v12h8V9"/><path d="M12 13v5m0 0-2-2m2 2 2-2"/>',
  split: '<path d="M5 4v16M19 4v16M5 12h14"/><path d="M9 8l-3 4 3 4m6-8 3 4-3 4"/>',
  extract: '<rect x="4" y="4" width="12" height="16" rx="2"/><path d="M16 10h4v10h-4"/><path d="M10 9l3 3-3 3"/>',
  remove: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 12h8"/>',
  organize: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><rect x="8" y="8" width="8" height="8" rx="1"/>',
  compress: '<path d="M12 3v5m0 0-2.5-2.5M12 8l2.5-2.5M12 21v-5m0 0-2.5 2.5M12 16l2.5 2.5"/><path d="M5 12h14"/>',
  repair: '<path d="M14.5 6.5a4 4 0 0 0-5.4 4.9L4 16.5 7.5 20l5.1-5.1a4 4 0 0 0 4.9-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  ocr: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8 9h8M12 9v7"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="m21 16-5-5-8 8"/>',
  word: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="m9 11 1.2 6L12 13l1.8 4L15 11"/>',
  ppt: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9.5 17v-6h2.3a1.8 1.8 0 0 1 0 3.6H9.5"/>',
  excel: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="m9.5 11 5 6m0-6-5 6"/>',
  html: '<path d="m8.5 8-3.5 4 3.5 4M15.5 8l3.5 4-3.5 4M13.5 6l-3 12"/>',
  pdf2img: '<path d="M6 3h8l4 4v7H6z"/><path d="M14 3v4h4"/><rect x="3" y="14" width="18" height="7" rx="1.5"/><path d="m3 19 4-3 3 2 4-4 7 5"/>',
  pdf2word: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="m9 15 3 4 3-4m-3 0v7"/>',
  pdf2ppt: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><rect x="9" y="11" width="6" height="4" rx="1"/><path d="M12 15v3"/>',
  pdf2excel: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><rect x="9" y="11" width="6" height="7"/><path d="M9 14.5h6M12 11v7"/>',
  pdfa: '<path d="M12 3 4 6v6c0 4.5 3.4 7.6 8 9 4.6-1.4 8-4.5 8-9V6z"/><path d="m8.5 12 2 3 5-5"/>',
  text: '<path d="M5 6h14M5 10h14M5 14h10M5 18h7"/>',
  markdown: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M6 15V9l2.5 3L11 9v6M15 9v6m0 0-2-2m2 2 2-2"/>',
  rotate: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/>',
  pagenum: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M12 11v6m-2-4 2-2 2 2"/>',
  watermark: '<path d="M12 3s6 6.2 6 10.2A6 6 0 0 1 6 13.2C6 9.2 12 3 12 3z"/><path d="M9 13.5a3 3 0 0 0 3 3"/>',
  crop: '<path d="M6 2v16a2 2 0 0 0 2 2h14"/><path d="M2 6h16a2 2 0 0 1 2 2v14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="16" r="1.3"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/><circle cx="12" cy="16" r="1.3"/>',
  sign: '<path d="M3 17c3-1 4-8 6.5-8s1.5 6 4 6 2.5-4 4.5-4c1.4 0 1.8 1.8 3 2"/><path d="M3 21h18"/>',
  redact: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="7" y="10" width="10" height="4" fill="currentColor" stroke="none"/>',
  compare: '<rect x="3" y="4" width="7" height="16" rx="1"/><rect x="14" y="4" width="7" height="16" rx="1"/><path d="M12 8v2m0 4v2"/>',
  form: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="m8 8 1.5 1.5L12 7M8 14l1.5 1.5L12 13M14 8.5h3M14 14.5h3"/>',
  summarize: '<path d="M5 6h14M5 10h10M5 14h7M5 18h5"/><path d="m17 12 1 2.4 2.5.2-2 1.7.6 2.5-2.1-1.4-2.1 1.4.6-2.5-2-1.7 2.5-.2z"/>',
  translate: '<path d="M4 5h8M8 3v2m-3.5 9c2.5-.5 4.5-3.5 5.5-6M6 8c.5 3 2.5 5.5 6 6"/><path d="m13 20 4-9 4 9m-6.6-3h5.2"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/>',
};

export function iconSvg(name, cls = 'icon') {
  const p = P[name] || P.doc;
  return `<svg class="${cls}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}
export const ICON_NAMES = Object.keys(P);
