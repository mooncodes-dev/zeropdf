// ZeroPDF tool catalog — single source for the home grid, tool pages, SEO metadata and i18n.
export const SITE = {
  name: 'ZeroPDF',
  url: 'https://mooncodes-dev.github.io/zeropdf/',
  repo: 'https://github.com/mooncodes-dev/zeropdf',
};

export const CATEGORIES = [
  { id: 'organize', ko: '문서 정리', en: 'Organize PDF', descKo: '합치고, 나누고, 순서를 바꾸는 도구', descEn: 'Merge, split, remove and organize pages' },
  { id: 'optimize', ko: 'PDF 최적화', en: 'Optimize PDF', descKo: '용량 줄이기, 복구, 문자 인식', descEn: 'Compress, repair and OCR' },
  { id: 'to-pdf', ko: 'PDF로 변환', en: 'Convert to PDF', descKo: '이미지·문서 파일을 PDF로', descEn: 'Convert images and documents to PDF' },
  { id: 'from-pdf', ko: 'PDF에서 변환', en: 'Convert from PDF', descKo: 'PDF를 이미지·문서·마크다운으로', descEn: 'Convert PDF to images, Office files and Markdown' },
  { id: 'edit', ko: 'PDF 편집', en: 'Edit PDF', descKo: '회전, 번호, 워터마크, 자르기, 글자·이미지', descEn: 'Rotate, number, watermark, crop and edit' },
  { id: 'security', ko: 'PDF 보안', en: 'PDF Security', descKo: '암호 설정·해제, 서명, 검열, 비교, 양식', descEn: 'Protect, unlock, sign, redact, compare and forms' },
  { id: 'ai', ko: '분석·AI', en: 'Analyze & AI', descKo: '기기 안에서 요약하고 번역하기', descEn: 'Summarize and translate inside your browser' },
];

