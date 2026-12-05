# WEDDING DAY v2 — 모바일 청첩장 템플릿 2호

**테마 5종(다크 · 라이트 · 와인 · 그레이 · 민트) + 오프닝 8종 + 클로징 3종 + 이름 개별 배치 + 사업자용 전환 바 + 웹 편집기(editor.html)**

사진 몇 장과 `config.js` 한 파일만 바꾸면 바로 납품할 수 있는 **모바일 퍼스트 청첩장**입니다.
GitHub Pages · Netlify · 일반 웹호스팅 어디에나 폴더째 올리면 동작하고, 빌드 도구·서버·DB가 필요 없습니다.

> **2026-12-05 다섯 번째 업그레이드(인쇄물 톤)** — ① 금속·플라스틱 광택 에셋을 전부 걷어내고 **실제 인쇄물 질감**으로 다시 만들었습니다: 종이 섬유 그레인 · **무채색 블라인드 엠보싱**(높이맵+조명 → 하이라이트/그림자만) · 실제 그림자(`tools/gen-paper.py` → `assets/paper/*`)
> ② **오프닝 8종**: 엠보싱 프레임 · 편지 봉투 · 리본 레터 · 필름 콘택트 시트 · 폴라로이드 · 레이스 & 리본 · 시어 드레이프 · 링 바인더
> ③ **하단 클로징 3종**(레터 · 폴라로이드 · 매거진) + 클로징과 분리된 **브랜드 푸터**
> ④ 전환 바에 THEME / OPENING(8) / END(3) 세 줄, 편집기 ①번 섹션에서 오프닝·클로징 선택
>
> **2026-12-04 세 번째 업그레이드(v4 톤)** — ① 액자를 **고급 앤틱 몰딩 액자**로 전면 교체: 높이맵 + 금속 조명으로 렌더한 4겹 몰딩 · 아칸서스 팔메트 크레스트 · 하단 스크롤 장식(`tools/gen-frame.py` → `assets/frames/*.webp`)
> ② 바로크 포토부스의 **슬롯 구멍과 필름 폭을 픽셀 단위로 일치**(개구부 −4px)시키고, 닫힌 상태에서는 슬롯 안에 완전히 숨어 있다가 **슬롯 입술 아래에서부터** 내려오도록 수정
> ③ **2026-12-04 두 번째 업그레이드(v3 톤)** — ① 얇은 선 액자를 **입체 골드 몰딩 액자**(양각 하이라이트·안쪽 단·크림 매트·바로크 크레스트)로 교체
> ② 레퍼런스 8장을 섞은 **새 시안 2종**(`baroque-booth`, `editorial-collage`) 추가 → 오프닝 5종
> ③ **테마 3종**(`wine` · `gray` · `mint`) 추가 → 테마 5종
> ④ 편집기에서 **신랑 이름 · `&` · 신부 이름을 각각** 정렬/크기/범위/위치로 배치

---

## 1. 1호에서 달라진 점

| 항목 | 1호 (Frame) | **2호 (v2)** |
| --- | --- | --- |
| 기본 톤 | 아이보리 종이 1종 | **테마 5종**: 딥 차콜 · 웜 화이트 · **딥 와인** · **연그레이** · **세이지 민트** |
| 시작 화면 | 필름 커버 1종 | **8종**: 엠보싱 프레임 · 편지 봉투 · 리본 레터 · 필름 콘택트 · 폴라로이드 · 레이스 & 리본 · 시어 드레이프 · 링 바인더 |
| 입체 표현 | 금속 몰딩 액자 | **종이 인쇄물**: 종이 결 · 블라인드 엠보싱(무채색) · 봉투 접힘 · 새틴 리본 결 · 레이스 · 실제 그림자 |
| 마지막 인사 | 없음 | **클로징 3종**: 레터(모노그램 엠보싱+리본) · 폴라로이드(손글씨 사인) · 매거진(FIG·크레딧) |
| 이름 배치 | 한 줄 고정 | **신랑 · & · 신부 각각** 정렬/크기/범위/오프셋 (편집기에서 실시간) |
| 글씨 가독성 | 보조 글씨 `#8B8175` | 5개 테마 모두 **WCAG AA(4.5:1) 이상** — 아래 7번 표 |
| 섹션 흐름 | 갤러리 → 예식일 → 오시는 길 | **아워스페이퍼 흐름**: 초대의 글 → Information → 갤러리 → Calendar & D-DAY → 오시는 길 → With Love 탭 → RSVP → Share |
| 계좌 | 아코디언 | **신랑측 / 신부측 탭 전환** |
| 미리보기 | 없음 | **전환 바**: 화면에서 바로 테마 5종 · 오프닝 8종 · 클로징 3종 비교(납품 시 숨김) |
| 편집 | `config.js` 직접 수정 | **`editor.html`**: 폼 12개 섹션 + 실시간 미리보기 + `config.js`/완성본 HTML 내보내기 |
| BGM | 내장곡 1종 | **내장곡 3종** + **MP3/M4A 직접 첨부** |
| 나머지 | — | 갤러리 라이트박스·스와이프, 축하 연락하기, RSVP, BGM 토글, 지도 3종, 링크 복사·카카오 공유 |

