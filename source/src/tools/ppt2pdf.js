import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, input, el, parseRanges } from '../core/ui.js';
import {
  PDFDocument, savePdf, bytesBlob, pickFont, hexColor, wrapText, safeWidth, embedImageData, rgb,
} from '../core/pdf.js';

const EMU_PER_PT = 12700;

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let pagesIn;
  runSimpleTool(host, ctx.tool, {
    accept: '.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation', multiple: false,
    buildOptions() {
      pagesIn = input({ type: 'text', placeholder: en ? 'Leave empty for all slides (e.g. 1-3, 5)' : '비워 두면 전체 (예: 1-3, 5)' });
      return { el: optionsGrid([field(en ? 'Slides' : '슬라이드 범위', pagesIn)]), read: () => ({ pages: pagesIn.value.trim() }) };
    },
    async run(files, opts, api) {
      const f = files[0];
      api.progress(0.05, en ? 'Unpacking presentation…' : '프레젠테이션 여는 중…');
      const JSZip = (await import('jszip')).default;
      let zip;
      try { zip = await JSZip.loadAsync(await f.arrayBuffer()); }
      catch { throw new Error(en ? 'This file is not a valid .pptx presentation.' : '올바른 .pptx 파일이 아닙니다.'); }
      const parser = new DOMParser();
      const readXml = async (path) => {
        const file = zip.file(path);
        if (!file) return null;
        const xml = await file.async('string');
        return parser.parseFromString(xml, 'application/xml');
      };
      const pres = await readXml('ppt/presentation.xml');
      if (!pres) throw new Error(en ? 'This file is not a valid .pptx presentation.' : '올바른 .pptx 파일이 아닙니다.');
      const sldSz = pres.getElementsByTagNameNS('*', 'sldSz')[0];
      const slideW = parseInt(sldSz?.getAttribute('cx') || '12192000', 10) / EMU_PER_PT;
      const slideH = parseInt(sldSz?.getAttribute('cy') || '6858000', 10) / EMU_PER_PT;
      const presRels = await parseRels(zip, 'ppt/_rels/presentation.xml.rels');
      const slidePaths = [];
      const sldIds = pres.getElementsByTagNameNS('*', 'sldId');
      for (const s of sldIds) {
        const rid = s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || s.getAttribute('r:id');
        const target = presRels[rid];
        if (target) slidePaths.push(resolvePath('ppt', target));
      }
      if (!slidePaths.length) throw new Error(en ? 'No slides found in this presentation.' : '슬라이드를 찾을 수 없습니다.');
      let chosen = slidePaths.map((_, i) => i + 1);
      if (opts.pages) {
        const p = parseRanges(opts.pages, slidePaths.length);
        if (p.err.length) throw new Error((en ? 'Invalid range: ' : '잘못된 범위: ') + p.err.join(', '));
        if (p.pages.length) chosen = p.pages;
      }
      const doc = await PDFDocument.create();
      for (let ci = 0; ci < chosen.length; ci++) {
        const slideNo = chosen[ci];
        api.progress(0.1 + (ci / chosen.length) * 0.85, `${en ? 'Slide' : '슬라이드'} ${slideNo} (${ci + 1}/${chosen.length})`);
        const slidePath = slidePaths[slideNo - 1];
        const xml = await readXml(slidePath);
        const page = doc.addPage([slideW, slideH]);
        if (!xml) continue;
        await renderSlide(doc, page, xml, slidePath, zip, readXml, slideW, slideH);
      }
      doc.setTitle(f.name.replace(/\.pptx$/i, ''));
      doc.setProducer('ZeroPDF');
      const bytes = await savePdf(doc);
      const extra = el(`<p class="result-note">${chosen.length} ${en ? 'slides → ' : '슬라이드 → '}${chosen.length} ${en ? 'pages' : '페이지'} · ${Math.round(slideW)}×${Math.round(slideH)}pt</p>`);
      return { items: [{ name: `${f.name.replace(/\.pptx$/i, '')}.pdf`, blob: bytesBlob(bytes) }], extra };
    },
  });
}

async function parseRels(zip, relsPath) {
  const file = zip.file(relsPath);
  if (!file) return {};
  const xml = await file.async('string');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const map = {};
  for (const r of doc.getElementsByTagName('Relationship')) {
    map[r.getAttribute('Id')] = r.getAttribute('Target');
  }
  return map;
}