export const TOOLS = [
  // ───────────────────────── Organize ─────────────────────────
  {
    id: 'merge-pdf', cat: 'organize', icon: 'merge', accept: '.pdf,application/pdf', multiple: true, minFiles: 2,
    ko: {
      name: 'PDF 합치기', tagline: '여러 PDF를 순서대로 하나로 합칩니다',
      desc: '여러 개의 PDF 파일을 원하는 순서로 하나의 PDF로 합칩니다. 파일은 브라우저 안에서만 처리되고 서버로 전송되지 않습니다.',
      steps: ['합칠 PDF 파일을 여러 개 선택합니다', '아래 목록에서 드래그하거나 화살표로 순서를 바꿉니다', '“PDF 합치기”를 누르고 결과를 내려받습니다'],
      faq: [
        { q: 'PDF를 몇 개까지 합칠 수 있나요?', a: '정해진 개수 제한은 없습니다. 다만 기기 메모리 범위 안에서 처리되므로 수십~수백 페이지 규모까지 빠르게 합쳐집니다.' },
        { q: '합친 순서는 어떻게 정하나요?', a: '파일을 고른 뒤 목록에서 위아래로 끌거나 ↑ ↓ 버튼으로 순서를 바꿀 수 있습니다. 순서는 결과 파일의 페이지 순서가 됩니다.' },
      ],
    },
    en: {
      name: 'Merge PDF', tagline: 'Combine several PDFs into one, in your order',
      desc: 'Combine multiple PDF files into a single PDF in the order you choose. Everything runs inside your browser and no file is uploaded.',
      steps: ['Select two or more PDF files', 'Reorder them by dragging or with the arrow buttons', 'Click “Merge PDF” and download the result'],
      faq: [
        { q: 'How many files can I merge?', a: 'There is no fixed limit. Processing is bounded only by your device memory, so hundreds of pages work smoothly.' },
        { q: 'How do I change the order?', a: 'After selecting files, drag them up or down, or use the ↑ ↓ buttons. The list order becomes the page order of the result.' },
      ],
    },
  },
  {
    id: 'split-pdf', cat: 'organize', icon: 'split', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 분할', tagline: '페이지 범위별로 PDF를 나눕니다',
      desc: 'PDF를 페이지 범위마다 따로 나누거나, N페이지 간격으로 자르거나, 한 번에 모든 페이지를 낱장 PDF로 분리합니다.',
      steps: ['나눌 PDF를 선택합니다', '범위(예: 1-3, 4-8) 또는 균등 분할을 고릅니다', '“PDF 분할”을 눌러 ZIP 또는 낱장 파일을 받습니다'],
      faq: [
        { q: '여러 범위로 한 번에 나눌 수 있나요?', a: '네. “1-3, 4-8, 9-12”나 “1,3,5-7”처럼 쉼표로 여러 범위를 적으면 범위별 PDF가 각각 만들어지고 ZIP으로 내려받습니다.' },
        { q: '페이지를 균등하게 나누려면?', a: '분할 방식을 “N페이지마다”로 바꾸고 숫자를 넣으면 앞에서부터 같은 페이지 수로 잘립니다.' },
      ],
    },
    en: {
      name: 'Split PDF', tagline: 'Split a PDF by page ranges',
      desc: 'Split a PDF into separate files by page range, cut it every N pages, or burst every page into its own PDF.',
      steps: ['Choose the PDF to split', 'Pick page ranges (e.g. 1-3, 4-8) or an even split', 'Click “Split PDF” and download a ZIP or single files'],
      faq: [
        { q: 'Can I split into several ranges at once?', a: 'Yes. Enter ranges separated by commas like “1-3, 4-8, 9-12” and each range becomes its own PDF inside a ZIP.' },
        { q: 'How do I split evenly?', a: 'Switch the mode to “Every N pages” and enter a number to cut from the start in equal chunks.' },
      ],
    },
  },
  {
    id: 'extract-pages', cat: 'organize', icon: 'extract', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: '페이지 추출', tagline: '고른 페이지만 뽑아 새 PDF로 만듭니다',
      desc: 'PDF 미리보기에서 원하는 페이지만 골라 새로운 PDF로 추출합니다. 추출한 페이지의 순서도 바꿀 수 있습니다.',
      steps: ['PDF를 선택하면 전체 페이지가 보입니다', '남길 페이지를 누르고 필요하면 순서를 정리합니다', '“페이지 추출”을 눌러 새 PDF를 받습니다'],
      faq: [
        { q: '페이지 선택이 빠른 방법이 있나요?', a: '“범위로 선택” 칸에 “1-3, 7, 10-12”처럼 입력하면 한 번에 선택됩니다. 전체 선택·전체 해제 버튼도 있습니다.' },
        { q: '추출한 페이지 순서를 바꿀 수 있나요?', a: '네. 선택한 순서대로 새 PDF가 만들어지며, 아래 “추출 순서” 목록에서 ↑ ↓ 로 조정할 수 있습니다.' },
      ],
    },
    en: {
      name: 'Extract Pages', tagline: 'Pull selected pages into a new PDF',
      desc: 'Pick only the pages you need from a PDF preview and save them as a new document, in any order you like.',
      steps: ['Choose a PDF to see all page thumbnails', 'Select the pages to keep and arrange their order', 'Click “Extract pages” and download the new PDF'],
      faq: [
        { q: 'Is there a fast way to select pages?', a: 'Type ranges into the “Select by range” box such as “1-3, 7, 10-12” to select them at once. Select-all and clear buttons are included.' },
        { q: 'Can I change the order of extracted pages?', a: 'Yes. Pages are written in the order you selected and you can reorder them in the “Output order” list.' },
      ],
    },
  },
  {
    id: 'remove-pages', cat: 'organize', icon: 'remove', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: '페이지 제거', tagline: '필요 없는 페이지만 골라 지웁니다',
      desc: 'PDF 페이지 썸네일을 보고 삭제할 페이지를 고른 뒤, 나머지만 남은 새 PDF를 만듭니다.',
      steps: ['PDF를 선택해 썸네일을 확인합니다', '지울 페이지를 클릭하거나 범위로 입력합니다', '“페이지 제거”를 누르고 새 PDF를 받습니다'],
      faq: [
        { q: '실수로 지웠으면 되돌릴 수 있나요?', a: '원본 파일은 바뀌지 않습니다. 선택을 해제하거나 원본으로 다시 시작하면 언제든 되돌릴 수 있습니다.' },
        { q: '모든 페이지를 지우면 어떻게 되나요?', a: '최소 한 페이지는 남아야 결과 PDF를 만들 수 있으므로, 전부 선택하면 안내가 표시됩니다.' },
      ],
    },
    en: {
      name: 'Remove Pages', tagline: 'Delete the pages you do not need',
      desc: 'Preview every page, mark the ones to delete and save a new PDF with only the remaining pages.',
      steps: ['Choose a PDF to load its page thumbnails', 'Click the pages to delete or type a range', 'Click “Remove pages” and download the new PDF'],
      faq: [
        { q: 'Can I undo a deletion?', a: 'Your original file is never modified. Deselect the page or start over with the original to undo.' },
        { q: 'What if I select every page?', a: 'At least one page must remain, so ZeroPDF warns you instead of producing an empty file.' },
      ],
    },
  },
  {
    id: 'organize-pdf', cat: 'organize', icon: 'organize', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 구성', tagline: '페이지 순서를 바꾸고 회전·삭제합니다',
      desc: 'PDF 페이지를 한눈에 보고 끌어서 순서를 바꾸고, 회전하거나 삭제해서 문서 구성을 다시 잡습니다.',
      steps: ['PDF를 선택하면 페이지가 격자로 보입니다', '끌어서 순서 변경, 회전·삭제 버튼으로 편집합니다', '“새 PDF 저장”을 눌러 결과를 받습니다'],
      faq: [
        { q: '여러 페이지를 한꺼번에 옮길 수 있나요?', a: '페이지를 끌어 원하는 자리에 놓으면 그 자리로 이동합니다. “전체 회전”, “역순”, “짝수·홀수 페이지 선택” 같은 일괄 버튼도 있습니다.' },
        { q: '회전을 되돌리려면?', a: '회전 버튼을 여러 번 누르면 90도 단위로 계속 돌아가며 제자리로 돌아갑니다.' },
      ],
    },
    en: {
      name: 'Organize PDF', tagline: 'Reorder, rotate and delete pages visually',
      desc: 'See every page as a thumbnail, drag to reorder, rotate or remove pages and save the reorganized document.',
      steps: ['Choose a PDF to see the page grid', 'Drag to reorder and use rotate or delete buttons', 'Click “Save new PDF” to download'],
      faq: [
        { q: 'Can I rotate or reverse many pages at once?', a: 'Use the bulk buttons: rotate all, reverse order, or select odd/even pages.' },
        { q: 'How do I undo a rotation?', a: 'Each click rotates 90°; four clicks bring the page back to its original orientation.' },
      ],
    },
  },
  {
    id: 'scan-pdf', cat: 'organize', icon: 'scan', accept: 'image/*', multiple: true, capture: true,
    ko: {
      name: 'PDF로 스캔', tagline: '카메라로 찍거나 사진을 골라 스캔 PDF로',
      desc: '휴대폰 카메라로 문서를 연속 촬영하거나 사진을 골라 보정(컬러·회색·흑백)하고, 펼친 책 좌우 분리까지 해서 스캔 PDF로 만듭니다.',
      steps: ['카메라로 촬영하거나 문서 사진을 선택합니다', '자동 보정·회색·흑백 필터와 책 좌우 분리를 고릅니다', '“PDF로 저장”을 눌러 스캔 문서를 받습니다'],
      faq: [
        { q: '카메라가 없는 기기에서도 쓰나요?', a: '네. “사진 선택”으로 앨범·파일에서 이미지를 고르면 카메라 없이도 보정과 PDF 저장을 똑같이 할 수 있습니다.' },
        { q: '펼친 책 좌우 분리는 어떻게 동작하나요?', a: '책 모드에서 좌우 분리를 켜면 페이지 한가운데의 접힘 부분을 기준으로 왼쪽·오른쪽을 각각 별도 페이지로 나눕니다. 자동 감지가 어긋나면 “가운데 분할”을 선택하면 됩니다.' },
      ],
    },
    en: {
      name: 'Scan to PDF', tagline: 'Capture with the camera or pick photos and enhance them',
      desc: 'Shoot documents with your phone camera or pick photos, enhance them (color, grayscale, black & white), split book spreads and save as a scanned PDF.',
      steps: ['Take photos with the camera or pick document images', 'Choose auto enhance, grayscale or B&W, and book split', 'Click “Save as PDF” to download the scan'],
      faq: [
        { q: 'Does it work without a camera?', a: 'Yes. Use “Choose photos” to pick images from your gallery or files; enhancement and PDF export work the same.' },
        { q: 'How does book spread split work?', a: 'In book mode, a spread photo is split at the center fold into left and right pages. If auto detection is off, “Split at center” always works.' },
      ],
    },
  },

  // ───────────────────────── Optimize ─────────────────────────
  {
    id: 'compress-pdf', cat: 'optimize', icon: 'compress', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 압축', tagline: '해상도·품질을 골라 용량을 줄입니다',
      desc: 'PDF 각 페이지를 선택한 해상도와 품질로 다시 그려 파일 용량을 줄입니다. 압축 전후 크기를 바로 비교해 보여줍니다.',
      steps: ['압축할 PDF를 선택합니다', '품질(낮음·권장·강력·사용자 지정)을 고릅니다', '“PDF 압축”을 누르고 줄어든 파일을 받습니다'],
      faq: [
        { q: '압축하면 글자를 복사할 수 없나요?', a: '페이지를 이미지로 다시 그리는 방식이라 글자 선택·검색은 사라집니다. 글자를 그대로 유지해야 하면 압축 대신 원본을 그대로 쓰는 것이 좋습니다.' },
        { q: '얼마나 줄어드나요?', a: '스캔 문서나 사진이 많은 PDF는 크게 줄고, 이미지가 거의 없는 텍스트 PDF는 줄어드는 폭이 작습니다. 원본보다 커지면 원본을 그대로 돌려드립니다.' },
      ],
    },
    en: {
      name: 'Compress PDF', tagline: 'Shrink PDF size by choosing quality',
      desc: 'Re-render each PDF page at the resolution and quality you pick to reduce file size, with a before/after size comparison.',
      steps: ['Select the PDF to compress', 'Choose a quality preset (low, recommended, strong, custom)', 'Click “Compress PDF” and download the smaller file'],
      faq: [
        { q: 'Will text still be selectable after compression?', a: 'Pages are re-rendered as images, so text selection and search are removed. If you need selectable text, keep the original.' },
        { q: 'How much smaller will it get?', a: 'Scanned or image-heavy PDFs shrink a lot; mostly-text PDFs shrink less. If the result is larger than the original, ZeroPDF returns the original.' },
      ],
    },
  },
  {
    id: 'repair-pdf', cat: 'optimize', icon: 'repair', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 복구', tagline: '열리지 않던 PDF에서 페이지를 되살립니다',
      desc: '손상된 PDF를 열어 읽을 수 있는 페이지를 최대한 살려 새 PDF로 다시 만듭니다. 구조 오류가 있으면 페이지를 복구하고, 열 수 없으면 오류를 안내합니다.',
      steps: ['복구할 PDF를 선택합니다', '“PDF 복구”를 누르면 읽을 수 있는 페이지를 복구합니다', '복구된 PDF를 내려받습니다'],
      faq: [
        { q: '어떤 손상을 고치나요?', a: 'PDF 교차 참조(xref)나 꼬리 정보가 깨져 뷰어에서 열리지 않는 파일을 다시 읽어 새 구조로 저장합니다. 내용 자체가 잘린 페이지는 복구되지 않을 수 있습니다.' },
        { q: '암호가 걸린 PDF도 복구되나요?', a: '암호가 걸린 파일은 “PDF 잠금 해제” 도구를 먼저 사용하세요. 복구 도구는 암호 없이 열 수 있는 손상 파일을 대상으로 합니다.' },
      ],
    },
    en: {
      name: 'Repair PDF', tagline: 'Recover pages from a damaged PDF',
      desc: 'Read a damaged PDF, salvage every recoverable page and rebuild a clean document. Broken cross-reference data is rebuilt; unreadable files are reported clearly.',
      steps: ['Select the damaged PDF', 'Click “Repair PDF” to recover readable pages', 'Download the repaired PDF'],
      faq: [
        { q: 'What kind of damage is repaired?', a: 'Files that no longer open because of a broken cross-reference (xref) table or trailer are re-read and saved with a fresh structure. Truncated page content may not be recoverable.' },
        { q: 'What about password-protected files?', a: 'Use “Unlock PDF” first. Repair targets encrypted-free files that fail to open.' },
      ],
    },
  },
  {
    id: 'ocr-pdf', cat: 'optimize', icon: 'ocr', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'OCR PDF', tagline: '이미지 PDF에서 한국어·영어 글자를 인식합니다',
      desc: '스캔한 PDF나 이미지 PDF의 페이지를 기기에서 문자 인식(OCR)해 텍스트를 뽑고, 글자를 선택할 수 있는 검색 가능한 PDF와 TXT를 만듭니다.',
      steps: ['PDF를 선택하고 인식 언어를 고릅니다', '“OCR 시작”을 누르고 페이지별 인식 진행을 지켜봅니다', '검색 가능한 PDF와 텍스트 파일을 내려받습니다'],
      faq: [
        { q: '어떤 언어를 인식하나요?', a: '한국어, 영어, 한국어+영어를 지원합니다. 언어 데이터는 필요한 순간에만 내려받으며 문서 내용은 외부로 전송되지 않습니다.' },
        { q: '검색 가능한 PDF란 무엇인가요?', a: '원본 페이지 그림 위에 보이지 않는 글자 층을 올려, 겉모습은 그대로면서 Ctrl+F 검색과 복사가 되는 PDF입니다.' },
      ],
    },
    en: {
      name: 'OCR PDF', tagline: 'Recognize Korean & English text in scanned PDFs',
      desc: 'Run OCR on scanned or image PDFs right on your device to extract text and build a searchable PDF plus a TXT file.',
      steps: ['Select a PDF and choose the OCR language', 'Click “Start OCR” and watch per-page progress', 'Download the searchable PDF and text file'],
      faq: [
        { q: 'Which languages are supported?', a: 'Korean, English, and Korean+English. Language data is fetched on demand and your document never leaves the device.' },
        { q: 'What is a searchable PDF?', a: 'An invisible text layer is placed over the original page image, so the page looks the same while Ctrl+F search and copy work.' },
      ],
    },
  },

  // ───────────────────────── To PDF ─────────────────────────
  {
    id: 'jpg-to-pdf', cat: 'to-pdf', icon: 'image', accept: 'image/*', multiple: true,
    ko: {
      name: 'JPG PDF 변환', tagline: 'JPG·PNG·WebP 이미지를 PDF로 묶습니다',
      desc: '여러 장의 JPG, PNG, WebP 이미지를 순서대로 PDF 한 파일로 만듭니다. 여백, 용지 크기, 방향을 고를 수 있습니다.',
      steps: ['이미지 파일을 여러 장 선택합니다', '순서·여백·용지 크기를 고릅니다', '“PDF 변환”을 눌러 결과를 받습니다'],
      faq: [
        { q: '어떤 이미지 형식을 지원하나요?', a: 'JPG, PNG, WebP, BMP, GIF를 지원합니다. 휴대폰 사진의 회전 정보(EXIF)도 반영됩니다.' },
        { q: '용지 크기에 맞춰 넣을 수 있나요?', a: '용지를 “A4”로 고르면 여백과 함께 페이지에 맞춰 배치하고, “이미지 크기”를 고르면 원본 비율 그대로 페이지가 만들어집니다.' },
      ],
    },
    en: {
      name: 'JPG to PDF', tagline: 'Turn JPG, PNG and WebP images into a PDF',
      desc: 'Combine JPG, PNG and WebP images into a single PDF in your chosen order, with optional margins, page size and orientation.',
      steps: ['Select multiple image files', 'Choose order, margins and page size', 'Click “Convert to PDF” and download'],
      faq: [
        { q: 'Which image formats work?', a: 'JPG, PNG, WebP, BMP and GIF are supported, including phone photos with EXIF orientation.' },
        { q: 'Can images fit a page size?', a: 'Pick “A4” to fit each image with margins, or “Image size” to keep the original aspect ratio as the page size.' },
      ],
    },
  },
  {
    id: 'word-to-pdf', cat: 'to-pdf', icon: 'word', accept: '.docx', multiple: false,
    ko: {
      name: '워드 PDF 변환', tagline: 'DOCX 문서를 PDF로 바꿉니다',
      desc: 'Word 문서(.docx)의 제목·문단·목록·표·이미지를 읽어 A4 PDF로 만듭니다. 파일은 브라우저에서만 변환됩니다.',
      steps: ['DOCX 파일을 선택합니다', '용지 크기와 여백을 고릅니다', '“PDF 변환”을 눌러 결과를 받습니다'],
      faq: [
        { q: '어떤 DOCX 요소를 옮기나요?', a: '제목, 문단, 굵게·기울임, 목록, 표, 삽입된 이미지를 옮깁니다. Word 전용 도형이나 각주 등 일부 요소는 단순화될 수 있습니다.' },
        { q: '구버전 .doc 파일도 되나요?', a: '지원하지 않습니다. Word에서 “다른 이름으로 저장 → .docx”로 저장한 뒤 사용해 주세요.' },
      ],
    },
    en: {
      name: 'Word to PDF', tagline: 'Convert DOCX documents to PDF',
      desc: 'Read headings, paragraphs, lists, tables and images from a Word .docx file and lay them out as an A4 PDF — entirely in your browser.',
      steps: ['Select a DOCX file', 'Choose page size and margins', 'Click “Convert to PDF” and download'],
      faq: [
        { q: 'Which DOCX elements are kept?', a: 'Headings, paragraphs, bold/italic, lists, tables and embedded images. Word-specific shapes or footnotes may be simplified.' },
        { q: 'Does legacy .doc work?', a: 'No. Save it as .docx in Word first (“Save As → .docx”).' },
      ],
    },
  },
  {
    id: 'powerpoint-to-pdf', cat: 'to-pdf', icon: 'ppt', accept: '.pptx', multiple: false,
    ko: {
      name: '파워포인트 PDF 변환', tagline: 'PPTX 슬라이드를 PDF로 바꿉니다',
      desc: 'PowerPoint(.pptx) 슬라이드의 글자·위치·배경색·이미지를 읽어 슬라이드 비율 그대로 PDF 페이지로 만듭니다.',
      steps: ['PPTX 파일을 선택합니다', '슬라이드 범위를 고릅니다(전체 또는 일부)', '“PDF 변환”을 눌러 결과를 받습니다'],
      faq: [
        { q: '슬라이드가 PDF에 어떻게 들어가나요?', a: '각 슬라이드가 같은 비율의 PDF 페이지가 되고, 텍스트 상자의 위치와 크기, 배경색, 삽입 이미지를 배치합니다. 애니메이션·전환 효과는 옮기지 않습니다.' },
        { q: '복잡한 도형과 차트는?', a: '차트·SmartArt·복잡한 도형은 텍스트와 도형 위치만 단순하게 옮겨질 수 있습니다. 정확한 원본 모양이 필요하면 PowerPoint에서 PDF로 내보낸 파일을 쓰는 것이 좋습니다.' },
      ],
    },
    en: {
      name: 'PowerPoint to PDF', tagline: 'Convert PPTX slides to PDF',
      desc: 'Read text, positions, background colors and images from a .pptx deck and produce PDF pages with the same slide ratio.',
      steps: ['Select a PPTX file', 'Choose the slide range (all or some)', 'Click “Convert to PDF” and download'],
      faq: [
        { q: 'How are slides placed in the PDF?', a: 'Each slide becomes a PDF page of the same ratio with text boxes positioned and sized as in the deck, plus background colors and images. Animations and transitions are not included.' },
        { q: 'What about complex shapes and charts?', a: 'Charts, SmartArt and complex shapes are approximated. For pixel-exact output, export from PowerPoint first.' },
      ],
    },
  },
  {
    id: 'excel-to-pdf', cat: 'to-pdf', icon: 'excel', accept: '.xlsx,.xls,.csv', multiple: false,
    ko: {
      name: '엑셀 PDF 변환', tagline: '스프레드시트를 표 그대로 PDF로',
      desc: 'Excel(.xlsx, .xls)과 CSV 파일의 시트를 읽어 표 테두리와 함께 PDF로 만듭니다. 넓은 표는 가로 방향으로 자동 배치합니다.',
      steps: ['스프레드시트 파일을 선택합니다', '방향(세로·가로·자동)을 고릅니다', '“PDF 변환”을 눌러 결과를 받습니다'],
      faq: [
        { q: '여러 시트가 있으면 어떻게 되나요?', a: '모든 시트가 순서대로 이어지며, 각 시트가 시작되는 곳에서 페이지가 나뉩니다. 페이지 넘김은 표 너비에 맞춰 자동으로 계산됩니다.' },
        { q: '수식은 어떻게 표시되나요?', a: '파일에 저장된 계산 결과 값이 표시됩니다. 수식 자체는 PDF에 포함되지 않습니다.' },
      ],
    },
    en: {
      name: 'Excel to PDF', tagline: 'Turn spreadsheets into PDF tables',
      desc: 'Read sheets from Excel (.xlsx, .xls) and CSV files and lay them out as PDF tables with grid lines, switching to landscape when a table is wide.',
      steps: ['Select a spreadsheet file', 'Choose orientation (portrait, landscape, auto)', 'Click “Convert to PDF” and download'],
      faq: [
        { q: 'What happens with multiple sheets?', a: 'Every sheet is included in order and a new page starts at each sheet. Page breaks are computed from the table width.' },
        { q: 'How are formulas shown?', a: 'The calculated values stored in the file are shown; formulas themselves are not included in the PDF.' },
      ],
    },
  },
  {
    id: 'html-to-pdf', cat: 'to-pdf', icon: 'html', accept: '.html,.htm,text/html', multiple: false,
    ko: {
      name: 'HTML PDF 변환', tagline: 'HTML 코드나 파일을 PDF로 인쇄합니다',
      desc: 'HTML 파일을 올리거나 코드를 붙여넣어 화면에 그대로 렌더링한 뒤, A4 PDF로 변환합니다. 스크립트는 실행하지 않아 안전합니다.',
      steps: ['HTML 파일을 선택하거나 코드를 붙여넣습니다', '용지 크기와 여백을 고릅니다', '“PDF 변환”을 눌러 결과를 받습니다'],
      faq: [
        { q: '외부 웹페이지 주소를 바로 넣을 수 있나요?', a: '다른 사이트 주소는 보안 정책(CORS)상 직접 불러올 수 없습니다. 브라우저에서 “페이지 저장 → HTML”로 저장한 파일을 올려 주세요.' },
        { q: 'CSS와 이미지는 적용되나요?', a: 'HTML 안에 포함된 CSS와 data URL·같은 폴더 이미지는 그대로 렌더링됩니다. 스크립트는 실행되지 않습니다.' },
      ],
    },
    en: {
      name: 'HTML to PDF', tagline: 'Print an HTML file or snippet to PDF',
      desc: 'Upload an HTML file or paste HTML code, render it exactly as shown and convert it to an A4 PDF. Scripts are never executed.',
      steps: ['Select an HTML file or paste code', 'Choose page size and margins', 'Click “Convert to PDF” and download'],
      faq: [
        { q: 'Can I enter a website URL directly?', a: 'Other sites cannot be fetched directly because of browser CORS rules. Save the page as HTML in your browser and upload that file.' },
        { q: 'Are CSS and images applied?', a: 'Inline CSS, data-URL images and images from the same folder are rendered. Scripts are disabled.' },
      ],
    },
  },

  // ───────────────────────── From PDF ─────────────────────────
  {
    id: 'pdf-to-jpg', cat: 'from-pdf', icon: 'pdf2img', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF JPG 변환', tagline: 'PDF 각 페이지를 이미지로 바꿉니다',
      desc: 'PDF 페이지를 고른 해상도와 형식(JPG·PNG·WebP)의 이미지로 변환해 ZIP으로 내려받습니다. 미리보기에서 결과를 바로 확인합니다.',
      steps: ['PDF를 선택합니다', '형식·화질·해상도(DPI)를 고릅니다', '“이미지로 변환”을 눌러 ZIP을 받습니다'],
      faq: [
        { q: '해상도는 얼마나 좋게 뽑히나요?', a: 'DPI를 72(화면용)에서 300(인쇄용) 사이로 고를 수 있습니다. 높을수록 선명하고 파일이 커집니다.' },
        { q: '페이지 일부만 이미지로 만들 수 있나요?', a: '네. 페이지 범위(예: 1-3, 5)를 입력하면 그 페이지만 변환합니다.' },
      ],
    },
    en: {
      name: 'PDF to JPG', tagline: 'Convert every PDF page to an image',
      desc: 'Convert PDF pages into images (JPG, PNG or WebP) at your chosen resolution and download them as a ZIP, with live previews.',
      steps: ['Select a PDF', 'Choose format, quality and DPI', 'Click “Convert to images” and download the ZIP'],
      faq: [
        { q: 'How sharp are the images?', a: 'Pick a DPI from 72 (screen) up to 300 (print). Higher DPI means sharper images and bigger files.' },
        { q: 'Can I convert only some pages?', a: 'Yes. Enter a page range like “1-3, 5” to convert just those pages.' },
      ],
    },
  },
  {
    id: 'pdf-to-word', cat: 'from-pdf', icon: 'pdf2word', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 워드 변환', tagline: 'PDF 글자를 편집 가능한 DOCX로',
      desc: 'PDF의 글자를 위치와 크기 정보로 읽어 제목·문단을 살린 편집 가능한 Word 문서(.docx)로 만듭니다. 글자는 복사·수정할 수 있습니다.',
      steps: ['PDF를 선택합니다', '페이지 범위를 고릅니다', '“Word로 변환”을 눌러 DOCX를 받습니다'],
      faq: [
        { q: '표와 이미지도 옮겨지나요?', a: '글자가 중심이며, 큰 글씨는 제목으로, 줄 간격과 문단을 살려 문단으로 옮깁니다. 스캔 이미지 PDF는 먼저 OCR 도구를 사용하세요.' },
        { q: '글꼴은 어떻게 되나요?', a: '문서의 기본 글꼴(맑은 고딕 계열)로 저장되며, 원본 글꼴 임베딩은 포함되지 않습니다.' },
      ],
    },
    en: {
      name: 'PDF to Word', tagline: 'Turn PDF text into an editable DOCX',
      desc: 'Read text with position and size information and build an editable Word document (.docx) with headings and paragraphs preserved.',
      steps: ['Select a PDF', 'Choose a page range', 'Click “Convert to Word” and download the DOCX'],
      faq: [
        { q: 'Are tables and images kept?', a: 'The conversion focuses on text: larger text becomes headings and lines are grouped into paragraphs. For scanned PDFs, run OCR first.' },
        { q: 'Which fonts are used?', a: 'The document uses a standard Korean-friendly font; original embedded fonts are not carried over.' },
      ],
    },
  },
  {
    id: 'pdf-to-powerpoint', cat: 'from-pdf', icon: 'pdf2ppt', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF POWERPOINT 변환', tagline: 'PDF 페이지를 슬라이드로 바꿉니다',
      desc: 'PDF의 각 페이지를 원래 비율 그대로 슬라이드 이미지로 만들어 편집 가능한 PowerPoint(.pptx) 파일로 만듭니다.',
      steps: ['PDF를 선택합니다', '슬라이드 화질을 고릅니다', '“PowerPoint로 변환”을 눌러 PPTX를 받습니다'],
      faq: [
        { q: '슬라이드의 글자를 수정할 수 있나요?', a: '페이지 모양을 그대로 유지하기 위해 슬라이드마다 페이지 이미지를 넣습니다. 텍스트 편집이 필요하면 PDF 워드 변환을 함께 사용해 보세요.' },
        { q: '슬라이드 크기와 비율은?', a: 'PDF 첫 페이지의 가로세로 비율에 맞춰 슬라이드 크기를 정하고, 모든 페이지를 같은 비율로 넣습니다.' },
      ],
    },
    en: {
      name: 'PDF to PowerPoint', tagline: 'Turn PDF pages into slides',
      desc: 'Render each PDF page at its original ratio and place it on a slide to build an editable PowerPoint (.pptx) file.',
      steps: ['Select a PDF', 'Choose slide image quality', 'Click “Convert to PowerPoint” and download the PPTX'],
      faq: [
        { q: 'Can I edit the text on slides?', a: 'Each slide contains a page image to preserve the layout. For editable text, try PDF to Word as well.' },
        { q: 'What slide size is used?', a: 'The slide size matches the first page aspect ratio and every page is placed at the same ratio.' },
      ],
    },
  },
  {
    id: 'pdf-to-excel', cat: 'from-pdf', icon: 'pdf2excel', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 엑셀 변환', tagline: 'PDF 표를 스프레드시트로 옮깁니다',
      desc: 'PDF 안의 글자를 줄과 열 위치로 묶어 표 구조를 추정하고 Excel(.xlsx) 시트로 만듭니다. 페이지별 시트와 전체 시트를 함께 만듭니다.',
      steps: ['PDF를 선택합니다', '표 추출 방식을 고릅니다', '“Excel로 변환”을 눌러 XLSX를 받습니다'],
      faq: [
        { q: '어떤 PDF에서 잘 동작하나요?', a: '표가 글자로 들어 있는 텍스트 PDF에서 가장 잘 동작합니다. 스캔 이미지 PDF는 먼저 OCR로 글자를 만든 뒤 사용하세요.' },
        { q: '열이 합쳐지는 경우는?', a: '글자 사이 간격을 기준으로 열을 나누므로 셀 병합이나 복잡한 레이아웃은 단순화될 수 있습니다.' },
      ],
    },
    en: {
      name: 'PDF to Excel', tagline: 'Move PDF tables into a spreadsheet',
      desc: 'Group PDF text by row and column position to infer the table layout and write an Excel (.xlsx) workbook with per-page and combined sheets.',
      steps: ['Select a PDF', 'Choose the extraction mode', 'Click “Convert to Excel” and download the XLSX'],
      faq: [
        { q: 'Which PDFs work best?', a: 'Text-based PDFs with real table text work best. For scanned PDFs, run OCR first.' },
        { q: 'What about merged cells?', a: 'Columns are inferred from gaps between text, so merged cells and complex layouts may be simplified.' },
      ],
    },
  },
  {
    id: 'pdf-to-pdfa', cat: 'from-pdf', icon: 'pdfa', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF PDF/A로 변환', tagline: '장기 보관용 PDF/A 형식으로 정리합니다',
      desc: 'PDF를 PDF/A-2b 구조로 다시 만듭니다. 글꼴·투명도·암호를 제거한 이미지 기반 페이지에 sRGB 출력 의도와 XMP 메타데이터를 넣어 장기 보관에 적합한 형태로 만듭니다.',
      steps: ['PDF를 선택하고 해상도를 고릅니다', '“PDF/A로 변환”을 누릅니다', 'PDF/A 구조로 만들어진 파일을 내려받습니다'],
      faq: [
        { q: '이 결과물은 정식 PDF/A인가요?', a: '페이지는 글꼴이 필요 없는 이미지로만 구성되고, 암호·스크립트·투명도를 제거하며 sRGB 출력 의도와 PDF/A-2b XMP 메타데이터를 기록합니다. 다만 공식 검증 도구(veraPDF)의 인증서를 발급하는 것은 아닙니다.' },
        { q: '글자가 사라지나요?', a: '화면에 보이는 글자는 이미지로 유지되지만 텍스트 선택·검색은 사라집니다. 텍스트가 꼭 필요하면 원본 PDF를 함께 보관하세요.' },
      ],
    },
    en: {
      name: 'PDF to PDF/A', tagline: 'Prepare a PDF for long-term archiving',
      desc: 'Rebuild a PDF with a PDF/A-2b structure: image-only pages with no fonts or transparency, an sRGB output intent and PDF/A XMP metadata.',
      steps: ['Select a PDF and choose resolution', 'Click “Convert to PDF/A”', 'Download the PDF/A-structured file'],
      faq: [
        { q: 'Is the output certified PDF/A?', a: 'Pages contain only images (no fonts needed), encryption/scripts/transparency are removed, and an sRGB output intent plus PDF/A-2b XMP metadata are written. It does not issue a veraPDF validation certificate.' },
        { q: 'Will the text be gone?', a: 'Visible text is preserved as imagery, but text selection and search are removed. Keep the original alongside if you need selectable text.' },
      ],
    },
  },
  {
    id: 'pdf-to-text', cat: 'from-pdf', icon: 'text', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 텍스트 추출', tagline: 'PDF 안의 글자를 TXT로 꺼냅니다',
      desc: 'PDF 모든 페이지의 글자를 읽어 페이지 구분선과 함께 TXT 파일로 저장하거나 화면에서 복사합니다.',
      steps: ['PDF를 선택합니다', '페이지 범위를 고릅니다', '“텍스트 추출”을 눌러 TXT를 받습니다'],
      faq: [
        { q: '글자가 나오지 않으면?', a: '스캔 이미지 PDF는 글자 정보가 없습니다. OCR PDF 도구로 먼저 문자를 인식해 주세요.' },
        { q: '표의 글자는 어떻게 나오나요?', a: '읽는 순서대로 한 줄씩 나오며, 표의 열 구분은 유지되지 않을 수 있습니다. 표 추출은 PDF 엑셀 변환을 사용하세요.' },
      ],
    },
    en: {
      name: 'Extract Text', tagline: 'Pull the text out of a PDF to TXT',
      desc: 'Read all pages of a PDF and save the text as a TXT file with page separators, or copy it straight from the screen.',
      steps: ['Select a PDF', 'Choose a page range', 'Click “Extract text” and download the TXT'],
      faq: [
        { q: 'What if no text appears?', a: 'Scanned PDFs do not contain text. Run OCR PDF first to recognize the text.' },
        { q: 'How is table text extracted?', a: 'Lines are output in reading order; table columns may not stay aligned. Use PDF to Excel for tables.' },
      ],
    },
  },
  {
    id: 'pdf-to-markdown', cat: 'from-pdf', icon: 'markdown', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 마크다운 변환', tagline: 'PDF 글자를 Markdown 문서로 정리합니다',
      desc: 'PDF의 글자 크기와 위치를 분석해 제목(#), 문단, 목록, 표를 Markdown(.md)으로 정리합니다. 노션·블로그·위키에 바로 붙여 넣을 수 있습니다.',
      steps: ['PDF를 선택합니다', '제목 감지 감도를 고릅니다', '“Markdown으로 변환”을 눌러 .md를 받습니다'],
      faq: [
        { q: '제목과 목록은 어떻게 감지하나요?', a: '본문보다 큰 글자는 제목(#)으로, 글머리 기호(•, -, 1.)가 있는 줄은 목록으로, 나란히 정렬된 여러 열은 Markdown 표로 바꿉니다.' },
        { q: '이미지는 포함되나요?', a: '이미지는 옮기지 않으며 글자 내용만 Markdown으로 정리합니다.' },
      ],
    },
    en: {
      name: 'PDF to Markdown', tagline: 'Turn PDF text into clean Markdown',
      desc: 'Analyze text size and position to structure a PDF as Markdown headings (#), paragraphs, lists and tables — ready to paste into Notion, blogs or wikis.',
      steps: ['Select a PDF', 'Choose heading sensitivity', 'Click “Convert to Markdown” and download the .md'],
      faq: [
        { q: 'How are headings and lists detected?', a: 'Text larger than body text becomes headings (#), lines starting with bullets or numbers become lists, and aligned columns become Markdown tables.' },
        { q: 'Are images included?', a: 'Images are not carried over; only text content is structured as Markdown.' },
      ],
    },
  },

  // ───────────────────────── Edit ─────────────────────────
  {
    id: 'rotate-pdf', cat: 'edit', icon: 'rotate', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 회전', tagline: '페이지를 한 번에 90도씩 돌립니다',
      desc: 'PDF의 모든 페이지 또는 고른 페이지만 90°, 180°, 270° 회전해 새 PDF로 저장합니다. 썸네일로 결과를 확인합니다.',
      steps: ['PDF를 선택합니다', '회전 방향과 적용할 페이지를 고릅니다', '“PDF 회전”을 눌러 결과를 받습니다'],
      faq: [
        { q: '특정 페이지만 돌릴 수 있나요?', a: '네. “고른 페이지만”을 선택하고 “1, 3-5”처럼 범위를 입력하면 그 페이지만 회전합니다.' },
        { q: '세로 문서를 가로로 바꾸려면?', a: '90° 또는 270° 회전을 고르면 내용과 페이지 방향이 함께 가로로 바뀝니다.' },
      ],
    },
    en: {
      name: 'Rotate PDF', tagline: 'Rotate pages by 90° increments',
      desc: 'Rotate all pages or selected pages by 90°, 180° or 270° and save a new PDF, with a thumbnail preview of the result.',
      steps: ['Select a PDF', 'Choose direction and which pages to rotate', 'Click “Rotate PDF” and download'],
      faq: [
        { q: 'Can I rotate only some pages?', a: 'Yes. Choose “Selected pages” and enter ranges like “1, 3-5”.' },
        { q: 'How do I turn a portrait PDF landscape?', a: 'Pick 90° or 270° rotation so both the content and page orientation turn sideways.' },
      ],
    },
  },
  {
    id: 'add-page-numbers', cat: 'edit', icon: 'pagenum', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: '페이지 번호 추가', tagline: '모든 페이지에 번호를 넣습니다',
      desc: 'PDF 페이지에 “1 / 10”, “- 1 -” 같은 페이지 번호를 원하는 위치·크기·글꼴 색으로 넣습니다. 시작 번호와 첫 페이지 건너뛰기도 지원합니다.',
      steps: ['PDF를 선택합니다', '위치·형식·시작 번호를 고릅니다', '“번호 추가”를 눌러 결과를 받습니다'],
      faq: [
        { q: '표지에는 번호를 빼고 싶어요', a: '“첫 페이지 건너뛰기”를 켜면 첫 장은 번호 없이 두고 다음 장부터 1번으로 셉니다.' },
        { q: '“1 / 10”처럼 전체 페이지 수를 넣을 수 있나요?', a: '번호 형식에서 “1 / N”을 고르면 현재 번호와 전체 페이지 수가 함께 표시됩니다.' },
      ],
    },
    en: {
      name: 'Add Page Numbers', tagline: 'Number every page your way',
      desc: 'Stamp page numbers like “1 / 10” or “- 1 -” on your PDF with your chosen position, size, color, start number and optional first-page skip.',
      steps: ['Select a PDF', 'Choose position, format and start number', 'Click “Add numbers” and download'],
      faq: [
        { q: 'How do I skip the cover page?', a: 'Turn on “Skip first page” so the cover stays unnumbered and numbering starts at 1 on the next page.' },
        { q: 'Can I show the total page count?', a: 'Choose the “1 / N” format to display both the current number and total pages.' },
      ],
    },
  },
  {
    id: 'add-watermark', cat: 'edit', icon: 'watermark', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: '워터마크 추가', tagline: '글자나 이미지 워터마크를 넣습니다',
      desc: 'PDF 모든 페이지에 투명도·회전·크기를 조절한 글자 워터마크 또는 로고 이미지 워터마크를 넣습니다. 대각선 반복 배치도 지원합니다.',
      steps: ['PDF와 워터마크 문구(또는 이미지)를 정합니다', '색·투명도·회전·배치 방식을 고릅니다', '“워터마크 추가”를 눌러 결과를 받습니다'],
      faq: [
        { q: '한국어 워터마크도 되나요?', a: '네. 한국어 글꼴이 함께 들어 있어 “대외비”, “초안” 같은 한글 워터마크도 깨지지 않습니다.' },
        { q: '배경처럼 반복해서 넣고 싶어요', a: '배치를 “바둑판 반복”으로 고르면 페이지 전체에 기울어진 워터마크가 반복 배치됩니다.' },
      ],
    },
    en: {
      name: 'Add Watermark', tagline: 'Stamp text or an image watermark',
      desc: 'Add a text or logo image watermark to every page with control over opacity, rotation, size and tiling. Korean text is fully supported.',
      steps: ['Select a PDF and enter watermark text or an image', 'Choose color, opacity, rotation and layout', 'Click “Add watermark” and download'],
      faq: [
        { q: 'Does Korean text work?', a: 'Yes. A Korean font is embedded so watermarks like “대외비” or “초안” render correctly.' },
        { q: 'Can I repeat it across the page?', a: 'Choose “Tiled” layout to repeat a rotated watermark across the whole page.' },
      ],
    },
  },
  {
    id: 'crop-pdf', cat: 'edit', icon: 'crop', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 자르기', tagline: '여백을 잘라내고 영역을 맞춥니다',
      desc: 'PDF 페이지의 여백을 mm 단위로 잘라내거나 미리보기에서 원하는 영역을 지정해 자릅니다. 모든 페이지에 같은 비율로 적용됩니다.',
      steps: ['PDF를 선택합니다', '여백(mm) 또는 자를 영역을 지정합니다', '“PDF 자르기”를 눌러 결과를 받습니다'],
      faq: [
        { q: '특정 페이지만 다르게 자를 수 있나요?', a: '미리보기에서 페이지를 옮겨 보며 같은 설정을 전체에 적용합니다. 페이지마다 다른 크롭은 현재 지원하지 않습니다.' },
        { q: '자른 부분이 완전히 사라지나요?', a: '네. 페이지 상자(CropBox)를 줄여 뷰어와 인쇄에서 잘린 영역이 보이지 않도록 저장합니다.' },
      ],
    },
    en: {
      name: 'Crop PDF', tagline: 'Trim margins and set the visible area',
      desc: 'Crop PDF margins in millimetres or mark the area to keep on a preview. The same crop is applied to every page.',
      steps: ['Select a PDF', 'Set margins (mm) or drag the keep area', 'Click “Crop PDF” and download'],
      faq: [
        { q: 'Can I crop pages differently?', a: 'The preview lets you check any page, but one crop setting applies to all pages. Per-page crops are not supported yet.' },
        { q: 'Does the cropped part disappear completely?', a: 'Yes. The CropBox is reduced so the removed area is hidden in viewers and printing.' },
      ],
    },
  },
  {
    id: 'edit-pdf', cat: 'edit', icon: 'edit', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 편집', tagline: '글자·이미지·도형을 페이지에 올립니다',
      desc: 'PDF 페이지 위에 글자 상자, 이미지, 사각형을 추가하고 위치·크기를 조절해 새 PDF로 저장합니다. 미리보기에서 바로 확인합니다.',
      steps: ['PDF를 선택합니다', '“글자 추가”·“이미지 추가”·“사각형”으로 편집합니다', '“새 PDF 저장”을 눌러 결과를 받습니다'],
      faq: [
        { q: '기존 글자를 고칠 수 있나요?', a: '기존 글자를 직접 수정하는 대신, 흰 사각형으로 덮고 새 글자를 올리는 방식으로 고칠 수 있습니다.' },
        { q: '한국어 글꼴도 되나요?', a: '네. 한글 글꼴을 내장해 한국어·영어 모두 추가할 수 있습니다.' },
      ],
    },
    en: {
      name: 'Edit PDF', tagline: 'Add text, images and shapes to a page',
      desc: 'Add text boxes, images and rectangles over PDF pages, position and resize them, and save a new PDF with a live preview.',
      steps: ['Select a PDF', 'Use “Add text”, “Add image” or “Rectangle” to edit', 'Click “Save new PDF” and download'],
      faq: [
        { q: 'Can I change existing text?', a: 'Existing text cannot be reflowed; cover it with a white rectangle and place new text on top.' },
        { q: 'Is Korean text supported?', a: 'Yes. A Korean font is embedded so you can add Korean and English freely.' },
      ],
    },
  },

  // ───────────────────────── Security ─────────────────────────
  {
    id: 'unlock-pdf', cat: 'security', icon: 'unlock', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 잠금해제', tagline: '암호가 걸린 PDF의 잠금을 풉니다',
      desc: '열 때 암호가 필요한 PDF는 암호를 입력해 페이지를 이미지로 다시 만들어 잠김 없는 PDF로 저장합니다. 권한 암호만 걸린 PDF는 텍스트를 그대로 유지해 잠금을 풉니다.',
      steps: ['잠긴 PDF를 선택하고 필요하면 암호를 입력합니다', '“잠금 해제”를 누릅니다', '잠금 없는 새 PDF를 받습니다'],
      faq: [
        { q: '누구나 잠금을 풀 수 있나요?', a: '열기 암호를 아는 본인 파일의 잠금을 푸는 용도입니다. 본인이 권한이 없는 파일의 암호를 해제하는 데 사용해서는 안 됩니다.' },
        { q: '해제한 PDF의 글자를 검색할 수 있나요?', a: '열기 암호가 걸려 있던 파일은 페이지를 이미지로 다시 그리므로 글자 선택·검색이 사라집니다. 권한 암호만 걸린 파일은 글자가 유지됩니다.' },
      ],
    },
    en: {
      name: 'Unlock PDF', tagline: 'Remove password protection from your PDF',
      desc: 'For PDFs that need an open password, enter it to re-render pages into an unlocked PDF. For PDFs with only an owner/permissions password, the text is preserved.',
      steps: ['Select the locked PDF and enter its password if needed', 'Click “Unlock PDF”', 'Download the unlocked PDF'],
      faq: [
        { q: 'Who should use this?', a: 'Only for your own files whose password you know. Do not use it to remove protection from files you are not authorized to open.' },
        { q: 'Can I search the unlocked text?', a: 'Files locked with an open password are re-rendered as images, so text selection is removed. Permissions-only files keep their text.' },
      ],
    },
  },
  {
    id: 'protect-pdf', cat: 'security', icon: 'lock', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 보호', tagline: '암호를 걸어 PDF를 잠급니다',
      desc: 'PDF에 열기 암호와 권한(인쇄·복사·편집)을 설정해 AES-256 암호화 PDF로 저장합니다. 비밀번호는 기기 밖으로 나가지 않습니다.',
      steps: ['보호할 PDF를 선택합니다', '열기 암호와 허용할 권한을 정합니다', '“PDF 보호”를 눌러 잠긴 PDF를 받습니다'],
      faq: [
        { q: '어떤 암호화를 쓰나요?', a: '현대 PDF 뷰어가 모두 지원하는 AES-256(PDF 2.0 보안) 암호화를 사용합니다.' },
        { q: '암호를 잊으면 풀 수 있나요?', a: '아니요. 암호는 어디에도 저장되지 않으므로 반드시 따로 기록해 두세요.' },
      ],
    },
    en: {
      name: 'Protect PDF', tagline: 'Lock your PDF with a password',
      desc: 'Set an open password and permissions (printing, copying, editing) and save an AES-256 encrypted PDF. Passwords never leave your device.',
      steps: ['Select the PDF to protect', 'Set the open password and allowed permissions', 'Click “Protect PDF” and download the locked file'],
      faq: [
        { q: 'Which encryption is used?', a: 'AES-256 (PDF 2.0 security) which is supported by every modern PDF viewer.' },
        { q: 'What if I forget the password?', a: 'It cannot be recovered — the password is never stored anywhere, so keep a record of it.' },
      ],
    },
  },
  {
    id: 'sign-pdf', cat: 'security', icon: 'sign', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF에 서명하기', tagline: '그리기·글자·이미지 서명을 넣습니다',
      desc: '손으로 그리기, 이름 입력, 서명 이미지 업로드로 서명을 만들고 PDF 원하는 페이지와 위치에 넣습니다. 모든 페이지에 넣을 수도 있습니다.',
      steps: ['PDF를 선택하고 서명을 만듭니다', '미리보기에서 위치와 크기를 맞춥니다', '“서명 넣고 저장”을 눌러 결과를 받습니다'],
      faq: [
        { q: '서명이 법적 효력이 있나요?', a: '전자서명법상 본인 서명으로 쓸 수 있는 간이 전자서명 형태입니다. 계약 등 중요한 문서는 상대방이 요구하는 인증 서명을 확인하세요.' },
        { q: '서명 이미지를 쓸 수 있나요?', a: '네. 투명 배경이 있는 PNG 서명 이미지를 올리면 배경 없이 깔끔하게 들어갑니다.' },
      ],
    },
    en: {
      name: 'Sign PDF', tagline: 'Draw, type or upload your signature',
      desc: 'Create a signature by drawing, typing a name or uploading an image, then place it on the page and position you want — or stamp every page.',
      steps: ['Select a PDF and create your signature', 'Position and resize it on the preview', 'Click “Sign and save” and download'],
      faq: [
        { q: 'Is this legally valid?', a: 'It is a simple electronic signature that works for most everyday documents. For formal contracts, check the signature standard the recipient requires.' },
        { q: 'Can I use a signature image?', a: 'Yes. Upload a PNG with a transparent background for the cleanest result.' },
      ],
    },
  },
  {
    id: 'redact-pdf', cat: 'security', icon: 'redact', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 검열', tagline: '가릴 내용을 영구히 지웁니다',
      desc: 'PDF에서 가려야 할 부분을 검은 상자로 지정하면 해당 페이지를 이미지로 다시 그려 숨긴 글자가 복사·검색되지 않도록 영구히 지웁니다.',
      steps: ['PDF를 선택하고 가릴 영역을 드래그합니다', '여러 페이지에 상자를 지정합니다', '“검열하고 저장”을 눌러 안전한 PDF를 받습니다'],
      faq: [
        { q: '검은 상자만 덮는 것과 무엇이 다른가요?', a: '그냥 사각형을 그리는 방식과 달리, 검열 도구는 페이지를 다시 그려 상자 아래 원래 글자 데이터를 완전히 제거합니다. 복사하거나 검색해도 드러나지 않습니다.' },
        { q: '검열한 페이지의 글자도 남나요?', a: '검열을 적용한 페이지는 이미지가 되므로 글자 선택은 사라집니다. 다른 페이지는 그대로 유지됩니다.' },
      ],
    },
    en: {
      name: 'Redact PDF', tagline: 'Permanently hide sensitive content',
      desc: 'Drag black boxes over the areas to hide. Redacted pages are re-rendered as images so the underlying text is truly removed and cannot be copied or searched.',
      steps: ['Select a PDF and drag to mark areas to redact', 'Add boxes on as many pages as needed', 'Click “Redact and save” and download the safe PDF'],
      faq: [
        { q: 'How is this different from drawing a black box?', a: 'A plain rectangle leaves the text underneath intact. Redaction re-renders the page so the original text data is permanently removed and cannot be revealed by copying or searching.' },
        { q: 'Does text remain on redacted pages?', a: 'Redacted pages become images, so text selection is removed there; other pages stay untouched.' },
      ],
    },
  },
  {
    id: 'compare-pdf', cat: 'security', icon: 'compare', accept: '.pdf,application/pdf', multiple: true, exactlyFiles: 2,
    ko: {
      name: 'PDF 비교', tagline: '두 PDF의 다른 부분을 찾아 표시합니다',
      desc: '두 PDF를 페이지별로 겹쳐 보고 달라진 픽셀을 빨간색으로 표시합니다. 텍스트 차이 요약과 시각적 비교 보고서 PDF도 함께 제공합니다.',
      steps: ['비교할 PDF 두 개를 선택합니다', '페이지별 빨간 표시와 텍스트 차이를 확인합니다', '“비교 보고서 저장”으로 결과를 받습니다'],
      faq: [
        { q: '페이지 수가 다르면 어떻게 되나요?', a: '겹치는 페이지까지 비교하고, 한쪽에만 있는 페이지는 “추가됨/없어짐”으로 표시합니다.' },
        { q: '글자가 조금 움직인 것도 다른 것으로 보나요?', a: '네. 픽셀 비교라 위치·글꼴이 달라지면 차이로 표시됩니다. 텍스트 차이 요약에서 실제 내용 변경을 함께 확인하세요.' },
      ],
    },
    en: {
      name: 'Compare PDF', tagline: 'Spot differences between two PDFs',
      desc: 'Overlay two PDFs page by page, highlight changed pixels in red, and get a text-diff summary plus a visual comparison report PDF.',
      steps: ['Select the two PDFs to compare', 'Review the red highlights and text differences per page', 'Click “Save comparison report”'],
      faq: [
        { q: 'What if page counts differ?', a: 'Overlapping pages are compared and pages present on only one side are flagged as added/removed.' },
        { q: 'Are small text shifts shown as differences?', a: 'Yes. Pixel comparison flags layout or font shifts; check the text diff summary for real content changes.' },
      ],
    },
  },
  {
    id: 'pdf-forms', cat: 'security', icon: 'form', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 양식', tagline: 'PDF 입력 칸을 찾아 채웁니다',
      desc: 'PDF에 들어 있는 입력 양식(AcroForm)의 텍스트 칸·체크박스·라디오·드롭다운을 찾아 값을 채우고, 편집 가능한 PDF 또는 채운 값이 고정된 PDF로 저장합니다.',
      steps: ['양식이 있는 PDF를 선택합니다', '나타난 입력 칸에 값을 채웁니다', '“양식 저장”을 눌러 결과를 받습니다'],
      faq: [
        { q: '어떤 양식 필드를 지원하나요?', a: '텍스트 입력칸, 체크박스, 라디오 버튼, 드롭다운 목록을 지원합니다. 서명 필드는 PDF에 서명하기 도구를 사용하세요.' },
        { q: '채운 내용을 고정할 수 있나요?', a: '네. “값 고정(Flatten)”을 켜면 입력 칸이 사라지고 글자가 페이지에 박힌 PDF가 됩니다.' },
      ],
    },
    en: {
      name: 'PDF Forms', tagline: 'Find and fill PDF form fields',
      desc: 'Detect text fields, checkboxes, radio buttons and dropdowns in an AcroForm PDF, fill them in, and save either an editable or flattened PDF.',
      steps: ['Select a PDF that contains form fields', 'Fill in the fields that appear', 'Click “Save form” and download'],
      faq: [
        { q: 'Which field types are supported?', a: 'Text inputs, checkboxes, radio buttons and dropdowns. For signature fields, use the Sign PDF tool.' },
        { q: 'Can I lock the filled values?', a: 'Yes. Turn on “Flatten values” to remove the inputs and bake the answers into the page.' },
      ],
    },
  },

  // ───────────────────────── AI / Analyze ─────────────────────────
  {
    id: 'summarize-pdf', cat: 'ai', icon: 'summarize', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'AI 요약기', tagline: '문서 핵심 문장을 기기 안에서 추려냅니다',
      desc: 'PDF 글자를 읽어 문단·문장 중요도를 계산해 핵심 요약과 주요 문장을 뽑습니다. 외부 AI 서버로 문서를 보내지 않고 기기 안에서 처리합니다.',
      steps: ['요약할 PDF를 선택합니다', '요약 길이(짧게·보통·자세히)를 고릅니다', '“요약하기”를 눌러 요약문을 확인·저장합니다'],
      faq: [
        { q: '어떤 방식으로 요약하나요?', a: '문장별 단어 빈도·위치·길이를 점수화하는 추출식 요약입니다. 문장을 새로 쓰지 않고 문서에서 핵심 문장을 골라 순서대로 보여줍니다.' },
        { q: '결과를 파일로 저장할 수 있나요?', a: '네. 요약을 TXT 파일로 내려받거나 버튼 한 번으로 복사할 수 있습니다.' },
      ],
    },
    en: {
      name: 'AI Summarizer', tagline: 'Pick out the key sentences of a document locally',
      desc: 'Read the text of a PDF, score sentences and paragraphs, and produce a key summary and highlights without sending the document to any external AI server.',
      steps: ['Select the PDF to summarize', 'Choose summary length (short, medium, detailed)', 'Click “Summarize” and review or save the summary'],
      faq: [
        { q: 'How does it summarize?', a: 'It is an extractive summarizer that scores sentences by term frequency, position and length, selecting key sentences in original order rather than rewriting them.' },
        { q: 'Can I save the result?', a: 'Yes. Download the summary as a TXT file or copy it with one click.' },
      ],
    },
  },
  {
    id: 'translate-pdf', cat: 'ai', icon: 'translate', accept: '.pdf,application/pdf', multiple: false,
    ko: {
      name: 'PDF 번역', tagline: 'PDF 글자를 브라우저 내장 번역으로 옮깁니다',
      desc: 'PDF 글자를 추출해 브라우저에 내장된 기기 내 번역 엔진(Chrome·Edge 최신 버전의 Translator API)으로 번역하고, 원문과 번역문을 나란히 TXT·HTML로 저장합니다.',
      steps: ['PDF를 선택하고 원문·번역 언어를 고릅니다', '“번역하기”를 누르면 문단별로 번역합니다', '번역문을 복사하거나 TXT·HTML로 저장합니다'],
      faq: [
        { q: '어떤 브라우저에서 번역이 되나요?', a: '기기 내 Translator API를 제공하는 최신 Chrome·Edge(138 이상)에서 동작합니다. 지원하지 않는 브라우저에서는 안내를 표시하며, 번역 모델을 처음 준비할 때 잠시 시간이 걸릴 수 있습니다.' },
        { q: '문서 내용이 외부로 전송되나요?', a: '번역은 브라우저에 내장된 기기 내 모델로 처리되어 문서 내용이 외부 서버로 전송되지 않습니다.' },
      ],
    },
    en: {
      name: 'Translate PDF', tagline: 'Translate PDF text with the built-in browser engine',
      desc: 'Extract PDF text and translate it with the on-device Translator API built into recent Chrome and Edge, exporting source and translation side by side as TXT or HTML.',
      steps: ['Select a PDF and choose source and target languages', 'Click “Translate” to translate paragraph by paragraph', 'Copy the result or save it as TXT or HTML'],
      faq: [
        { q: 'Which browsers support translation?', a: 'Recent Chrome and Edge (138+) that provide the on-device Translator API. Unsupported browsers get a clear notice; the first run may take a moment to prepare the language model.' },
        { q: 'Is my document sent to a server?', a: 'Translation runs on the on-device model built into the browser, so the text is not sent to an external server.' },
      ],
    },
  },
];