---

## 2. 폴더 구조

```
wedding-invitation-v2/
├── index.html          화면 뼈대 (수정할 일 거의 없음)
├── config.js           ★ 고객별로 고치는 파일 — 여기만 보면 됩니다
├── editor.html         ★ 웹 편집기 (폼 입력 → 실시간 미리보기 → 내보내기)
├── style.css           디자인 (테마 5종 색 · 오프닝 8종 · 클로징 3종)
├── app.js              렌더링·인터랙션·테마/오프닝 전환·BGM
├── assets/
│   ├── photos/         원본 사진 (cover.jpg + gallery-1~9.jpg)
│   ├── thumbs/         갤러리 썸네일
│   └── paper/          인쇄물 에셋 — 종이 결 · 엠보싱 부조 · 레이스 · 시어 원단
├── tools/              개발·검수용 (배포에는 없어도 됨)
│   ├── build-single.py      단일 HTML 미리보기 만들기
│   ├── build-editor.py      editor.html 만들기 (template + 앱 인라인)
│   ├── build-zip.py         배포용 zip 만들기 (screenshots 제외)
│   ├── editor-template.html 편집기 원본 (빌드용)
│   ├── gen-paper.py         인쇄물 에셋 렌더러 (높이맵·조명 → assets/paper/*
│   │                        emboss-frame · emboss-monogram · lace-band · sheer-drape · paper-grain)
│   ├── preview-shot.py      한 화면 빠르게 렌더 (.preview/)
│   ├── preview-all.py       오프닝/클로징 한 장에 모아 비교 (.preview/)
│   ├── screenshot.py        테마×오프닝 커버 + 섹션 스크린샷 검수
│   ├── interaction-test.py  동작 자동 검사 (119개 항목)
│   └── editor-test.py       편집기 자동 검사 (45개 항목)
├── screenshots/        검수용 캡처 (배포에는 없어도 됨)
└── README.md
```

---

## 3. 빠른 시작 — 고객 한 명 받을 때 (3단계)

1. **폴더 복제** — `wedding-invitation-v2` 폴더를 `클라이언트명-청첩장`으로 복사합니다.
2. **`config.js` 수정** — 이름·날짜·장소·계좌·사진 경로를 바꿉니다. (`theme.mode`, `opening.style`도 여기서)
3. **사진 교체** — `assets/photos`의 파일을 같은 이름으로 덮어쓰거나, 새 파일명을 `config.js`에 적습니다.

> 브라우저에서 `index.html`을 열면 바로 확인됩니다.
> 카카오톡 공유·클립보드·RSVP 전송은 `https://` 주소에서만 정상 동작합니다.
>
> **코드를 열지 않고 만들려면 `editor.html`을 더블클릭하세요.** (아래 6-1 참고)

---

## 4. 테마 — 5종

```js
theme: {
  mode: 'dark',      // 'dark' | 'light' | 'wine' | 'gray' | 'mint'
  accent: '',        // 포인트 색을 직접 바꾸고 싶을 때만 '#D4B982' 처럼 입력
  browserBar: ''     // 모바일 주소창 색 (비우면 테마 기본 배경)
}
```

