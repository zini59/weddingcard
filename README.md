# 모바일 청첩장 플랫폼 — 프런트엔드

아워스페이퍼와 같은 형태의 모바일 청첩장 서비스 화면입니다. 백엔드는 Supabase(`ucdeodksgjkwmfqojib`)에 이미 세팅되어 있고, 이 폴더는 그 위에서 도는 정적 사이트입니다.


## 2026-12-08 v5 — 템플릿 4종 · 오프닝 분리

- **템플릿 4종**(`tv` 레트로 TV · `editorial` 에디토리얼 · `lettering` 레터링 · `noir` 느와르):
  표지뿐 아니라 초대의 글·예식 안내·갤러리·마음 전하기·마무리까지 하단 영역이 한 벌로 바뀝니다.
  (`template/templates.css` 가 템플릿별 레이어, `html[data-template="…"]` 로 전환)
- **오프닝 4종**(`veil` · `curtain` · `fade` · `none`): 청첩장을 열 때 처음 나타나는 '열리는 화면'.
  표지/하단을 정하는 '템플릿'과 이름을 분리했습니다. (데이터: `theme.template`, `theme.openingEffect`)
- **배경음악 4곡 내장** (`template/assets/bgm/*.mp3`, 각 45초 루프) + 직접 등록(파일 업로드 · 주소).
- **스케치 아이콘 켜고 끄기** — 전체 토글 + 자리별(표지·초대의 글·예식 안내·예식일·마무리) 선택.
- 삭제: 레트로 스냅 · 빈티지 저널 · 드레스코드 · 추가 블록(섹션 추가). 예전 데이터의 `snap/frame/journal/type` 값은
  `tv/editorial/lettering` 으로 자동 변환됩니다(`data-model.js` 의 `TEMPLATE_ALIAS`).
- 레트로 TV 프레임을 새로 제작(버튼 2개 · 앤틱 브론즈 · 플루티드 다이얼 · OPEN INVITATION 버튼 제거).
  원본·이전 프레임은 `tools/tv-frame/backup/` 에 보관.
- 활자는 필기체(Pinyon Script)를 빼고 Cormorant Garamond 세리프 이탤릭으로 통일, 작은 글씨를 12~15px 로 올렸습니다.

## 파일 구성

```
index.html            랜딩 (템플릿 소개 · 가격 · 시작하기)
login.html            로그인 / 회원가입 (이메일 + 비밀번호)
app.html              앱 셸 (#/dashboard, #/editor/{id}, #/rsvp/{id})
app.css               대시보드 · 편집기 · RSVP 스타일
app.js                해시 라우터, 편집기, 발행, RSVP 대시보드
w.html                공개 청첩장 (?s={slug})
w.js                  공개 청첩장 데이터 로딩 · 방명록 · 하트 · RSVP 저장
w-extra.css           방명록 · 하트 · 인트로 · 404 스타일
data-model.js         invitations.data 구조 · 기본값 · 템플릿 config 변환 (편집기/공개 공용)
supabase-config.js    Supabase URL / anon key
template/             기존 청첩장 렌더러 (app.js, style.css, config.js, assets/)
demo/                 예전 시연 페이지 → 지금은 template/preview.html 로 안내
screenshots/          검증 스크린샷
```

## 주소

| 화면 | 주소 |
|---|---|
| 랜딩 | `/index.html` |
| 로그인 | `/login.html` |
| 대시보드 | `/app.html#/dashboard` |
| 편집기 | `/app.html#/editor/{invitation_id}` |
| 참석 응답 | `/app.html#/rsvp/{invitation_id}` |
| 공개 청첩장 | `/w.html?s={slug}` |
| 데모 (DB 없이) | `/app.html?demo=1#/editor/demo`, `/w.html?demo=1` |
| 템플릿 데모 | `/template/preview.html` (오프닝·테마·클로징 즉시 전환) |


## 디자인 (v3 · Atelier)

