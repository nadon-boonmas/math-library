# Math Library Hub — คลังเอกสารคณิตศาสตร์ (ม.1 – ม.6)

เว็บแอปพลิเคชันสำหรับนักออกแบบการเรียนและผู้สอนวิชาคณิตศาสตร์ ใช้สำหรับอัปโหลดและเผยแพร่เอกสาร PDF (ใบงาน, สรุปเนื้อหา, แบบฝึกหัด, เฉลย) เพื่อให้นักเรียนเปิดอ่านและดาวน์โหลดได้ทันทีโดยไม่ต้องล็อกอิน

พัฒนาด้วย **React + TypeScript + Vite + Tailwind CSS + PDF.js + KaTeX + Supabase**

---

## ✨ ฟีเจอร์หลัก

### ฝั่งนักเรียน (Public — ไม่ต้องล็อกอิน)
- **คลังเอกสารแยกตามระดับชั้น (ม.1 – ม.6)**, บทเรียน และประเภทสื่อ (ใบงาน, สรุปเนื้อหา, แบบฝึกหัด, เฉลย)
- **ค้นหาและเรียงลำดับ** ด้วยชื่อเรื่อง คำสำคัญ แท็ก ยอดเปิดดู หรือยอดดาวน์โหลด
- **ตัวอ่าน PDF ในตัว (PDF.js)** รองรับการซูม เปลี่ยนหน้า แสดงผลคมชัดบนมือถือ iPad และคอมพิวเตอร์ พร้อมปุ่มดาวน์โหลด
- **แชร์เอกสารด้วยลิงก์ตรงและ QR Code** สำหรับส่งให้นักเรียนใน Line หรือ Google Classroom
- **รายงานข้อผิดพลาดของเนื้อหา** นักเรียนแจ้งจุดที่พิมพ์ผิด/โจทย์ผิดได้ทันที (ระบุเลขหน้าและรายละเอียด)
- **แจ้งปัญหาเว็บไซต์** สำหรับผู้ใช้ที่เข้าสู่ระบบแล้ว โดยแนบหน้าที่พบปัญหาและบัญชีผู้แจ้งให้ผู้ดูแล
- **หน้าสูตรคณิตศาสตร์อ้างอิงด่วน (KaTeX)** และ **ธีมสว่าง/เข้ม**

### ฝั่งผู้สอน (Admin Dashboard)
- **เข้าสู่ระบบด้วย Email/Password หรือ Google** (ผ่าน Supabase Auth)
- **อัปโหลดไฟล์ PDF ผ่านหน้าเว็บ** พร้อมสร้างภาพปก (Thumbnail) จากหน้าแรกอัตโนมัติ หรืออัปโหลดภาพปกเอง
- **อัปโหลดไฟล์ PDF ใหม่ทับไฟล์เดิม** เมื่อแก้ไขงานเสร็จ โดยที่ลิงก์ตรงและ QR Code เดิมยังคงใช้งานได้
- **จัดการสูตรอ้างอิง** เพิ่ม แก้ไข และลบสูตร LaTeX พร้อมระบุหมวดหมู่ได้เอง
- **จัดการรายงานข้อผิดพลาด** ดูรายการแจ้งเตือนจากนักเรียนและกดเปลี่ยนสถานะเป็น "แก้ไขแล้ว"
- **จัดการรายงานปัญหาเว็บไซต์** ตรวจสอบรายงานจากผู้ใช้ เปลี่ยนสถานะ และลบรายการได้
- **สถิติภาพรวม** จำนวนเอกสาร ยอดเปิดดูรวม และยอดดาวน์โหลดรวม

---

## 🧪 โหมดทดลองใช้งาน (Demo Mode)

หากยังไม่ได้ตั้งค่า Supabase เว็บจะทำงานใน **Demo Mode** อัตโนมัติ (มีเอกสารตัวอย่างและรายงานตัวอย่างให้ทดลองใช้งาน และสามารถอัปโหลด PDF ทดสอบในเบราว์เซอร์ได้ทันทีผ่าน IndexedDB) สูตรที่แอดมินเพิ่มและรายงานปัญหาเว็บไซต์จะเก็บในเบราว์เซอร์นั้นผ่าน localStorage

---

## 🚀 การติดตั้งและรันบนเครื่อง (Local Development)

```bash
npm install
npm run dev
```

---

## 🗄️ ขั้นตอนเชื่อมต่อ Supabase จริง (ฟรี)

1. **สร้างโปรเจกต์ Supabase**
   - สมัครและสร้างโปรเจกต์ใหม่ที่ [supabase.com](https://supabase.com)
2. **รัน SQL Schema**
   - ไปที่ **SQL Editor** ใน Supabase Dashboard
   - คัดลอกเนื้อหาจากไฟล์ [`supabase/schema.sql`](supabase/schema.sql) ไปวางแล้วกด **Run**
   - สคริปต์จะสร้างตาราง `documents`, `error_reports`, `library_categories`, `math_formulas`, `website_issue_reports`, `profiles`, ฟังก์ชันนับยอดวิว/ดาวน์โหลด, RLS Policies และ Storage Buckets (`math-pdfs`, `math-thumbnails`) ให้อัตโนมัติ
   - หากเพิ่มฟีเจอร์ใหม่ภายหลัง ให้รันสคริปต์ฉบับล่าสุดอีกครั้งเพื่ออัปเดต schema และ policies
3. **สร้างบัญชีผู้สอน (Admin)**
   - ไปที่ **Authentication → Users → Add user** เพื่อสร้างอีเมลและรหัสผ่านสำหรับผู้สอน (หรือเปิดใช้งาน Google Provider ใน **Authentication → Providers**)
4. **ตั้งค่า Environment Variables**
   - คัดลอก `.env.example` เป็น `.env`
   - นำ **Project URL** และ **anon public key** จาก **Project Settings → API** มาใส่ใน `.env`:
     ```env
     VITE_SUPABASE_URL=https://your-project-id.supabase.co
     VITE_SUPABASE_ANON_KEY=your-anon-public-key
     ```
5. **Deploy ขึ้น GitHub Pages หรือ Vercel**
   - **GitHub Pages**: ตั้งค่า `VITE_SUPABASE_URL` และ `VITE_SUPABASE_ANON_KEY` ใน GitHub Repository **Settings → Secrets and variables → Actions → Variables** แล้ว push โค้ดขึ้น branch `main` (workflow `.github/workflows/static.yml` จะ build และ deploy ให้อัตโนมัติ)
   - **Vercel**: Import repository และเพิ่ม Environment Variables ทั้งสองตัวใน Vercel Project Settings