| 테마 | 배경 / 종이 | 본문 · 보조 | 포인트 | 액자 몰딩 | 무드 |
| --- | --- | --- | --- | --- | --- |
| `dark` | `#0C0B0A` / `#141312` | `#F4EFE6` · `#C8C0B4` | 샴페인 골드 `#D4B982` | 골드 | 고급스러운 딥 차콜 |
| `light` | `#E6E1D6` / `#FDFCF9` | `#1E1D1B` · `#5C5852` | 앤티크 골드 `#8A6B3C` | 골드 | 웜 화이트, 선명한 글씨 |
| `wine` | `#23060B` / `#3B0D17` | `#F7EDDF` · `#D8C5AE` | 앤티크 골드 `#DDBE86` | 골드 | **딥 와인 벨벳**(레퍼런스 2·3·4·6번) |
| `gray` | `#DCDDDC` / `#F7F7F5` | `#232528` · `#5B5F64` | 페터 `#565E66` | **실버** | 세련된 연그레이 에디토리얼 |
| `mint` | `#CEDFC6` / `#E6F0DF` | `#1E2A23` · `#52695A` | 세이지 `#4A7458` | 앤티크 브라스 | 차분하고 화사한 세이지 민트 |

- 바꾸는 순간 지도 약도·달력·모달·입력칸·입체 액자 색까지 **전부 함께** 바뀝니다.
- `gray`는 사진도 자동으로 **저채도(세피아 없는 모던 그레이)** 로 톤다운됩니다.

---

## 5. 시작 화면(오프닝) 8종

```js
opening: {
  style: 'emboss-frame',        // 'emboss-frame' | 'envelope' | 'ribbon-letter' | 'contact-sheet'
                                // 'polaroid' | 'lace-ribbon' | 'sheer-drape' | 'ring-binder'
  embossFrame:  { kicker: 'THE WEDDING OF', inscription: 'Save the Date' },
  envelope:     { cardTop: '', brand: '', tapLabel: 'TAP TO OPEN' },
  ribbonLetter: { script: 'Save the Date' },
  contactSheet: { label: '2027 · SEOUL · FILM 400', stock: 'KODAK 400TX · 35mm', frames: 4 },
  polaroid:     { script: 'our first day', tape: true },
  laceRibbon:   { script: 'Together with our families' },
  sheerDrape:   { script: 'Two hearts, one day' },
  ringBinder:   { label: 'WEDDING ARCHIVE' }
}
```

| 값 | 화면 | 따른 레퍼런스 |
| --- | --- | --- |
| `emboss-frame` | 종이 한 장에 **무채색 블라인드 엠보싱 프레임** + 안쪽 창에 사진, 아래 필기체 한 줄 | IMG_4106 · IMG_4074 |
| `envelope` | **아이보리 편지 봉투** — 봉투 입구로 사진 카드가 올라오고, 아래면에 타원 모노그램 엠보싱 | IMG_4067 · IMG_4070 · IMG_4101 |
| `ribbon-letter` | 순백 카드 + **가로 은빛 새틴 리본** + 중앙 세리프 이름. 사진 없는 타입 온리 | IMG_3982 |
| `contact-sheet` | 검정 시트에 **4컷 콘택트 프린트** — 필름 가장자리 인쇄·퍼포레이션·프레임 번호 | IMG_4085 |
| `polaroid` | 벽에 살짝 기울어 붙은 **폴라로이드** + 마스킹 테이프 + 손글씨 한 줄 | IMG_4086 |
| `lace-ribbon` | **레이스 테두리 + 새틴 리본 매듭 + 스티치 테두리** 카드. 사진 없는 타입 온리 | IMG_4087 |
| `sheer-drape` | **흰 시어 원단**이 화면을 채우고 중앙 창에 사진 | IMG_4090 |
| `ring-binder` | **금속 링 3개**로 묶인 아카이브 페이지 (사진 + 이탤릭 세리프) | IMG_4098 |

> 금속 광택·플라스틱 그라데이션은 쓰지 않습니다. 입체는 ① 무채색 엠보싱(위 하이라이트 · 아래 그림자, 색 변화 없음) ② 종이 섬유 결 ③ 실제 그림자 세 가지로만 냅니다.
> 엠보싱·레이스·원단은 `tools/gen-paper.py`가 **높이맵을 만들고 조명을 계산해** 렌더한 PNG/JPG입니다. 부조 에셋에는 색이 없어서 **5개 테마 어디에 올려도 그 종이의 눌림**으로 보입니다.

---

## 5-0. 하단 클로징 3종

```js
closing: {
  style: 'letter',              // 'letter' | 'polaroid' | 'editorial'
  letter:    { script: 'Thank you', line: '두 사람의 첫날을 함께해 주셔서 감사합니다.\n보내 주신 마음 오래 간직하겠습니다.' },
  polaroid:  { script: '' },     // 비우면 with love, D & H
  editorial: { fig: 'FIG.03', label: 'THE END', line: '...', photography: '', artDirection: '' }
}
```