- **톤**: 아이보리 종이 위에 인쇄한 느낌. 금속 광택·장식 그라데이션·일러스트 장식은 쓰지 않습니다. 여백, 1px 괘선, 활자 크기 차이로만 밀도를 냅니다.
- **서체**: 제목 `Cormorant Garamond` + `Noto Serif KR`(200~400), 작은 라벨·본문 `Pretendard`. 손글씨는 Cormorant 이탤릭만 사용합니다(Pinyon Script 제거).
- **테마 7종**: 와인(`wine`, 기본) · 블랙(`charcoal`) · 딥그린(`forest`) · 딥네이비(`navy`) · 아이보리(`light`) · 포그(`gray`) · 세이지(`mint`). 딥 톤 테마는 크림 섹션과 교차하는 컬러 블로킹으로 짜입니다.
- **오프닝 6종**: `editorial`(사진 위 스크립트 레터링) · `frame`(빈티지 저널 `The WEDDING day`) · `tv`(레트로 TV — 브라운관 화면 속 사진) · `type`(사진 없는 레터링 표지) · `snap`(레트로 폴라로이드) · `noir`(딥 컬러 블록+얇은 괘선).
  - `tv`는 CSS 도형이 아니라 **실사 프레임 이미지**를 씁니다: `template/assets/retro-tv-frame.png`(+`.webp`, 1100px). 브라운관 화면과 바깥 배경을 알파로 뚫어 두고, 그 구멍 뒤에 고객 사진을 깔아 유리 반사·주사선·비네팅을 얹습니다. 화면 좌표는 `tools/tv-frame/build_frame.py`가 원본에서 다시 계산해 `tools/tv-frame/screen-rect.json`으로 남기며, `editorial.css`의 `.cv-tv__glass`(left/top/width/height %)와 맞춰져 있습니다. 원본을 바꾸려면 `tools/tv-frame/`의 스크립트로 재생성하세요.
  - 표지를 처음 열면 브라운관이 켜지는 1.15초 애니메이션(`cvTv*` 키프레임)이 한 번 재생되고, TV를 누르면 다시 켜집니다. JS가 `.cv-tv.is-power`를 붙이는 순간 재생되며, 공개 페이지 인트로(`.w-intro`)가 켜져 있으면 베일이 걷힌 뒤(`w-intro-closed` 이벤트)에 켜집니다. 편집기 미리보기에서 재렌더될 때는 재생하지 않아 깜빡이지 않습니다. `prefers-reduced-motion`에서는 생략.
  - v2 값(`emboss-frame`, `envelope`, `ribbon-letter`, `contact-sheet`, `polaroid`, `lace-ribbon`, `sheer-drape`, `ring-binder`)은 `template/app.js`의 `OPENING_ALIAS`가 새 값으로 옮겨 줍니다. 저장된 청첩장이 깨지지 않습니다.
  - 목록에서 빠진 `arch`(아치 스플릿)도 같은 `OPENING_ALIAS`에서 `editorial`로 대체됩니다(`initials`→`arch`를 쓰던 `lace-ribbon` 포함).
- **클로징 3종**: `letter`(레터) · `polaroid`(포토) · `editorial`(매거진).
- **디자인 레이어**: `template/editorial.css` (딥 컬러 블로킹 · 보도니/핀욘 레터링 · 판화 스케치)
- **섹션 추가 블록 3종**: 편집기 `항목 구성`의 **[＋ 섹션 추가]**로 원하는 위치에 끼워 넣습니다.
  - `form` 신청 폼 — 안내 문장 + 테두리 버튼. `url`이 있으면 외부 신청서(구글폼 등)를 새 창으로 열고, 비우면 이 청첩장의 RSVP로 이동
  - `contactcard` 연락처 봉투 — 봉투 그림 속 전화번호(`tel:` 링크) + `with love` 레터링
  - `dresscode` 드레스코드 스와치 — 붓 터치 색 견본 2~3개 + 안내 문구
  - 세 블록 모두 `data.<키>.enabled`로 출력 여부를 정하고 `data.sections`에 넣은 순서대로 나옵니다.
- **미리보기**: `/template/preview.html` — 아래 전환 바에서 오프닝·테마·클로징을 즉시 비교. 주소로도 지정할 수 있습니다(`?opening=tv&theme=wine&closing=editorial`, 전환 바 없이 `&clean`, 추가 블록 세 개를 한 번에 보려면 `&blocks=1`).
- **샘플 사진**: Pexels 무료 라이선스(출처는 `assets/photos/CREDITS.md`).

## 동작 방식