function resolvePath(baseDir, target) {
  if (!target) return '';
  if (target.startsWith('/')) return target.slice(1);
  const parts = (baseDir + '/' + target).split('/');
  const out = [];
  for (const p of parts) {
    if (!p || p === '.') continue;
    if (p === '..') out.pop(); else out.push(p);
  }
  return out.join('/');
}

function emuPt(v) { return (parseInt(v || '0', 10) || 0) / EMU_PER_PT; }

function getXfrm(el) {
  const xf = el.getElementsByTagNameNS('*', 'xfrm')[0];
  if (!xf) return null;
  const off = xf.getElementsByTagNameNS('*', 'off')[0];
  const ext = xf.getElementsByTagNameNS('*', 'ext')[0];
  if (!off || !ext) return null;
  return { x: emuPt(off.getAttribute('x')), y: emuPt(off.getAttribute('y')), w: emuPt(ext.getAttribute('cx')), h: emuPt(ext.getAttribute('cy')) };
}

async function renderSlide(doc, page, xml, slidePath, zip, readXml, slideW, slideH) {
  // background color
  const bg = xml.getElementsByTagNameNS('*', 'bg')[0];
  if (bg) {
    const clr = bg.getElementsByTagNameNS('*', 'srgbClr')[0];
    const hex = clr ? clr.getAttribute('val') : null;
    if (hex) page.drawRectangle({ x: 0, y: 0, width: slideW, height: slideH, color: hexColor('#' + hex) });
  }
  const slideDir = slidePath.replace(/\/[^/]+$/, '');
  const rels = await parseRels(zip, `${slideDir}/_rels/${slidePath.split('/').pop()}.rels`);
  const spTree = xml.getElementsByTagNameNS('*', 'spTree')[0];
  if (!spTree) return;
  const transform = { ox: 0, oy: 0, sx: 1, sy: 1 };
  for (const node of Array.from(spTree.children)) {
    const ln = node.localName;
    if (ln === 'sp') await renderShape(doc, page, node, transform, slideW, slideH, null, rels, zip, readXml, slideDir);
    else if (ln === 'pic') await renderPicture(doc, page, node, transform, slideW, slideH, rels, zip, slideDir);
    else if (ln === 'grpSp') await renderGroup(doc, page, node, transform, slideW, slideH, rels, zip, readXml, slideDir);
    else if (ln === 'graphicFrame') await renderTable(doc, page, node, transform, slideW, slideH);
  }
}

async function renderGroup(doc, page, node, tr, slideW, slideH, rels, zip, readXml, slideDir) {
  const gxf = node.getElementsByTagNameNS('*', 'grpSpPr')[0]?.getElementsByTagNameNS('*', 'xfrm')[0];
  let next = { ...tr };
  if (gxf) {
    const off = gxf.getElementsByTagNameNS('*', 'off')[0];
    const ext = gxf.getElementsByTagNameNS('*', 'ext')[0];
    const chOff = gxf.getElementsByTagNameNS('*', 'chOff')[0];
    const chExt = gxf.getElementsByTagNameNS('*', 'chExt')[0];
    if (off && ext && chOff && chExt) {
      const gx = emuPt(off.getAttribute('x')), gy = emuPt(off.getAttribute('y'));
      const gw = emuPt(ext.getAttribute('cx')), gh = emuPt(ext.getAttribute('cy'));
      const cx = emuPt(chOff.getAttribute('x')), cy = emuPt(chOff.getAttribute('y'));
      const cw = emuPt(chExt.getAttribute('cx')) || 1, ch = emuPt(chExt.getAttribute('cy')) || 1;
      const sx = (gw / cw) * tr.sx, sy = (gh / ch) * tr.sy;
      next = {
        ox: tr.ox + tr.sx * (gx - cx * (gw / cw)),
        oy: tr.oy + tr.sy * (gy - cy * (gh / ch)),
        sx, sy,
      };
    }
  }
  for (const child of Array.from(node.children)) {
    const ln = child.localName;
    if (ln === 'sp') await renderShape(doc, page, child, next, slideW, slideH, null, rels, zip, readXml, slideDir);
    else if (ln === 'pic') await renderPicture(doc, page, child, next, slideW, slideH, rels, zip, slideDir);
    else if (ln === 'grpSp') await renderGroup(doc, page, child, next, slideW, slideH, rels, zip, readXml, slideDir);
    else if (ln === 'graphicFrame') await renderTable(doc, page, child, next, slideW, slideH);
  }
}

function applyTr(box, tr) {
  if (!box) return null;
  return { x: tr.ox + box.x * tr.sx, y: tr.oy + box.y * tr.sy, w: box.w * tr.sx, h: box.h * tr.sy };
}

