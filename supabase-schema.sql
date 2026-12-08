-- 모바일 청첩장 플랫폼 스키마 (wedding-invitation / ucdeodksgjkwmqfqojib)
-- 1) 테이블
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text unique,
  status text not null default 'draft',
  theme text not null default 'light',
  opening text not null default 'tv',
  closing text not null default 'letter',
  data jsonb not null default '{}'::jsonb,
  expires_at date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  side text,
  name text not null,
  attending text,
  guests int default 1,
  meal text,
  created_at timestamptz default now()
);

create table if not exists public.guestbook (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  name text,
  message text not null,
  created_at timestamptz default now()
);

create table if not exists public.hearts (
  invitation_id uuid primary key references public.invitations(id) on delete cascade,
  count int not null default 0
);

create index if not exists invitations_user_id_idx on public.invitations (user_id);
create index if not exists rsvps_invitation_id_idx on public.rsvps (invitation_id);
create index if not exists guestbook_invitation_id_idx on public.guestbook (invitation_id);

-- 2) updated_at 자동 갱신
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists invitations_set_updated_at on public.invitations;
create trigger invitations_set_updated_at
  before update on public.invitations
  for each row execute function public.set_updated_at();

-- 3) RLS
alter table public.invitations enable row level security;
drop policy if exists "owner rw" on public.invitations;
create policy "owner rw" on public.invitations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "public read published" on public.invitations;
create policy "public read published" on public.invitations
  for select using (status = 'published');

alter table public.rsvps enable row level security;
drop policy if exists "anyone can insert" on public.rsvps;
create policy "anyone can insert" on public.rsvps for insert with check (true);
drop policy if exists "owner can read" on public.rsvps;
create policy "owner can read" on public.rsvps for select
  using (exists (select 1 from public.invitations i
                 where i.id = rsvps.invitation_id and i.user_id = auth.uid()));

alter table public.guestbook enable row level security;
drop policy if exists "anyone can insert guestbook" on public.guestbook;
create policy "anyone can insert guestbook" on public.guestbook for insert with check (true);
drop policy if exists "public read published guestbook" on public.guestbook;
create policy "public read published guestbook" on public.guestbook for select
  using (exists (select 1 from public.invitations i
                 where i.id = guestbook.invitation_id and i.status = 'published'));
drop policy if exists "owner can read guestbook" on public.guestbook;
create policy "owner can read guestbook" on public.guestbook for select
  using (exists (select 1 from public.invitations i
                 where i.id = guestbook.invitation_id and i.user_id = auth.uid()));
drop policy if exists "owner can delete guestbook" on public.guestbook;
create policy "owner can delete guestbook" on public.guestbook for delete
  using (exists (select 1 from public.invitations i
                 where i.id = guestbook.invitation_id and i.user_id = auth.uid()));

alter table public.hearts enable row level security;
drop policy if exists "public read hearts" on public.hearts;
create policy "public read hearts" on public.hearts for select
  using (exists (select 1 from public.invitations i
                 where i.id = hearts.invitation_id and i.status = 'published'));

-- 4) 하트 카운트 RPC (security definer)
create or replace function public.add_heart(invitation_id uuid)
returns int
language sql
security definer
set search_path = public
as $$
  insert into public.hearts (invitation_id, count)
  values ($1, 1)
  on conflict (invitation_id) do update set count = public.hearts.count + 1
  returning count;
$$;

grant execute on function public.add_heart(uuid) to anon, authenticated;

-- 5) 권한
grant select, insert, update, delete on public.invitations to anon, authenticated;
grant select, insert on public.rsvps to anon, authenticated;
grant select, insert, delete on public.guestbook to anon, authenticated;
grant select on public.hearts to anon, authenticated;

-- 6) Storage 버킷 photos (public read)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 10485760,
        array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true;

drop policy if exists "photos public read" on storage.objects;
create policy "photos public read" on storage.objects
  for select using (bucket_id = 'photos');

drop policy if exists "photos owner insert" on storage.objects;
create policy "photos owner insert" on storage.objects
  for insert with check (bucket_id = 'photos'
    and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "photos owner update" on storage.objects;
create policy "photos owner update" on storage.objects
  for update using (bucket_id = 'photos'
    and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "photos owner delete" on storage.objects;
create policy "photos owner delete" on storage.objects
  for delete using (bucket_id = 'photos'
    and auth.uid()::text = (storage.foldername(name))[1]);
