-- فسحة — مخطط قاعدة البيانات
-- الصقه كاملاً في Supabase: SQL Editor ثم New query ثم Run. آمن للتشغيل أكثر من مرة.

-- ── الجداول ─────────────────────────────────────────────
create table if not exists public.content (
  id           text primary key,
  title        text not null,
  subtitle     text,
  category     text not null check (category in ('stories','prophets','nasheeds','quran','podcast','lessons','letters')),
  duration     text,
  age_min      int,
  age_max      int,
  is_premium   boolean not null default false,
  emoji        text,
  cover_color  text,
  description  text,
  body         text,
  audio_url    text,
  voice_id     text,
  sort_order   int,
  is_new       boolean not null default false,
  is_trending  boolean not null default false,
  created_at   timestamptz not null default now()
);

create table if not exists public.letter_audio (
  letter_id   text primary key,
  audio_url   text not null,
  updated_at  timestamptz not null default now()
);

create table if not exists public.images (
  key         text primary key,
  url         text not null,
  updated_at  timestamptz not null default now()
);

alter table public.content add column if not exists image_url text;

-- المسودات: تظهر في لوحة التحكم فقط حتى تُنشر
alter table public.content add column if not exists status text not null default 'published';
alter table public.content drop constraint if exists content_status_check;
alter table public.content add constraint content_status_check check (status in ('published','draft'));
alter table public.content drop constraint if exists content_category_check;
alter table public.content add constraint content_category_check check (category in ('stories','prophets','nasheeds','quran','podcast','lessons','letters'));

-- عمر التطبيق من 2 إلى 10 سنوات
update public.content set age_max = 10 where age_max > 10;

-- بنك أسئلة الألعاب
create table if not exists public.game_questions (
  id          text primary key,
  question    text not null,
  emoji       text,
  image_url   text,
  audio_url   text,
  choices     jsonb not null,
  answer      int not null check (answer >= 0),
  skill       text not null,
  age_min     int not null default 2,
  age_max     int not null default 10,
  status      text not null default 'published' check (status in ('published','draft')),
  created_at  timestamptz not null default now(),
  check (jsonb_typeof(choices) = 'array' and answer < jsonb_array_length(choices)),
  check (age_min <= age_max)
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- ── دالة التحقق من المشرف ────────────────────────────────
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ── صلاحيات الصفوف (RLS) ─────────────────────────────────
alter table public.content      enable row level security;
alter table public.letter_audio enable row level security;
alter table public.admins       enable row level security;
alter table public.images       enable row level security;

drop policy if exists "images read"  on public.images;
drop policy if exists "images write" on public.images;
create policy "images read"  on public.images for select to anon, authenticated using (true);
create policy "images write" on public.images for all    to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "content read"   on public.content;
drop policy if exists "content write"  on public.content;
create policy "content read"  on public.content for select to anon, authenticated using (status = 'published' or public.is_admin());
create policy "content write" on public.content for all    to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.game_questions enable row level security;
drop policy if exists "questions read"  on public.game_questions;
drop policy if exists "questions write" on public.game_questions;
create policy "questions read"  on public.game_questions for select to anon, authenticated using (status = 'published' or public.is_admin());
create policy "questions write" on public.game_questions for all    to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "letter_audio read"  on public.letter_audio;
drop policy if exists "letter_audio write" on public.letter_audio;
create policy "letter_audio read"  on public.letter_audio for select to anon, authenticated using (true);
create policy "letter_audio write" on public.letter_audio for all    to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins self read" on public.admins;
create policy "admins self read" on public.admins for select to authenticated using (user_id = auth.uid());

-- ── حسابات الأهل: الأطفال وتقدّمهم ───────────────────────
-- نحفظ أقل ما يمكن عن الطفل: اسم الدلع والعمر والصورة والاهتمامات فقط.
create table if not exists public.children (
  id          uuid primary key default gen_random_uuid(),
  parent_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nickname    text not null check (char_length(btrim(nickname)) between 1 and 30),
  age         int  not null check (age between 2 and 10),
  avatar      text not null default '🦁' check (char_length(avatar) <= 16),
  interests   text[] not null default '{}' check (cardinality(interests) <= 20),
  created_at  timestamptz not null default now()
);
create index if not exists children_parent_idx on public.children (parent_id);

create table if not exists public.child_progress (
  child_id    uuid primary key references public.children(id) on delete cascade,
  data        jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 200000),
  -- version يمنع جهازين من الكتابة فوق بعض، وwrites يمنع حساب النجوم مرتين عند انقطاع النت
  version     int not null default 1,
  writes      jsonb not null default '{}' check (pg_column_size(writes) < 20000),
  updated_at  timestamptz not null default now()
);