// Shared FAQ appended to every tool page (kept short, bilingual).
export const SHARED_FAQ = {
  ko: [
    { q: 'ZeroPDF는 무료인가요?', a: '네. 모든 도구를 회원가입·결제 없이 무료로 씁니다. 파일 개수나 페이지 수를 따로 제한하지 않으며 처리 한도는 쓰는 기기의 메모리에 따릅니다.' },
    { q: '파일이 서버로 업로드되나요?', a: '아니요. 변환·편집·OCR 모두 브라우저 안에서 실행되며 파일이 서버로 전송되거나 저장되지 않습니다.' },
  ],
  en: [
    { q: 'Is ZeroPDF free?', a: 'Yes. Every tool is free with no sign-up or payment. There are no file or page limits; processing is bounded only by your device memory.' },
    { q: 'Are my files uploaded?', a: 'No. Conversion, editing and OCR all run in your browser; files are never sent to or stored on a server.' },
  ],
};

export const UI = {
  ko: {
    siteTag: '파일은 기기 안에서만 처리됩니다',
    allTools: '모든 도구', howItWorks: '사용 방법', langSwitch: 'English',
    heroTitle: 'PDF 작업에 필요한 모든 도구',
    heroSub: '합치기·분할·압축·변환·편집·보안까지 무료로. 파일은 서버에 올리지 않고 브라우저에서 바로 처리합니다.',
    searchPlaceholder: '도구 검색 (예: 합치기, 압축, 워드, 서명)',
    searchEmpty: '검색 결과가 없습니다. 다른 단어로 찾아보세요.',
    popular: '인기 도구', all: '전체', toolCount: (n) => `${n}개 도구`,
    open: '열기', backHome: '모든 도구', home: '홈',
    step1: '1. 도구 선택', step1d: '원하는 도구 카드를 누릅니다.',
    step2: '2. 파일 올리기', step2d: '파일을 끌어다 놓거나 눌러서 선택합니다.',
    step3: '3. 처리하고 다운로드', step3d: '처리가 끝나면 결과 파일을 내려받습니다.',
    privacy: '파일은 브라우저 안에서만 처리합니다. OCR도 이 기기에서 실행됩니다.',
    howTitle: '사용 방법', faqTitle: '자주 묻는 질문',
    relatedTools: '다른 도구', stepsTitle: '이렇게 사용하세요',
    drop: '여기에 파일을 끌어다 놓거나 클릭해서 선택하세요',
    dropMulti: (n) => `파일 ${n}개 선택됨 · 클릭해서 더 추가`,
    dropImages: '이미지를 끌어다 놓거나 클릭해서 선택하세요',
    camera: '카메라로 촬영', choosePhotos: '사진 선택',
    addMore: '파일 추가', clear: '전체 지우기', remove: '삭제',
    moveUp: '위로', moveDown: '아래로', reset: '처음으로',
    run: '처리하기', processing: '처리 중…', done: '완료', download: '다운로드',
    downloadZip: 'ZIP 다운로드', copy: '복사', copied: '복사됨',
    error: '오류가 발생했습니다', result: '결과', preview: '미리보기',
    pages: (n) => `${n}페이지`, page: (n) => `${n}페이지`, size: '크기',
    pageRange: '페이지 범위', allPages: '전체 페이지', selectedPages: '고른 페이지만',
    leaveEmptyAll: '비워 두면 전체 페이지',
    tryAgain: '다른 파일로 다시 하기', fileTooBig: '파일이 너무 큽니다(최대 200MB).',
    notSupported: '지원하지 않는 파일 형식입니다.',
    before: '전', after: '후', smaller: (p) => `${p}% 줄어듦`, larger: (p) => `${p}% 늘어남`, sameSize: '크기 변화 없음',
    loading: '불러오는 중…', selectAll: '전체 선택', clearSelection: '선택 해제',
    applyAll: '모든 페이지에 적용', applyPage: '현재 페이지에 적용',
    faqHeading: '자주 묻는 질문', aboutTool: '도구 안내',
    footerNote: 'ZeroPDF · 2026 · 파일은 기기 안에서만 처리됩니다.',
    supportTitle: 'ZeroPDF는 서버 없이 돌아갑니다',
    supportText: '파일을 받아 두는 서버가 없어서 운영비가 거의 들지 않고, 그래서 무료로 유지됩니다. 만든 사람의 다른 작업은 Moon Note와 GitHub 저장소에서 볼 수 있습니다.',
    adLabel: '광고', privacyNote: '업로드 없음 · 100% 브라우저 처리',
  },
  en: {
    siteTag: 'Files are processed only on your device',
    allTools: 'All tools', howItWorks: 'How it works', langSwitch: '한국어',
    heroTitle: 'Every tool you need for PDFs',
    heroSub: 'Merge, split, compress, convert, edit and secure — free, with no uploads, right in your browser.',
    searchPlaceholder: 'Search tools (e.g. merge, compress, word, sign)',
    searchEmpty: 'No tools found. Try another word.',
    popular: 'Popular', all: 'All', toolCount: (n) => `${n} tools`,
    open: 'Open', backHome: 'All tools', home: 'Home',
    step1: '1. Pick a tool', step1d: 'Click the tool card you need.',
    step2: '2. Choose files', step2d: 'Drag and drop files or click to select.',
    step3: '3. Process & download', step3d: 'When it finishes, download the result.',
    privacy: 'Files are processed only in your browser. OCR runs on this device.',
    howTitle: 'How it works', faqTitle: 'FAQ',
    relatedTools: 'More tools', stepsTitle: 'How to use this tool',
    drop: 'Drop files here or click to choose',
    dropMulti: (n) => `${n} files selected · click to add more`,
    dropImages: 'Drop images here or click to choose',
    camera: 'Take a photo', choosePhotos: 'Choose photos',
    addMore: 'Add files', clear: 'Clear all', remove: 'Remove',
    moveUp: 'Move up', moveDown: 'Move down', reset: 'Start over',
    run: 'Process', processing: 'Processing…', done: 'Done', download: 'Download',
    downloadZip: 'Download ZIP', copy: 'Copy', copied: 'Copied',
    error: 'Something went wrong', result: 'Result', preview: 'Preview',
    pages: (n) => `${n} page${n === 1 ? '' : 's'}`, page: (n) => `Page ${n}`, size: 'Size',
    pageRange: 'Page range', allPages: 'All pages', selectedPages: 'Selected pages only',
    leaveEmptyAll: 'Leave empty for all pages',
    tryAgain: 'Start over with another file', fileTooBig: 'File is too large (200MB max).',
    notSupported: 'This file type is not supported.',
    before: 'Before', after: 'After', smaller: (p) => `${p}% smaller`, larger: (p) => `${p}% larger`, sameSize: 'No size change',
    loading: 'Loading…', selectAll: 'Select all', clearSelection: 'Clear selection',
    applyAll: 'Apply to all pages', applyPage: 'Apply to current page',
    faqHeading: 'Frequently asked questions', aboutTool: 'About this tool',
    footerNote: 'ZeroPDF · 2026 · Files are processed only on your device.',
    supportTitle: 'ZeroPDF runs without servers',
    supportText: 'There is no server storing your files, so running costs stay near zero and the tools stay free. More work by the maker is on Moon Note and GitHub.',
    adLabel: 'Ad', privacyNote: 'No upload · 100% in-browser',
  },
};

export function toolById(id) { return TOOLS.find((t) => t.id === id); }
export function toolsByCategory(cat) { return TOOLS.filter((t) => t.cat === cat); }
