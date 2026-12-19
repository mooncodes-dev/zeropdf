import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const toolsDir = path.join(root, 'tools');
const toolInputs = {};
if (fs.existsSync(toolsDir)) {
  for (const id of fs.readdirSync(toolsDir)) {
    const p = path.join(toolsDir, id, 'index.html');
    if (fs.existsSync(p)) toolInputs[`tool-${id}`] = p;
  }
}

export default defineConfig({
  base: '/zeropdf/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 6000,
    rollupOptions: {
      input: { main: path.join(root, 'index.html'), ...toolInputs },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/pdfjs-dist')) return 'pdfjs';
          if (id.includes('@cantoo/pdf-lib') || id.includes('@pdf-lib')) return 'pdflib';
          if (id.includes('node_modules/tesseract.js')) return 'tesseract';
          if (id.includes('node_modules/xlsx')) return 'xlsx';
          if (id.includes('node_modules/pptxgenjs')) return 'pptxgenjs';
          if (id.includes('node_modules/docx')) return 'docx';
          if (id.includes('node_modules/html2canvas')) return 'html2canvas';
          if (id.includes('node_modules/mammoth')) return 'mammoth';
          if (id.includes('node_modules/jszip')) return 'jszip';
          return undefined;
        },
      },
    },
  },
  preview: { host: '127.0.0.1', port: 5180, strictPort: true },
  server: { host: '127.0.0.1', port: 5180 },
});
