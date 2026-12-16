# ZeroPDF

브라우저에서 바로 쓰는 무료 문서 스캔·PDF 도구.

- 문서 스캔(카메라 연속 촬영, 컬러·회색·흑백 보정, 펼친 책 좌우 분리)
- PDF 병합·분할·압축
- 한국어·영어 OCR
- PDF → Word, PDF → 이미지, 이미지 → PDF, 텍스트 추출
- 페이지 정리·회전, 페이지 번호, 워터마크
- PDF 암호 설정·잠금 해제·서명

파일은 서버로 업로드하지 않고 브라우저 안에서 처리합니다.

## 주소

- 서비스: https://mooncodes-dev.github.io/zeropdf/
- 저장소: https://github.com/mooncodes-dev/zeropdf

## 구조

- `index.html` — 앱 진입점 + 검색·AI 크롤러용 정적 안내 섹션(앱 소개·기능 목록·FAQ)과 수익화 슬롯
- `assets/` — 빌드된 React 앱(해시 파일명)
- `icons/` — PWA 아이콘
- `manifest.webmanifest`, `sw.js` — 설치형 앱(오프라인 앱 셸 캐시)
- `robots.txt`, `sitemap.xml`, `llms.txt` — 검색·AI 검색 최적화
- `.nojekyll` — GitHub Pages에서 파일명이 `_`로 시작하는 자산을 그대로 서비스하기 위한 표시

## 배포

`main` 브랜치 루트를 GitHub Pages로 서비스합니다. 정적 파일만 있으므로 빌드 단계가 없습니다.

## 참고

- 이 배포본에는 서버 API가 없습니다. OCR은 브라우저 내 엔진으로 동작하고, HEIC(아이폰 원본) 변환은 서버가 필요해 지원하지 않습니다(JPEG·PNG로 올려 주세요).
- 애드센스: `index.html`의 `data-ad-client`(ca-pub-XXXXXXXXXXXXXXXX)와 `data-ad-slot`을 실제 값으로 바꾸면 하단 광고 슬롯이 켜집니다.
