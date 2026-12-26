-- Math Library Hub: แก้ช่องโหว่ความปลอดภัย
-- รันใน Supabase Dashboard > SQL Editor (ทั้งหมดอยู่ใน transaction เดียว ถ้า error จะไม่เปลี่ยนอะไร)
-- หมายเหตุ: ถ้ารัน schema.sql ซ้ำ ต้องรันไฟล์นี้ตามหลังทุกครั้ง
begin;

-- 1) [วิกฤต] ผู้ใช้ทั่วไปตั้งตัวเองเป็น admin ได้
revoke update on public.profiles from anon, authenticated;
grant update (display_name) on public.profiles to authenticated;

create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
security invoker          -- เดิมเป็น definer ทำให้ current_user ไม่ใช่ผู้เรียกจริง
set search_path = public
as $$
begin
  if new.role is distinct from old.role and current_user in ('authenticated', 'anon') then
    raise exception 'Only database admins can change user roles';
  end if;
  return new;
end;
$$;

-- 2) [สูง] bucket เก่า "pdfs" ใครก็อัปโหลดได้โดยไม่ต้องล็อกอิน
drop policy if exists "public upload pdfs" on storage.objects;
drop policy if exists "auth delete pdfs" on storage.objects;
drop policy if exists "public read pdfs" on storage.objects;
update storage.buckets set public = false where id = 'pdfs';

-- 3) [กลาง] ใครก็ list รายชื่อไฟล์ทั้งหมดได้ (ลิงก์ public เดิมและ QR ยังใช้ได้)
drop policy if exists "Public read math-pdfs" on storage.objects;
drop policy if exists "Admin list math files" on storage.objects;
create policy "Admin list math files"
  on storage.objects for select to authenticated
  using (bucket_id in ('math-pdfs', 'math-thumbnails') and public.is_admin());

-- จำกัดชนิดและขนาดไฟล์ (50 MB และ 5 MB)
update storage.buckets
  set file_size_limit = 52428800, allowed_mime_types = array['application/pdf']
  where id = 'math-pdfs';
update storage.buckets
  set file_size_limit = 5242880,
      allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
  where id = 'math-thumbnails';

-- 4) [กลาง] ฟอร์มรายงานปลอมสถานะ/บันทึกแอดมิน และส่งข้อความยาวไม่จำกัดได้
drop policy if exists "Anyone can submit error reports" on public.error_reports;
create policy "Anyone can submit error reports"
  on public.error_reports for insert to anon, authenticated
  with check (
    status = 'pending' and admin_note = '' and resolved_at is null
    and char_length(description) between 1 and 5000
    and char_length(reporter_name) <= 200
  );

drop policy if exists "Authenticated users can submit website issue reports" on public.website_issue_reports;
create policy "Authenticated users can submit website issue reports"
  on public.website_issue_reports for insert to authenticated
  with check (
    auth.uid() = user_id
    and status = 'pending' and admin_note = '' and resolved_at is null
    and char_length(title) between 1 and 300
    and char_length(description) between 1 and 5000
    and char_length(page_url) <= 2000
  );

commit;

-- ตรวจผลหลังรัน
-- ต้องได้แค่ display_name
select column_name from information_schema.column_privileges
where table_schema = 'public' and table_name = 'profiles'
  and grantee = 'authenticated' and privilege_type = 'UPDATE';

-- ต้องมี admin เฉพาะบัญชีที่คุณรู้จัก
select p.id, u.email, p.role
from public.profiles p join auth.users u on u.id = p.id
where p.role = 'admin';
