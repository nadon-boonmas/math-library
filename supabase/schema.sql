-- =============================================================================
-- Math Library Hub — Supabase Schema, Profiles, Role-based RLS, RPCs & Storage
-- รันสคริปต์นี้ใน Supabase Dashboard > SQL Editor
-- =============================================================================

-- 1. ตารางเก็บข้อมูลเอกสาร PDF
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  grade text not null,
  topic text not null,
  material_type text not null,
  tags text[] not null default '{}',
  pdf_url text not null,
  pdf_path text not null,
  thumbnail_url text,
  thumbnail_path text,
  file_size bigint not null default 0,
  page_count integer not null default 0,
  view_count integer not null default 0,
  download_count integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- อนุญาตให้หมวดหมู่ที่แอดมินเพิ่มใหม่ใช้งานกับเอกสารได้
alter table public.documents drop constraint if exists documents_grade_check;
alter table public.documents drop constraint if exists documents_material_type_check;

-- 1.1 ตารางหมวดหมู่ที่แอดมินจัดการได้
create table if not exists public.library_categories (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('grade', 'material_type')),
  name text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (kind, name)
);

insert into public.library_categories (kind, name, sort_order)
values
  ('grade', 'ม.1', 1),
  ('grade', 'ม.2', 2),
  ('grade', 'ม.3', 3),
  ('grade', 'ม.4', 4),
  ('grade', 'ม.5', 5),
  ('grade', 'ม.6', 6),
  ('material_type', 'ใบงาน', 1),
  ('material_type', 'สรุปเนื้อหา', 2),
  ('material_type', 'แบบฝึกหัด', 3),
  ('material_type', 'เฉลย', 4)
on conflict (kind, name) do nothing;

