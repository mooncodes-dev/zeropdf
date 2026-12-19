# ZeroPDF

브라우저에서 바로 쓰는 무료 PDF 도구 모음 — iLovePDF의 모든 도구를 파일 업로드 없이 기기 안에서 처리합니다.

- 주소: https://mooncodes-dev.github.io/zeropdf/
- 저장소: https://github.com/mooncodes-dev/zeropdf

## 도구 34가지

| 분류 | 도구 |
| --- | --- |
| 문서 정리 | PDF 합치기, PDF 분할, 페이지 추출, 페이지 제거, PDF 구성, PDF로 스캔 |
| PDF 최적화 | PDF 압축, PDF 복구, OCR PDF |
| PDF로 변환 | JPG PDF 변환, 워드 PDF 변환, 파워포인트 PDF 변환, 엑셀 PDF 변환, HTML PDF 변환 |
| PDF에서 변환 | PDF JPG 변환, PDF 워드 변환, PDF POWERPOINT 변환, PDF 엑셀 변환, PDF PDF/A로 변환, PDF 텍스트 추출, PDF 마크다운 변환 |
| PDF 편집 | PDF 회전, 페이지 번호 추가, 워터마크 추가, PDF 자르기, PDF 편집 |
| PDF 보안 | PDF 잠금해제, PDF 보호, PDF에 서명하기, PDF 검열, PDF 비교, PDF 양식 |
| 분석·AI | AI 요약기(기기 내 추출식 요약), PDF 번역(브라우저 내장 Translator API) |

모든 처리는 브라우저 안에서 실행되며 파일이 서버로 전송되거나 저장되지 않습니다. 한국어/영어 UI를 지원하고, 도구마다 검색·AI 크롤러용 정적 페이지(제목·설명·FAQ·HowTo·JSON-LD)가 따로 있습니다.

## 구조

```
/ (main 브랜치 루트 = GitHub Pages 배포본, Vite 빌드 결과)
  index.html                      홈 (도구 34개 그리드 + 검색 + SEO 정적 섹션)
  tools/<id>/index.html           도구별 정적 페이지 34개 (SEO 메타 + JSON-LD + 앱 마운트)
  assets/                         빌드된 JS/CSS 청크 (도구별 지연 로딩)
  fonts/NotoSansKR-Regular.ttf    한국어 PDF 텍스트용 폰트 서브셋 (OCR 검색층·워터마크 등)
  tesseract/                      OCR 워커·WASM 코어 (언어 데이터는 필요 시 CDN에서 내려받음)
  sRGB.icc                        PDF/A 출력 의도용 ICC 프로파일
  icons/, manifest.webmanifest, sw.js, 404.html
  robots.txt, sitemap.xml, llms.txt
  source/                         Vite 소스와 E2E 테스트 (배포에는 포함되지 않음)
```

## 소스에서 빌드하기

```bash
cd source
npm install
node scripts/gen-pages.mjs     # index.html, tools/*/index.html, public/ 메타 파일 생성
npx vite build                 # dist/ 로 빌드 (base: /zeropdf/)
```

`dist/`의 내용을 저장소 루트에 복사하고 `main`에 푸시하면 GitHub Pages(`main /(root)`)에 반영됩니다.

## 테스트

`source/tests/e2e.py`는 Playwright(Python)로 홈과 34개 도구 전부를 실제 파일 업로드 → 변환 → 다운로드 → 결과물 검증(PDF 페이지 수·텍스트, DOCX/PPTX/XLSX 내용, 암호화, PDF/A 메타데이터 등)까지 확인합니다.

```bash
cd source
python3 tests/make_fixtures.py && node tests/make_form.mjs   # 테스트 픽스처 생성
npx vite build && npx vite preview --host 127.0.0.1 --port 5180 &
BASE_URL=http://127.0.0.1:5180/zeropdf/ python3 tests/e2e.py   # 35/35 통과
```

## 수익화

- 애드센스: 각 페이지 하단 `#mp-ad`의 `data-ad-client`(`ca-pub-XXXXXXXXXXXXXXXX`)와 `data-ad-slot`을 실제 값으로 바꾸면 슬롯과 로더가 켜집니다. 값이 플레이스홀더면 스크립트를 불러오지 않습니다.
- 후원/서비스 안내 박스가 하단에 있습니다.

## 참고

- 서버 API가 없습니다. OCR은 기기에서 도는 Tesseract.js, 번역은 브라우저 내장 Translator API(최신 Chrome·Edge, 지원하지 않는 브라우저는 안내 표시)를 사용합니다.
- PDF 보호는 AES-256(@cantoo/pdf-lib), 잠금해제는 열기 암호가 걸린 경우 페이지를 이미지로 재구성합니다(권한 암호만 걸린 경우 글자 유지).
- Word/PowerPoint/Excel/HTML → PDF 변환은 브라우저에서 렌더링해 페이지 이미지로 배치하므로 텍스트 선택은 되지 않습니다.
- HEIC(아이폰 원본)는 지원하지 않습니다(JPEG·PNG로 변환해 올려 주세요).
- 기존 12-17 버전(16개 도구 번들)은 이 34개 도구 앱으로 대체되었습니다. 스캔(카메라 촬영·보정·책 좌우 분리)은 “PDF로 스캔” 도구로 포함되어 있습니다.