-- 4 أطفال كحد أقصى لكل حساب
create or replace function public.limit_children()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.parent_id::text, 0));
  if (select count(*) from public.children where parent_id = new.parent_id) >= 4 then
    raise exception 'children_limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
drop trigger if exists children_limit on public.children;
create trigger children_limit before insert on public.children for each row execute function public.limit_children();

create or replace function public.touch_progress()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end;
$$;
drop trigger if exists child_progress_touch on public.child_progress;
create trigger child_progress_touch before update on public.child_progress for each row execute function public.touch_progress();

-- كل أم ترى وتعدّل أطفالها هي فقط
alter table public.children       enable row level security;
alter table public.child_progress enable row level security;
drop policy if exists "children own" on public.children;
create policy "children own" on public.children for all to authenticated
  using (parent_id = (select auth.uid())) with check (parent_id = (select auth.uid()));
drop policy if exists "progress own" on public.child_progress;
create policy "progress own" on public.child_progress for all to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid())))
  with check (exists (select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid())));

-- حذف الحساب من داخل التطبيق: يمسح الحساب وكل بيانات الأطفال معه
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if public.is_admin() then raise exception 'admin_account'; end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- المشاريع الجديدة في Supabase قد لا تفتح الجداول للتطبيق تلقائياً، والحماية الفعلية في سياسات RLS أعلاه
grant select on public.content, public.game_questions, public.letter_audio, public.images to anon;
grant select, insert, update, delete on public.content, public.game_questions, public.letter_audio, public.images to authenticated;
grant select on public.admins to authenticated;
grant select, insert, update, delete on public.children, public.child_progress to authenticated;
grant all on public.content, public.game_questions, public.letter_audio, public.images, public.admins, public.children, public.child_progress to service_role;
revoke all on public.children, public.child_progress from anon;

-- ── تخزين الملفات الصوتية ────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit)
values ('audio', 'audio', true, 52428800)
on conflict (id) do update set public = true, file_size_limit = 52428800;

insert into storage.buckets (id, name, public, file_size_limit)
values ('images', 'images', true, 10485760)
on conflict (id) do update set public = true, file_size_limit = 10485760;

drop policy if exists "images admin insert" on storage.objects;
drop policy if exists "images admin update" on storage.objects;
drop policy if exists "images admin delete" on storage.objects;
create policy "images admin insert" on storage.objects for insert to authenticated with check (bucket_id = 'images' and public.is_admin());
create policy "images admin update" on storage.objects for update to authenticated using (bucket_id = 'images' and public.is_admin());
create policy "images admin delete" on storage.objects for delete to authenticated using (bucket_id = 'images' and public.is_admin());

drop policy if exists "audio admin insert" on storage.objects;
drop policy if exists "audio admin update" on storage.objects;
drop policy if exists "audio admin delete" on storage.objects;
create policy "audio admin insert" on storage.objects for insert to authenticated with check (bucket_id = 'audio' and public.is_admin());
create policy "audio admin update" on storage.objects for update to authenticated using (bucket_id = 'audio' and public.is_admin());
create policy "audio admin delete" on storage.objects for delete to authenticated using (bucket_id = 'audio' and public.is_admin());

-- يجعل واجهة Supabase ترى الأعمدة والجداول الجديدة فوراً
notify pgrst, 'reload schema';
