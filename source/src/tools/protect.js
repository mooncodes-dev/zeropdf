import { t } from '../core/i18n.js';
import { runSimpleTool, optionsGrid } from '../core/tool-ui.js';
import { field, input, checkbox, el } from '../core/ui.js';
import { loadPdf, savePdf, bytesBlob } from '../core/pdf.js';

export function mount(host, ctx) {
  const en = ctx.lang === 'en';
  let pwIn, pw2In, printChk, copyChk, editChk;
  runSimpleTool(host, ctx.tool, {
    accept: '.pdf,application/pdf', multiple: false,
    buildOptions() {
      pwIn = input({ type: 'password', placeholder: en ? 'Password to open the PDF' : 'PDF를 열 때 필요한 암호', autocomplete: 'new-password' });
      pw2In = input({ type: 'password', placeholder: en ? 'Repeat the password' : '암호 한 번 더', autocomplete: 'new-password' });
      printChk = checkbox(en ? 'Allow printing' : '인쇄 허용', true);
      copyChk = checkbox(en ? 'Allow copying text' : '텍스트 복사 허용', false);
      editChk = checkbox(en ? 'Allow editing & annotating' : '편집·주석 허용', false);
      return {
        el: optionsGrid([field(en ? 'Open password' : '열기 암호', pwIn), field(en ? 'Confirm password' : '암호 확인', pw2In), printChk, copyChk, editChk]),
        read: () => ({
          pw: pwIn.value, pw2: pw2In.value,
          print: printChk.querySelector('input').checked,
          copy: copyChk.querySelector('input').checked,
          edit: editChk.querySelector('input').checked,
        }),
        reset: () => { pwIn.value = ''; pw2In.value = ''; },
      };
    },
    async run(files, opts, api) {
      if (!opts.pw) throw new Error(en ? 'Enter a password.' : '암호를 입력하세요.');
      if (opts.pw !== opts.pw2) throw new Error(en ? 'Passwords do not match.' : '암호가 서로 다릅니다.');
      if (opts.pw.length > 128) throw new Error(en ? 'Password is too long.' : '암호가 너무 깁니다.');
      const f = files[0];
      api.progress(0.3, en ? 'Reading PDF…' : 'PDF 읽는 중…');
      const doc = await loadPdf(new Uint8Array(await f.arrayBuffer()));
      api.progress(0.6, en ? 'Encrypting (AES-256)…' : 'AES-256 암호화 중…');
      const owner = crypto.getRandomValues(new Uint8Array(16));
      const ownerPw = Array.from(owner).map((b) => b.toString(16).padStart(2, '0')).join('');
      doc.encrypt({
        userPassword: opts.pw,
        ownerPassword: ownerPw,
        permissions: {
          printing: opts.print ? 'highResolution' : false,
          copying: opts.copy,
          modifying: opts.edit,
          annotating: opts.edit,
          fillingForms: opts.edit,
          documentAssembly: opts.edit,
          contentAccessibility: true,
        },
      });
      doc.setProducer('ZeroPDF');
      const out = await savePdf(doc);
      return {
        items: [{ name: `${f.name.replace(/\.pdf$/i, '')}_protected.pdf`, blob: bytesBlob(out) }],
        extra: note(en ? 'Encrypted with AES-256. Remember the password — it cannot be recovered.' : 'AES-256으로 암호화했습니다. 암호는 어디에도 저장되지 않으니 꼭 기억해 두세요.'),
      };
    },
  });
}

function note(text) {
  const p = document.createElement('p'); p.className = 'result-note'; p.textContent = text; return p;
}