- **데이터**: `invitations.data`(jsonb) 한 덩어리에 모든 편집 값을 담습니다. 구조와 기본값은 `data-model.js`의 `DEFAULT_DATA` 하나만 고치면 됩니다.
- **자동 저장**: 입력 후 1.5초 디바운스로 `invitations` 행을 update (`data`, `theme`, `opening`, `closing`). 우상단에 `저장 중… / 저장됨 / 저장 실패`가 표시됩니다.
- **미리보기**: 편집기 왼쪽 폰 목업 iframe은 `w.html?preview=1&draft={id}`를 열고, 부모가 `postMessage({type:'wedding-config', config, data})`로 편집 중 데이터를 전달합니다. 미리보기는 저장하지 않습니다.
- **발행**: slug(소문자·숫자·하이픈 3~30자) 중복 검사 → `status='published'`, `expires_at = 예식일 + 60일` → `https://…/w.html?s={slug}` 표시·복사.
- **공개 페이지**: `?s={slug}`로 발행된 행만 조회(RLS) → `dataToConfig()`로 기존 템플릿 config로 변환 → `template/app.js`로 렌더 → `data.sections` 순서·표시 여부 적용(`window.__wApplySections`가 노드를 다시 배치), 방명록·하트·RSVP를 Supabase에 저장.
- **섹션 순서 호환**: `data.sections`가 없는 예전 청첩장은 `normalizeSections()`가 기본 항목을 원래 자리에 채웁니다(프로그램은 `dday` 바로 뒤). `opt:true` 블록(폼·봉투·드레스코드)은 자동으로 채우지 않습니다 — 편집기에서 넣은 것만 남습니다.
- **RSVP 대시보드**: 참석/불참/미정 카운트, 인원 합계, 응답 표, CSV(UTF-8 BOM) 내려받기, 방명록 삭제.
- **데모 모드**: `?demo=1`이면 Supabase를 부르지 않고 메모리 샘플 데이터로 모든 화면이 동작합니다. (검증은 전부 이 모드로 했습니다 — 실제 사용자 행을 만들지 않기 위해)

## 로컬에서 보기

```bash
python3 -m http.server 8000 -d work/wedding-platform
# http://localhost:8000/index.html
# http://localhost:8000/app.html?demo=1#/editor/demo
# http://localhost:8000/w.html?demo=1
```

## 배포 (GitHub Pages `zini59/weddingcard`)

루트에 아래 파일을 그대로 올리면 됩니다.

```
index.html  login.html  app.html  app.js  app.css
w.html  w.js  w-extra.css  data-model.js  supabase-config.js
template/   demo/   .nojekyll
```

- `work/deploy-weddingcard/`의 기존 배포본은 `demo/`로 복사해 두었습니다. 루트에서 지워도 `demo/index.html`은 그대로 열립니다.
- Supabase Auth의 Site URL / Redirect URLs에 `https://zini59.github.io/weddingcard/**`가 이미 등록되어 있습니다(가입 확인 메일 링크용).
- 커스텀 도메인을 붙이면 Supabase Auth의 Redirect URLs에 그 도메인도 추가해야 확인 메일 링크가 열립니다.

## 남은 한계 (백엔드는 있으나 화면에서 아직 안 하는 것)

- **사진 업로드**: Storage(`photos`) 업로드는 구현되어 있으나(로그인 상태), 이 개발 환경에서는 외부 네트워크가 막혀 실제 업로드·표시는 확인하지 못했습니다. 실패 시 "주소로 넣기"로 대체할 수 있습니다.
- **예식장 검색**: 실제 장소 API 연동이 아니라 예시 목록 + 직접 입력입니다(`openVenueSearch`).
- **이름 순서 / 이름 표기**: 값은 저장되지만 기존 렌더러가 '신랑 먼저 · 이름 전체'로 그려서 화면에는 아직 반영되지 않습니다.
- **성·이름 직접 지정, 별명**: 입력 UI와 저장만 있고 렌더러 반영은 미구현.
- **slug 중복 검사**: RLS 때문에 다른 사람의 *미발행* 초안과 겹치는지는 조회로 알 수 없습니다. 발행 시 unique 제약(23505)으로 걸러 "이미 쓰는 주소예요"로 안내합니다.
- **OG 태그**: 정적 페이지라 카카오톡 공유 미리보기 카드가 항상 기본값입니다. (추후 Edge Function 필요)
- **이메일 확인**: Supabase 기본 설정(Confirm email ON)이라 가입 후 메일 확인이 필요합니다.