| 값 | 화면 |
| --- | --- |
| `letter` | 모노그램 엠보싱 + 필기체 인사 + 짧은 문장 + **샴페인 새틴 리본** + 이름·날짜 |
| `polaroid` | 마지막 사진(갤러리 마지막 장)을 **폴라로이드**로 + 손글씨 사인 + 이름·날짜 |
| `editorial` | **FIG 넘버 · 사진 · 짧은 세리프 문장 · 촬영/아트디렉션 크레딧**으로 끝나는 매거진 마무리 |

- 클로징 **아래에 브랜드 푸터**(브랜드명 · 태그라인 · 인스타 링크 · 카피라이트)가 따로 있습니다. `brand.show: false`면 푸터가 사라집니다.

---

## 5-1. 신랑·신부 이름 개별 배치 (`coupleLayout`)

```js
coupleLayout: {
  groom: { align: 'center', size: 0, width: 100, offsetX: 0, offsetY: 0 },
  amp:   { align: 'center', size: 0, width: 100, offsetX: 0, offsetY: 0 },
  bride: { align: 'center', size: 0, width: 100, offsetX: 0, offsetY: 0 }
}
```

| 키 | 뜻 | 예 |
| --- | --- | --- |
| `align` | 이름 정렬 `left` · `center` · `right` | 신랑은 왼쪽, 신부는 오른쪽 |
| `size` | 글자 크기(px). **0이면 커버 기본 크기** | 신랑 `30`, 신부 `16` |
| `width` | 이름이 움직일 수 있는 **가로 범위(%)** | `60`이면 그 60% 안에서만 정렬 |
| `offsetX` / `offsetY` | 좌우 · 상하 미세 이동(px, 음수 가능) | 신부 `offsetY: 12` |

- 적용되는 커버: `emboss-frame` · `envelope` · `ribbon-letter` · `lace-ribbon` · `sheer-drape` · `ring-binder`
  (`contact-sheet` · `polaroid`는 이름이 작은 캡션 한 줄이라 `&`와 함께 고정 배치입니다)
- 편집기 `12. 이름 배치` 섹션에서 **신랑 / & / 신부 각각** 정렬 칩 + 크기·범위·이동 값을 바꾸면 미리보기에 즉시 반영되고, `config.js`·완성본 HTML에도 그대로 들어갑니다.

---

## 6. 사업자용 미리보기 전환 바

```js
demoMode: true    // ★ 고객에게 납품할 때는 false 로 바꾸세요
```

- 화면 아래에 **THEME(다크/라이트/와인/그레이/민트)** · **OPENING(8종)** · **END(클로징 3종)** 칩이 뜹니다. 클로징 칩을 누르면 그 자리로 스크롤됩니다.
- 스마트폰에서 **한 번 눌러** 시안을 바로 비교할 수 있고, 고른 값은 그 폰에 기억됩니다.
- `false`로 바꾸면 바가 사라지고, 바 자리 여백도 함께 사라집니다.
- 납품 전 체크: `demoMode: false` → 새로고침 → 화면 아래에 아무것도 없는지 확인.

---

## 6-1. 웹 편집기 `editor.html` — 코드 없이 만들기

`editor.html`을 **더블클릭**하면 브라우저에서 바로 열립니다(파일 하나로 동작, 인터넷은 폰트만 사용).

| 영역 | 내용 |
| --- | --- |
| 왼쪽 폼 (12섹션) | ① 테마 5종 · 오프닝 8종 · 클로징 3종 ② 예식 정보 ③ 신랑·신부·혼주 ④ 초대의 글 ⑤ 사진 ⑥ 오시는 길 ⑦ 안내 카드 ⑧ 계좌 ⑨ RSVP ⑩ BGM ⑪ 브랜드·공유 ⑫ **이름 배치** |
| 오른쪽 미리보기 | 실제 청첩장이 **390×844 폰 프레임**에 실시간 반영. 상단 칩으로 커버/예식/달력/계좌 위치로 바로 이동 |
| 상단 버튼 | **임시저장** · **초기화** · **config.js 받기** · **완성본 HTML 받기** |

**이름 배치(⑫)**: 신랑 · `&` · 신부마다 `◀ 좌측 / 가운데 / 우측 ▶` 칩과 크기(px)·범위(%)·좌우/상하 이동을 따로 넣을 수 있습니다. `이름 배치 기본값으로` 버튼으로 되돌립니다.
**사진**: `＋ 사진 추가`로 여러 장을 한 번에 올리고 ↑↓로 순서 변경, ✕로 삭제.
**BGM**: 내장곡 3종 중 고르거나 `＋ MP3 · M4A 파일 첨부`.

