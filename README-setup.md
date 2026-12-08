# Supabase 백엔드 세팅 기록 (2026-12-05)

프로젝트: `wedding-invitation` / ref `ucdeodksgjkwmqfqojib` / URL `https://ucdeodksgjkwmqfqojib.supabase.co`
조직 `zini`, 리전 ap-northeast-1, 무료 플랜.

## 1. 프런트 연동용 키
- 파일: `work/wedding-platform/supabase-config.js`
- 내용: `window.SUPABASE_URL`, `window.SUPABASE_ANON_KEY` (anon/public, 응답 없음 실패 없이 REST 200 확인)
- service_role 키는 어디에도 저장·기록하지 않았다. 서버 측 작업(관리자 일괄 수정 등)이 필요하면 별도로 요청할 것.
- 대시보드에서 새 publishable 키(`sb_publishable_...`)는 아직 만들지 않았고, 레거시 anon JWT를 쓴다(현재 supabase-js v2와 호환).

## 2. 테이블 (public)
| 테이블 | 주요 컬럼 |
|---|---|
| `invitations` | id uuid PK, user_id → auth.users, slug text unique, status('draft'/'published'), theme, opening, closing, data jsonb, expires_at date, created_at, updated_at |
| `rsvps` | id, invitation_id → invitations, side, name, attending, guests, meal, created_at |
| `guestbook` | id, invitation_id, name, message, created_at |
| `hearts` | invitation_id PK → invitations, count int |

- 인덱스: invitations(user_id), rsvps(invitation_id), guestbook(invitation_id)
- 트리거 `invitations_set_updated_at`: UPDATE 시 updated_at = now() (함수 `public.set_updated_at`, search_path 고정)

## 3. RLS 정책
- `invitations`: `owner rw`(for all, auth.uid() = user_id), `public read published`(select, status='published')
- `rsvps`: `anyone can insert`(insert, true), `owner can read`(select, 청첩장 소유자)
- `guestbook`: `anyone can insert guestbook`, `public read published guestbook`(발행된 청첩장만 공개 읽기), `owner can read guestbook`, `owner can delete guestbook`
- `hearts`: `public read hearts`(발행된 청첩장만 읽기). insert/update는 아래 RPC로만.
- 모든 테이블 RLS 활성화. anon 역할 grant 부여(invitations 전체, rsvps select/insert, guestbook select/insert/delete, hearts select).

## 4. RPC
```sql
select public.add_heart('<invitation_id>');  -- count+1 후 새 count 반환, security definer
```
- supabase-js: `supabase.rpc('add_heart', { invitation_id: id })`
- 함수명/파라미터명이 같아 SQL 함수($1)로 작성했다.

## 5. Storage
- 버킷 `photos` (public read), 파일 크기 제한 10MB, 허용 MIME `image/jpeg,image/png,image/webp,image/gif`
- 경로 규칙 `{user_id}/{invitation_id}/{filename}`
- 정책 4개: public read / owner insert·update·delete (`auth.uid()::text = (storage.foldername(name))[1]`)
- 업로드 예: `supabase.storage.from('photos').upload(`${user.id}/${invId}/${file.name}`, file)`
- 공개 URL: `https://ucdeodksgjkwmqfqojib.supabase.co/storage/v1/object/public/photos/{path}`

## 6. Auth 설정
- Site URL: `https://zini59.github.io/weddingcard/`
- Redirect URLs(2개): `https://zini59.github.io/weddingcard/**`, `http://localhost:8000/**`
- Email 프로바이더 활성, `Allow new users to sign up` 켜짐, `Confirm email` 켜짐(기본값 유지 — 가입 후 메일 확인 필요)
- 매직링크를 쓰려면 `login.html`에서 `signInWithOtp({ email, options: { emailRedirectTo } })`의 리다이렉트가 위 허용 목록 안이어야 함.

## 7. 검증 결과 (anon 키로 직접 호출)
| 확인 | 결과 |
|---|---|
| GET /rest/v1/invitations?select=id | 200 `[]` |
| GET /rest/v1/rsvps?select=id | 200 `[]` |
| GET /rest/v1/guestbook?select=id | 200 `[]` |
| GET /rest/v1/hearts?select=invitation_id | 200 `[]` |
| POST /rest/v1/rpc/add_heart (없는 id) | 409 FK 오류 → 함수 노출·실행 정상 |
| POST /rest/v1/rsvps (없는 invitation_id) | 409 FK 오류 → anon insert 허용됨(RLS 통과) |
| POST /rest/v1/invitations (anon) | 401 RLS 위반 → 소유자만 쓰기 |
| GET /storage/v1/object/public/photos/none.png | 400(없는 객체, 버킷 경로 정상) |
| Table Editor | invitations·rsvps·guestbook·hearts 4개 표시 |
| Storage | photos Public, 정책 4개 표시 |

보안 어드바이저: 오류 0 / 경고 6 (모두 설계상 의도된 것)
1. guestbook·rsvps insert `with check (true)` — 익명 응답 접수용
2. `storage.photos` public read 정책으로 버킷 목록 조회 가능 — 공개 사진이라 허용(파일명 추측 열거만 가능)
3. `add_heart` security definer가 anon/authenticated에 열려 있음 — 설계상 공개 하트용
(처음 있던 `set_updated_at` search_path 경고는 search_path 고정으로 해소)

## 8. 다음 작업(프런트엔드)에 넘길 메모
- `supabase-config.js`를 정적 사이트 루트에 복사하고 모든 페이지에서 supabase-js CDN 다음에 로드.
- `work/wedding-invitation-v2/`(index.html, editor.html, app.js, config.js, style.css)가 기존 템플릿 시안. 아직 supabase 참조 없음.
- 발행 시 `status='published'` + slug 중복검사(unique 제약), `expires_at`은 예식일+60일을 프런트에서 계산해 저장.
- RSVP/방명록은 비로그인 insert이므로 `invitation_id`를 공개 청첩장 데이터에서 받아 그대로 넣으면 됨. 응답 대시보드는 로그인 소유자만 조회 가능.
- 하트는 RPC 호출 후 반환값(count)으로 표시 갱신.
- 테마 후보: dark|light|wine|gray|mint, 오프닝 emboss-frame, 클로징 letter (기본값 그대로).
