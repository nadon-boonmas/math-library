-- =============================================================================
-- Math Library Hub — Supabase Schema, RLS Policies, RPCs & Storage Setup
-- รันสคริปต์นี้ใน Supabase Dashboard > SQL Editor
-- =============================================================================

-- 1. ตารางเก็บข้อมูลเอกสาร PDF
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  grade text not null check (grade in ('ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6')),
  topic text not null,
  material_type text not null check (material_type in ('ใบงาน', 'สรุปเนื้อหา', 'แบบฝึกหัด', 'เฉลย')),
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

-- Index สำหรับการค้นหาและจัดเรียง
create index if not exists idx_documents_grade on public.documents (grade);
create index if not exists idx_documents_material_type on public.documents (material_type);
create index if not exists idx_documents_created_at on public.documents (created_at desc);
create index if not exists idx_error_reports_status on public.error_reports (status, created_at desc);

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

-- 3. ฟังก์ชันเพิ่มยอดเปิดดูและยอดดาวน์โหลดอย่างปลอดภัย (สำหรับนักเรียนที่ไม่ต้องล็อกอิน)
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

-- 4. กำหนดสิทธิ์ระดับตาราง (จำเป็นสำหรับ Supabase โปรเจกต์รุ่นใหม่) และเปิด Row Level Security (RLS)
grant usage on schema public to anon, authenticated;

grant select on table public.documents to anon, authenticated;
grant insert, update, delete on table public.documents to authenticated;

grant insert on table public.error_reports to anon, authenticated;
grant select, update, delete on table public.error_reports to authenticated;

alter table public.documents enable row level security;
alter table public.error_reports enable row level security;

-- นโยบายของ documents: ทุกคนดูไฟล์ที่เผยแพร่ได้, เฉพาะผู้สอนที่ล็อกอินจัดการได้
drop policy if exists "Public can view published documents" on public.documents;
create policy "Public can view published documents"
  on public.documents for select
  to anon, authenticated
  using (is_published = true or auth.role() = 'authenticated');

drop policy if exists "Authenticated admin can insert documents" on public.documents;
create policy "Authenticated admin can insert documents"
  on public.documents for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated admin can update documents" on public.documents;
create policy "Authenticated admin can update documents"
  on public.documents for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin can delete documents" on public.documents;
create policy "Authenticated admin can delete documents"
  on public.documents for delete
  to authenticated
  using (true);

-- นโยบายของ error_reports: นักเรียนแจ้งข้อผิดพลาดได้โดยไม่ต้องล็อกอิน, ผู้สอนดูและอัปเดตสถานะได้
drop policy if exists "Anyone can submit error reports" on public.error_reports;
create policy "Anyone can submit error reports"
  on public.error_reports for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Authenticated admin can view error reports" on public.error_reports;
create policy "Authenticated admin can view error reports"
  on public.error_reports for select
  to authenticated
  using (true);

drop policy if exists "Authenticated admin can update error reports" on public.error_reports;
create policy "Authenticated admin can update error reports"
  on public.error_reports for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin can delete error reports" on public.error_reports;
create policy "Authenticated admin can delete error reports"
  on public.error_reports for delete
  to authenticated
  using (true);

-- 5. สร้าง Storage Buckets สำหรับเก็บไฟล์ PDF และภาพปก (Thumbnails)
insert into storage.buckets (id, name, public)
values ('math-pdfs', 'math-pdfs', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('math-thumbnails', 'math-thumbnails', true)
on conflict (id) do nothing;

-- นโยบาย Storage: ทุกคนอ่านไฟล์ได้, เฉพาะผู้สอนที่ล็อกอินอัปโหลด/แก้ไข/ลบได้
drop policy if exists "Public read math-pdfs" on storage.objects;
create policy "Public read math-pdfs"
  on storage.objects for select
  to public
  using (bucket_id in ('math-pdfs', 'math-thumbnails'));

drop policy if exists "Admin upload math files" on storage.objects;
create policy "Admin upload math files"
  on storage.objects for insert
  to authenticated
  with check (bucket_id in ('math-pdfs', 'math-thumbnails'));

drop policy if exists "Admin update math files" on storage.objects;
create policy "Admin update math files"
  on storage.objects for update
  to authenticated
  using (bucket_id in ('math-pdfs', 'math-thumbnails'));

drop policy if exists "Admin delete math files" on storage.objects;
create policy "Admin delete math files"
  on storage.objects for delete
  to authenticated
  using (bucket_id in ('math-pdfs', 'math-thumbnails'));