내보내기 결과

| 버튼 | 결과 | 쓰는 법 |
| --- | --- | --- |
| `config.js 받기` | 지금 설정이 들어간 `config.js` | 이 파일로 기존 `config.js`를 덮어쓰고 `index.html`과 함께 배포 |
| `완성본 HTML 받기` | 사진·CSS·JS가 모두 들어간 **단일 HTML** | 올리면 청첩장이 완성됩니다(가장 간단) |

> 업로드한 사진·음원은 base64로 결과물 안에 들어갑니다. 사진이 많으면 파일이 커지므로,
> 용량을 줄이려면 사진을 `assets/photos`에 넣고 `config.js`에 경로를 적는 방식(1~3단계)을 쓰세요.
> `editor.html`은 빌드 산출물입니다. 디자인·기능을 고친 뒤에는 `python3 tools/build-editor.py`로 다시 만들어 주세요.

---

## 7. 글씨 가독성 (검증 수치)

| 테마 | 본문 | 보조 | 흐린 안내문 | 포인트 | 최소 대비 |
| --- | --- | --- | --- | --- | --- |
| 다크 | `#F4EFE6` **16.2:1** | `#DFD7C9` 13.0:1 | `#C8C0B4` 10.3:1 | `#D4B982` 9.8:1 | 9.8 |
| 라이트 | `#1E1D1B` **16.4:1** | `#3A3630` 11.7:1 | `#5C5852` 6.9:1 | `#8A6B3C` 4.8:1 | 4.8 |
| 와인 | `#F7EDDF` **14.4:1** | `#EADCC9` 12.4:1 | `#D8C5AE` 10.0:1 | `#DDBE86` 9.4:1 | 9.4 |
| 그레이 | `#232528` **14.3:1** | `#3C4045` 9.7:1 | `#5B5F64` 6.0:1 | `#565E66` 5.4:1 | 5.4 |
| 민트 | `#1E2A23` **14.1:1** | `#33463B` 9.6:1 | `#52695A` 5.5:1 | `#4A7458` 4.7:1 | 4.7 |

WCAG AA 기준(일반 텍스트 4.5:1)을 **5개 테마 전부 통과**합니다. `interaction-test.py`가 테마별로 실제 렌더 색을 읽어 계산해 검사합니다.

---

## 8. `config.js` 항목 정리

| 키 | 설명 | 예시 |
| --- | --- | --- |
| `demoMode` | 전환 바 표시. 납품 시 `false` | `true` |
| `meta.title` / `description` | 탭 제목 / 공유 카드 문구 | `'김도윤 · 이하윤 결혼합니다'` |
| `meta.url` | 배포 후 실제 주소 | `'https://invite.example.com/doyun'` |
| `theme.mode` | `'dark'` `'light'` `'wine'` `'gray'` `'mint'` | `'wine'` |
| `opening.style` | 시작 화면 5종 | `'baroque-booth'` |
| `opening.baroqueBooth` | `{ script, tapLabel, cuts }` | `cuts: 3` |
| `opening.editorialCollage` | `{ script, typeKicker, photoCaption, dressCodeLabel, timeline[], dressCode[] }` | — |
| **`coupleLayout`** | 신랑·&·신부 이름 개별 배치 | 아래 5-1 |
| `cover.kicker` / `title` | 커버 상단 문구 | `'THE WEDDING OF'` |
| `cover.photo` | 커버 사진 | `'assets/photos/cover.jpg'` |
| `groom` / `bride` | 이름·영문명·관계·연락처·부모님 | — |
| `wedding.dateISO` | **예식 일시 (필수 형식)** | `'2027-05-15T13:00:00+09:00'` |
| `wedding.venue` / `hall` | 예식장 / 홀 | `'더 채플 서울'` / `'3층 그레이스홀'` |
| `wedding.address` / `addressDetail` | 주소 | `'서울특별시 강남구 언주로 508'` |
| `wedding.lat` / `lng` / `mapQuery` | 지도 링크용 | `37.5045` / `127.0390` |
| `invitation.quote` / `quoteBy` / `message` | 초대의 글 (줄바꿈 `\n`) | — |
| `gallery[]` | `{ src, thumb, alt }` 배열 | 9장 이하 권장 |
| `info[]` | 안내 카드 + 식사·주차 모달 `{icon,title,text}` | `meal·parking·camera·dress·info·gift` |
| `location.transit[]` | 교통 안내 `{icon,label,text}` | `subway·bus·shuttle·car·walk` |
| `accounts.groom[]` / `bride[]` | `{holder, bank, number, relation}` | 관계 `부`·`모` |
| `rsvp.enabled` / `endpoint` / `googleFormUrl` | 참석 여부 폼 | 비우면 데모 |
| `bgm.track` / `customAudioDataUrl` / `url` | 내장곡 3종 · 첨부 음원 · mp3 주소 | `'piano'` |
| `share.kakaoKey` | 카카오 JavaScript 키 | `''` |
| `brand` | 푸터 상호·태그라인·저작권 | — |

