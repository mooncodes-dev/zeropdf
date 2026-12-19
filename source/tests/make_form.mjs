// Creates an AcroForm test PDF with text, checkbox, radio and dropdown fields.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib';

const dir = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(dir, 'fixtures', 'form.pdf');
const doc = await PDFDocument.create();
const page = doc.addPage([595.28, 841.89]);
const font = await doc.embedFont(StandardFonts.Helvetica);
page.drawText('ZeroPDF Form Test', { x: 56, y: 780, size: 20, font });
const form = doc.getForm();
const name = form.createTextField('fullName');
name.setText('Jane Doe');
name.addToPage(page, { x: 56, y: 700, width: 260, height: 24 });
const agree = form.createCheckBox('agree');
agree.addToPage(page, { x: 56, y: 650, width: 18, height: 18 });
const plan = form.createRadioGroup('plan');
plan.addOptionToPage('Basic', page, { x: 56, y: 600, width: 18, height: 18 });
plan.addOptionToPage('Pro', page, { x: 120, y: 600, width: 18, height: 18 });
const country = form.createDropdown('country');
country.addOptions(['KR', 'US', 'JP']);
country.select('KR');
country.addToPage(page, { x: 56, y: 540, width: 160, height: 24 });
const bytes = await doc.save();
fs.writeFileSync(out, bytes);
console.log('wrote', out, bytes.length);
