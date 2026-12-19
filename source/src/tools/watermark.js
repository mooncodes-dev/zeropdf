import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, select, input, checkbox, el } from '../core/ui.js';
import { loadPdf, savePdf, bytesBlob, pickFont, hexColor, safeWidth, embedImageData, degrees } from '../core/pdf.js';
import { visualInfo as vinfo, toPdfPoint } from './place.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let typeSel, textIn, imgIn, textWrap, imgWrap, sizeIn, opacityIn, angleSel, tiledChk, colorIn;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      typeSel = select('type', [
        { value: 'text', label: en ? 'Text watermark' : '글자 워터마크' },
        { value: 'image', label: en ? 'Image watermark (logo)' : '이미지 워터마크 (로고)' },
      ], 'text');
      textIn = input({ type: 'text', value: en ? 'CONFIDENTIAL' : '대외비', placeholder: en ? 'Watermark text' : '워터마크 문구' });
      imgIn = input({ type: 'file', accept: 'image/png,image/jpeg,image/webp' });
      textWrap = field(en ? 'Watermark text' : '워터마크 문구', textIn);
      imgWrap = field(en ? 'Logo image (PNG/JPG)' : '로고 이미지 (PNG/JPG)', imgIn);
      sizeIn = input({ type: 'number', value: '48', min: '12', max: '200' });
      opacityIn = input({ type: 'range', min: '5', max: '100', value: '18' });
      angleSel = select('angle', [
        { value: '45', label: en ? 'Diagonal 45°' : '대각선 45°' },
        { value: '0', label: en ? 'Horizontal' : '가로' },
        { value: '315', label: en ? 'Diagonal -45°' : '대각선 -45°' },
        { value: '90', label: en ? 'Vertical' : '세로' },
      ], '45');
      tiledChk = checkbox(en ? 'Tile across the page' : '페이지 전체에 반복 배치', false);
      colorIn = input({ type: 'color', value: '#e11d48', class: 'input color-input' });
      const sync = () => { textWrap.hidden = typeSel.value !== 'text'; imgWrap.hidden = typeSel.value !== 'image'; };
      typeSel.addEventListener('change', sync); sync();
      const opOut = el('<span class="range-val">18%</span>');
      opacityIn.addEventListener('input', () => { opOut.textContent = opacityIn.value + '%'; });
      const opField = field(en ? 'Opacity' : '투명도', el('<div class="range-row"></div>'));
      opField.querySelector('.range-row').append(opacityIn, opOut);
      return {
        el: optionsGrid([
          field(en ? 'Watermark type' : '워터마크 종류', typeSel), textWrap, imgWrap,
          opField, field(en ? 'Size' : '크기 (글자 크기 또는 이미지 너비 %)', sizeIn),
          field(en ? 'Angle' : '각도', angleSel), field(en ? 'Color' : '색상', colorIn), tiledChk,
        ]),
        read: () => ({
          type: typeSel.value, text: textIn.value, img: imgIn.files[0] || null,
          size: Math.max(8, parseInt(sizeIn.value, 10) || 48),
          opacity: Math.max(0.05, Math.min(1, (parseInt(opacityIn.value, 10) || 18) / 100)),
          angle: parseInt(angleSel.value, 10), tiled: tiledChk.querySelector('input').checked, color: colorIn.value,
        }),
      };
    },
    async run(files, opts, api) {
      const f = files[0];
      const doc = await loadPdf(new Uint8Array(await f.arrayBuffer()));
      const pages = doc.getPages();
      if (opts.type === 'text' && !opts.text.trim()) throw new Error(en ? 'Enter watermark text.' : '워터마크 문구를 입력하세요.');
      if (opts.type === 'image' && !opts.img) throw new Error(en ? 'Choose a logo image.' : '로고 이미지를 선택하세요.');
      const font = opts.type === 'text' ? await pickFont(doc, opts.text) : null;
      let img = null;
      if (opts.type === 'image') {
        const bytes = new Uint8Array(await opts.img.arrayBuffer());
        img = await embedImageData(doc, { bytes, mime: opts.img.type });
      }
      const color = hexColor(opts.color);
      for (let i = 0; i < pages.length; i++) {
        api.progress(i / pages.length);
        const page = pages[i];
        const { vw, vh } = vinfo(page);
        if (opts.type === 'text') {
          const size = opts.size;
          const tw = safeWidth(opts.text, font, size);
          const rad = (opts.angle * Math.PI) / 180;
          if (opts.tiled) {
            const stepX = tw + size * 2.2;
            const stepY = size * 4.2;
            const diag = Math.hypot(vw, vh);
            let row = 0;
            for (let y = -diag; y < vh + diag; y += stepY, row++) {
              for (let x = -diag + (row % 2 ? stepX / 2 : 0); x < vw + diag; x += stepX) {
                drawRotText(page, opts.text, font, size, color, opts.opacity, x, y, rad, 1);
              }
            }
          } else {
            const cx = vw / 2, cy = vh / 2;
            drawRotText(page, opts.text, font, size, color, opts.opacity, cx, cy, rad, 0, tw);
          }
        } else {
          const baseW = (opts.size / 100) * vw * 4; // size 48 → ~192% too big; scale: size% of page width
          const w = Math.min(vw * 0.8, Math.max(30, (opts.size / 100) * vw * 2));
          const h = (img.height / img.width) * w;
          if (opts.tiled) {
            for (let y = 10; y < vh; y += h * 2.2) {
              for (let x = 10; x < vw; x += w * 1.7) {
                drawImageAt(page, img, x, y, w, h, opts.opacity, (opts.angle * Math.PI) / 180);
              }
            }
          } else {
            const x = (vw - w) / 2, y = (vh - h) / 2;
            drawImageAt(page, img, x, y, w, h, opts.opacity, 0);
          }
        }
      }
      doc.setProducer('ZeroPDF');
      const out = await savePdf(doc);
      return { items: [{ name: `${f.name.replace(/\.pdf$/i, '')}_watermark.pdf`, blob: bytesBlob(out) }] };
    },
  });
}

function drawRotText(page, text, font, size, color, opacity, cx, cy, rad, align, measuredW = 0) {
  // Place the center of the text at (cx, cy) with rotation rad (CCW in PDF space).
  const w = measuredW || safeWidth(text, font, size);
  const cos = Math.cos(rad), sin = Math.sin(rad);
  let sx, sy;
  if (align === 1) { sx = cx; sy = cy; }
  else { sx = cx - (cos * w) / 2 + sin * size * 0.3; sy = cy - (sin * w) / 2 - cos * size * 0.3; }
  const p = toPdfPoint(page, sx, sy);
  page.drawText(text, { x: p.x, y: p.y, size, font, color, opacity, rotate: degrees((rad * 180) / Math.PI) });
}

function drawImageAt(page, img, x, y, w, h, opacity, rad) {
  // Visual top-left placement approximated (rotation 0 for most pages).
  const p = toPdfPoint(page, x, y + h);
  page.drawImage(img, { x: p.x, y: p.y, width: w, height: h, opacity, rotate: degrees((rad * 180) / Math.PI) });
}