---

## 9. 검수 도구

```bash
cd work/wedding-invitation-v2

# 1) 화면 캡처 — 테마 5종 × 오프닝 5종 커버 + 주요 섹션 + 모달 → screenshots/
python3 tools/screenshot.py

# 2) 동작 검사 — 테마 5종·오프닝 5종·바로크 탭 공개·이름 배치·탭·모달·갤러리·RSVP·BGM·대비 (76항목)
python3 tools/interaction-test.py

# 3) 파일 하나짜리 미리보기 → downloads/wedding-v2-sample.html
python3 tools/build-single.py

# 4) 편집기 다시 만들기 → editor.html (+ downloads/wedding-v2-editor.html)
python3 tools/build-editor.py

# 5) 편집기 동작 검사 — 미리보기·테마·오프닝·이름 배치·사진·음원·내보내기·임시저장 (41항목)
python3 tools/editor-test.py

# 6) 배포용 zip → downloads/wedding-v2-template.zip
python3 tools/build-zip.py

# (선택) 액자 장식·비율을 고칠 때 — 에셋 재생성 (약 70초)
python3 tools/gen-frame.py
```

최근 검수 결과

| 검사 | 결과 |
| --- | --- |
| 청첩장 동작 (`interaction-test.py`) | **76/76 통과** · 테마 5종 대비 AA · 오프닝 5종 · 바로크 탭 공개 · 이름 배치 · 콘솔 오류 0 · 가로 스크롤 없음(390px) |
| 편집기 동작 (`editor-test.py`) | **41/41 통과** · 12섹션 · 테마/오프닝 각 5종 · 이름 배치 실시간 반영 · 내보내기 값 확인 |
| 내보낸 `config.js` / 완성본 HTML | 새 테마·오프닝·이름 배치 반영 · `demoMode: false` · `file://`에서 정상 실행 |

---

## 10. 배포

1. 폴더 안의 `index.html`·`config.js`·`style.css`·`app.js`·`assets/`를 그대로 업로드합니다.
2. GitHub Pages: 저장소에 올린 뒤 Settings → Pages → Branch `main` / root.
3. Netlify: 폴더를 드래그&드롭.
4. 배포 주소가 나오면 `config.js`의 `meta.url`에 넣고 다시 올리면 공유 카드가 정확해집니다.

---

## 11. 자주 있는 질문

**Q. 와인 톤으로 납품하려면?**
`theme.mode: 'wine'` 한 줄이면 됩니다. 바뀌는 순간 액자 몰딩·지도·달력 색까지 함께 바뀝니다.

**Q. 이름을 비대칭으로 크게 배치하고 싶어요.**
`coupleLayout`에서 신랑·신부의 `size`·`align`·`width`를 다르게 주면 됩니다. 예) 신랑 `align:'left', size:32`, 신부 `align:'right', size:18, offsetY:16`.

**Q. 바로크 스트립 사진 수를 바꾸려면?**
`opening.baroqueBooth.cuts`를 1~4로 바꿉니다. 사진은 `cover.photo` 다음으로 갤러리 사진이 순서대로 쓰입니다.

**Q. 사진 비율이 안 맞아 보여요.**
커버는 `cover.photo` 한 장을 각 오프닝이 알아서 잘라 씁니다(중앙 기준). 세로 인물 사진을 권장합니다.

**Q. RSVP가 실제로 전송되게 하려면?**
[Formspree](https://formspree.io)에서 폼을 만들고 `rsvp.endpoint`에 주소를 넣습니다.

**Q. BGM을 실제 음원으로?**
① `editor.html`에서 `MP3 · M4A 파일 첨부` ② `bgm.url` ③ 내장곡(피아노/오르골·하프/왈츠).

---

© YEGENIE STUDIO — MOBILE WEDDING INVITATION