-- 2. ตารางเก็บรายงานข้อผิดพลาดของเนื้อหาจากนักเรียน
create table if not exists public.error_reports (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  page_number integer,
  description text not null,
  reporter_name text not null default '',
  status text not null default 'pending' check (status in ('pending', 'resolved')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- 3. ตารางโปรไฟล์ผู้ใช้และสิทธิ์ (user | admin)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  display_name text not null default '',
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.1 สูตรคณิตศาสตร์ที่แอดมินเพิ่มได้
create table if not exists public.math_formulas (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  label text not null,
  latex text not null,
  created_by uuid references public.profiles(id) on delete set null,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.2 รายงานปัญหาเว็บไซต์จากผู้ใช้ที่ล็อกอินแล้ว
create table if not exists public.website_issue_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reporter_email text not null default '',
  reporter_name text not null default '',
  title text not null,
  description text not null,
  page_url text not null default '',
  status text not null default 'pending' check (status in ('pending', 'resolved')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- Index สำหรับการค้นหาและจัดเรียง
create index if not exists idx_documents_grade on public.documents (grade);
create index if not exists idx_documents_material_type on public.documents (material_type);
create index if not exists idx_documents_created_at on public.documents (created_at desc);
create index if not exists idx_error_reports_status on public.error_reports (status, created_at desc);
create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_library_categories_kind on public.library_categories (kind, sort_order);
create index if not exists idx_math_formulas_category on public.math_formulas (category, created_at desc);
create index if not exists idx_website_issue_reports_status on public.website_issue_reports (status, created_at desc);

-- Trigger อัปเดต updated_at อัตโนมัติ
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_documents_updated_at on public.documents;
create trigger set_documents_updated_at
  before update on public.documents
  for each row execute function public.handle_updated_at();

drop trigger if exists set_library_categories_updated_at on public.library_categories;
create trigger set_library_categories_updated_at
  before update on public.library_categories
  for each row execute function public.handle_updated_at();

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists set_math_formulas_updated_at on public.math_formulas;
create trigger set_math_formulas_updated_at
  before update on public.math_formulas
  for each row execute function public.handle_updated_at();

-- Trigger สร้างโปรไฟล์อัตโนมัติเมื่อผู้ใช้สมัครสมาชิกหรือล็อกอิน OAuth ครั้งแรก
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, avatar_url, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(coalesce(new.email, 'ผู้ใช้'), '@', 1)
    ),
    coalesce(
      new.raw_user_meta_data ->> 'avatar_url',
      new.raw_user_meta_data ->> 'picture'
    ),
    'user'
  )
  on conflict (id) do update
    set email = excluded.email,
        avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- เติมโปรไฟล์ย้อนหลังให้บัญชี auth.users ที่มีอยู่แล้วก่อนรันสคริปต์นี้
insert into public.profiles (id, email, display_name, avatar_url, role)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(
    u.raw_user_meta_data ->> 'full_name',
    u.raw_user_meta_data ->> 'name',
    split_part(coalesce(u.email, 'ผู้ใช้'), '@', 1)
  ),
  coalesce(
    u.raw_user_meta_data ->> 'avatar_url',
    u.raw_user_meta_data ->> 'picture'
  ),
  'user'
from auth.users u
on conflict (id) do nothing;

-- ป้องกันไม่ให้ผู้ใช้ทั่วไปแก้ role ของตัวเองผ่าน API
create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and current_user in ('authenticated', 'anon') then
    raise exception 'Only database admins can change user roles';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role
  before update on public.profiles
  for each row execute function public.prevent_profile_role_change();

-- Helper function ตรวจสอบว่าผู้ใช้ปัจจุบันเป็น admin หรือไม่
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- 4. ฟังก์ชันเพิ่มยอดเปิดดูและยอดดาวน์โหลดอย่างปลอดภัย
create or replace function public.increment_document_view(doc_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.documents
  set view_count = view_count + 1
  where id = doc_id and is_published = true;
end;
$$;

create or replace function public.increment_document_download(doc_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.documents
  set download_count = download_count + 1
  where id = doc_id and is_published = true;
end;
$$;

grant execute on function public.increment_document_view(uuid) to anon, authenticated;
grant execute on function public.increment_document_download(uuid) to anon, authenticated;

-- 5. กำหนดสิทธิ์ระดับตาราง และเปิด Row Level Security (RLS)
grant usage on schema public to anon, authenticated;

grant select on table public.documents to anon, authenticated;
grant insert, update, delete on table public.documents to authenticated;
grant select on table public.library_categories to anon, authenticated;
grant insert, update, delete on table public.library_categories to authenticated;
grant select on table public.math_formulas to anon, authenticated;
grant insert, update, delete on table public.math_formulas to authenticated;
grant insert on table public.error_reports to anon, authenticated;
grant select, update, delete on table public.error_reports to authenticated;
grant insert, select, update, delete on table public.website_issue_reports to authenticated;
grant select, insert, update on table public.profiles to authenticated;

alter table public.documents enable row level security;
alter table public.error_reports enable row level security;
alter table public.profiles enable row level security;
alter table public.library_categories enable row level security;
alter table public.math_formulas enable row level security;
alter table public.website_issue_reports enable row level security;

-- นโยบายของ profiles: อ่าน/สร้าง/แก้ไขชื่อโปรไฟล์ของตัวเองได้, admin ดูโปรไฟล์ทั้งหมดได้
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id and role = 'user');

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- นโยบายของ library_categories: ทุกคนอ่านหมวดหมู่ที่เปิดใช้งานได้, admin จัดการทั้งหมดได้
drop policy if exists "Public can view active library categories" on public.library_categories;
create policy "Public can view active library categories"
  on public.library_categories for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "Authenticated admin can insert library categories" on public.library_categories;
create policy "Authenticated admin can insert library categories"
  on public.library_categories for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Authenticated admin can update library categories" on public.library_categories;
create policy "Authenticated admin can update library categories"
  on public.library_categories for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Authenticated admin can delete library categories" on public.library_categories;
create policy "Authenticated admin can delete library categories"
  on public.library_categories for delete
  to authenticated
  using (public.is_admin());

-- นโยบายของ math_formulas: ทุกคนอ่านสูตรที่เผยแพร่แล้วได้, เฉพาะ admin จัดการได้
drop policy if exists "Public can view published math formulas" on public.math_formulas;
create policy "Public can view published math formulas"
  on public.math_formulas for select
  to anon, authenticated
  using (is_published = true or public.is_admin());

drop policy if exists "Authenticated admin can insert math formulas" on public.math_formulas;
create policy "Authenticated admin can insert math formulas"
  on public.math_formulas for insert
  to authenticated
  with check (public.is_admin() and (created_by = auth.uid() or created_by is null));

drop policy if exists "Authenticated admin can update math formulas" on public.math_formulas;
create policy "Authenticated admin can update math formulas"
  on public.math_formulas for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Authenticated admin can delete math formulas" on public.math_formulas;
create policy "Authenticated admin can delete math formulas"
  on public.math_formulas for delete
  to authenticated
  using (public.is_admin());

-- ผู้ใช้ที่ล็อกอินส่งรายงานปัญหาของตนได้, อ่าน/จัดการได้เฉพาะ admin
drop policy if exists "Authenticated users can submit website issue reports" on public.website_issue_reports;
create policy "Authenticated users can submit website issue reports"
  on public.website_issue_reports for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Authenticated admin can view website issue reports" on public.website_issue_reports;
create policy "Authenticated admin can view website issue reports"
  on public.website_issue_reports for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Authenticated admin can update website issue reports" on public.website_issue_reports;
create policy "Authenticated admin can update website issue reports"
  on public.website_issue_reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Authenticated admin can delete website issue reports" on public.website_issue_reports;
create policy "Authenticated admin can delete website issue reports"
  on public.website_issue_reports for delete
  to authenticated
  using (public.is_admin());

-- นโยบายของ documents: ทุกคนดูไฟล์ที่เผยแพร่ได้, เฉพาะ admin จัดการได้
drop policy if exists "Public can view published documents" on public.documents;
create policy "Public can view published documents"
  on public.documents for select
  to anon, authenticated
  using (is_published = true or public.is_admin());

drop policy if exists "Authenticated admin can insert documents" on public.documents;
create policy "Authenticated admin can insert documents"
  on public.documents for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Authenticated admin can update documents" on public.documents;
create policy "Authenticated admin can update documents"
  on public.documents for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Authenticated admin can delete documents" on public.documents;
create policy "Authenticated admin can delete documents"
  on public.documents for delete
  to authenticated
  using (public.is_admin());

-- นโยบายของ error_reports: นักเรียนแจ้งข้อผิดพลาดได้, เฉพาะ admin ดูและอัปเดตสถานะได้
drop policy if exists "Anyone can submit error reports" on public.error_reports;
create policy "Anyone can submit error reports"
  on public.error_reports for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Authenticated admin can view error reports" on public.error_reports;
create policy "Authenticated admin can view error reports"
  on public.error_reports for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Authenticated admin can update error reports" on public.error_reports;
create policy "Authenticated admin can update error reports"
  on public.error_reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Authenticated admin can delete error reports" on public.error_reports;
create policy "Authenticated admin can delete error reports"
  on public.error_reports for delete
  to authenticated
  using (public.is_admin());

-- 6. สร้าง Storage Buckets สำหรับเก็บไฟล์ PDF และภาพปก (Thumbnails)
insert into storage.buckets (id, name, public)
values ('math-pdfs', 'math-pdfs', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('math-thumbnails', 'math-thumbnails', true)
on conflict (id) do nothing;

-- นโยบาย Storage: ทุกคนอ่านไฟล์ได้, เฉพาะ admin อัปโหลด/แก้ไข/ลบได้
drop policy if exists "Public read math-pdfs" on storage.objects;
create policy "Public read math-pdfs"
  on storage.objects for select
  to public
  using (bucket_id in ('math-pdfs', 'math-thumbnails'));

drop policy if exists "Admin upload math files" on storage.objects;
create policy "Admin upload math files"
  on storage.objects for insert
  to authenticated
  with check (bucket_id in ('math-pdfs', 'math-thumbnails') and public.is_admin());

drop policy if exists "Admin update math files" on storage.objects;
create policy "Admin update math files"
  on storage.objects for update
  to authenticated
  using (bucket_id in ('math-pdfs', 'math-thumbnails') and public.is_admin());

drop policy if exists "Admin delete math files" on storage.objects;
create policy "Admin delete math files"
  on storage.objects for delete
  to authenticated
  using (bucket_id in ('math-pdfs', 'math-thumbnails') and public.is_admin());

-- =============================================================================
-- 7. คำสั่งสำหรับแต่งตั้งบัญชีผู้สอนเป็น Admin (แก้ไขอีเมลแล้วรันใน SQL Editor)
-- =============================================================================
-- update public.profiles
-- set role = 'admin'
-- where email = 'teacher@example.com';