function shapeFillHex(shape) {
  const spPr = shape.getElementsByTagNameNS('*', 'spPr')[0];
  if (!spPr) return null;
  for (const child of Array.from(spPr.children)) {
    if (child.localName === 'solidFill') {
      const srgb = child.getElementsByTagNameNS('*', 'srgbClr')[0];
      if (srgb) return '#' + srgb.getAttribute('val');
      const scheme = child.getElementsByTagNameNS('*', 'schemeClr')[0];
      if (scheme) return schemeColor(scheme.getAttribute('val'));
    }
  }
  return null;
}

function schemeColor(v) {
  switch (v) {
    case 'tx1': case 'dk1': return '#000000';
    case 'bg1': case 'lt1': return '#FFFFFF';
    case 'accent1': return '#4472C4';
    case 'accent2': return '#ED7D31';
    case 'accent3': return '#A5A5A5';
    case 'accent4': return '#FFC000';
    case 'accent5': return '#5B9BD5';
    case 'accent6': return '#70AD47';
    default: return '#333333';
  }
}

async function renderShape(doc, page, shape, tr, slideW, slideH, inherited, rels, zip, readXml, slideDir) {
  const ph = shape.getElementsByTagNameNS('*', 'ph')[0];
  const phType = ph ? (ph.getAttribute('type') || 'body') : null;
  let box = applyTr(getXfrm(shape), tr);
  if (!box && ph) box = placeholderBox(phType, slideW, slideH);
  if (!box || box.w <= 0 || box.h <= 0) return;
  const spPr = shape.getElementsByTagNameNS('*', 'spPr')[0];
  const geom = spPr?.getElementsByTagNameNS('*', 'prstGeom')[0]?.getAttribute('prst');
  const fill = shapeFillHex(shape);
  const x = box.x, yTop = slideH - box.y - box.h;
  if (fill && geom && geom !== 'line' && !['straightConnector1', 'line'].includes(geom)) {
    page.drawRectangle({ x, y: yTop, width: box.w, height: box.h, color: hexColor(fill) });
  }
  const tx = shape.getElementsByTagNameNS('*', 'txBody')[0];
  if (!tx) return;
  const paras = Array.from(tx.getElementsByTagNameNS('*', 'p'));
  const bodyPr = tx.getElementsByTagNameNS('*', 'bodyPr')[0];
  const lIns = emuPt(bodyPr?.getAttribute('lIns') || '91440');
  const tIns = emuPt(bodyPr?.getAttribute('tIns') || '45720');
  let cursorY = box.y + tIns;
  const defSize = phType === 'ctrTitle' ? Math.min(54, slideH * 0.09) : phType === 'title' ? Math.min(40, slideH * 0.07) : phType === 'subTitle' ? Math.min(26, slideH * 0.055) : 18;
  const centerV = phType === 'ctrTitle' || phType === 'subTitle';
  for (const p of paras) {
    const pPr = p.getElementsByTagNameNS('*', 'pPr')[0];
    const algn = pPr?.getAttribute('algn') || (centerV ? 'ctr' : 'l');
    const runs = Array.from(p.getElementsByTagNameNS('*', 'r'));
    let text = '';
    let size = defSize, color = '#111827', bold = false;
    for (const r of runs) {
      const tEl = r.getElementsByTagNameNS('*', 't')[0];
      if (tEl) text += tEl.textContent || '';
      const rPr = r.getElementsByTagNameNS('*', 'rPr')[0];
      if (rPr && !text.trim() === false) {
        const sz = rPr.getAttribute('sz');
        if (sz) size = parseInt(sz, 10) / 100;
        if (rPr.getAttribute('b') === '1') bold = true;
        const srgb = rPr.getElementsByTagNameNS('*', 'srgbClr')[0];
        if (srgb) color = '#' + srgb.getAttribute('val');
        else {
          const scheme = rPr.getElementsByTagNameNS('*', 'schemeClr')[0];
          if (scheme) color = schemeColor(scheme.getAttribute('val'));
        }
      }
    }
    if (!text.trim()) { cursorY += size * 1.2 * 0.6; continue; }
    if (centerV && cursorY === box.y + tIns) cursorY = box.y + Math.max(0, (box.h - size * 1.25) / 2);
    const maxW = Math.max(10, box.w - 2 * lIns);
    const font = await pickFont(doc, text, { bold: false });
    const lines = wrapText(text, font, size, maxW);
    for (const ln of lines) {
      if (cursorY + size > slideH + 40) break;
      let lx = box.x + lIns;
      if (algn === 'ctr') lx = box.x + (box.w - ln.width) / 2;
      else if (algn === 'r') lx = box.x + box.w - lIns - ln.width;
      page.drawText(ln.text, { x: lx, y: slideH - cursorY - size, size, font, color: hexColor(color) });
      cursorY += size * 1.25;
    }
  }
}

function placeholderBox(type, slideW, slideH) {
  switch (type) {
    case 'ctrTitle': return { x: slideW * 0.08, y: slideH * 0.27, w: slideW * 0.84, h: slideH * 0.24 };
    case 'title': return { x: slideW * 0.06, y: slideH * 0.05, w: slideW * 0.88, h: slideH * 0.16 };
    case 'subTitle': return { x: slideW * 0.14, y: slideH * 0.55, w: slideW * 0.72, h: slideH * 0.18 };
    default: return { x: slideW * 0.07, y: slideH * 0.24, w: slideW * 0.86, h: slideH * 0.62 };
  }
}

async function renderPicture(doc, page, pic, tr, slideW, slideH, rels, zip, slideDir) {
  const box = applyTr(getXfrm(pic), tr);
  if (!box || box.w <= 0 || box.h <= 0) return;
  const blip = pic.getElementsByTagNameNS('*', 'blip')[0];
  const rid = blip?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed') || blip?.getAttribute('r:embed');
  const target = rels[rid];
  if (!target) return;
  const mediaPath = resolvePath(slideDir, target);
  const file = zip.file(mediaPath);
  if (!file) return;
  const bytes = await file.async('uint8array');
  const mime = /\.png$/i.test(mediaPath) ? 'image/png' : /\.gif$/i.test(mediaPath) ? 'image/gif' : /\.(bmp)$/i.test(mediaPath) ? 'image/bmp' : 'image/jpeg';
  try {
    const img = await embedImageData(doc, { bytes, mime });
    const yTop = slideH - box.y - box.h;
    // contain within box
    const scale = Math.min(box.w / img.width, box.h / img.height);
    const dw = img.width * scale, dh = img.height * scale;
    page.drawImage(img, { x: box.x + (box.w - dw) / 2, y: yTop + (box.h - dh) / 2, width: dw, height: dh });
  } catch { /* skip unsupported media (emf/wmf) */ }
}

async function renderTable(doc, page, frame, tr, slideW, slideH) {
  const tbl = frame.getElementsByTagNameNS('*', 'tbl')[0];
  if (!tbl) return;
  const box = applyTr(getXfrm(frame), tr);
  const gridCols = Array.from(tbl.getElementsByTagNameNS('*', 'gridCol')).map((c) => emuPt(c.getAttribute('w')) * tr.sx);
  const rows = Array.from(tbl.getElementsByTagNameNS('*', 'tr'));
  if (!gridCols.length || !rows.length) return;
  const scaleX = box ? box.w / gridCols.reduce((a, b) => a + b, 0) : tr.sx;
  const colW = gridCols.map((w) => w * scaleX);
  const x0 = box ? box.x : 40;
  let y = box ? box.y : 40;
  const font = await pickFont(doc, '가', { bold: false });
  for (const row of rows) {
    const trEl = row;
    const rowH = emuPt(trEl.getAttribute('h')) * tr.sy || 22;
    const cells = Array.from(row.children).filter((c) => c.localName === 'tc');
    let x = x0;
    for (let ci = 0; ci < cells.length; ci++) {
      const c = cells[ci];
      const span = parseInt(c.getAttribute('gridSpan') || '1', 10) || 1;
      const w = colW.slice(ci, ci + span).reduce((a, b) => a + b, 0) || colW[ci] || 80;
      const text = Array.from(c.getElementsByTagNameNS('*', 'p')).map((p) => Array.from(p.getElementsByTagNameNS('*', 't')).map((t) => t.textContent).join('')).join('\n').trim();
      page.drawRectangle({ x, y: slideH - y - rowH, width: w, height: rowH, borderColor: rgb(0.6, 0.65, 0.7), borderWidth: 0.5 });
      if (text) {
        const size = 10;
        const lines = wrapText(text, font, size, Math.max(8, w - 6));
        let ty = y + 3;
        for (const ln of lines.slice(0, 4)) {
          page.drawText(ln.text, { x: x + 3, y: slideH - ty - size, size, font, color: hexColor('#111827') });
          ty += size * 1.2;
        }
      }
      x += w;
    }
    y += rowH;
    if (y > slideH) break;
  }
}
