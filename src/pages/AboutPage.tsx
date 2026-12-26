import {
  BookOpen,
  BookOpenCheck,
  CircleHelp,
  FileText,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const serviceHighlights = [
  {
    icon: BookOpen,
    title: 'คลังเอกสาร ม.1–ม.6',
    description: 'ค้นหาใบงาน สรุปเนื้อหา แบบฝึกหัด และเฉลย แยกตามระดับชั้นและหัวข้อ',
  },
  {
    icon: FileText,
    title: 'เอกสารและสูตรคณิตศาสตร์',
    description: 'เปิดอ่านเอกสาร PDF พร้อมเครื่องมืออ่าน และดูสูตรคณิตศาสตร์อ้างอิงได้ในเว็บไซต์',
  },
  {
    icon: CircleHelp,
    title: 'ช่องทางแจ้งปัญหา',
    description: 'แจ้งข้อผิดพลาดของเอกสารหรือรายงานปัญหาการใช้งาน เพื่อให้ผู้ดูแลตรวจสอบ',
  },
];

const usageGuidelines = [
  'ใช้เอกสารและสูตรเพื่อการเรียนการสอนและการศึกษาอย่างเหมาะสม',
  'เคารพลิขสิทธิ์ของเอกสารและผลงานต้นฉบับ ห้ามนำไปเผยแพร่ ดัดแปลง หรือใช้เชิงพาณิชย์โดยไม่ได้รับอนุญาตจากเจ้าของสิทธิ์',
  'ห้ามใช้เว็บไซต์เพื่อเผยแพร่เนื้อหาที่ผิดกฎหมาย รบกวนการให้บริการ หรือกระทบสิทธิของผู้อื่น',
  'เนื้อหาเป็นสื่อประกอบการเรียนรู้ โปรดตรวจสอบความถูกต้องและความเหมาะสมก่อนนำไปใช้อ้างอิงหรือประกอบการสอน',
];

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <section className="relative overflow-hidden rounded-3xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-6 shadow-sm backdrop-blur-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/95 sm:p-10">
        <div
          aria-hidden="true"
          className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-indigo-200/30 blur-3xl dark:bg-sky-400/10"
        />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-sky-900/70 dark:bg-sky-950/60 dark:text-sky-300">
            <BookOpenCheck className="h-4 w-4" />
            แนะนำเว็บไซต์
          </span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Math Library Hub
          </h1>
          <p className="mt-3 text-lg font-medium text-indigo-700 dark:text-sky-300">
            คลังเอกสารและแหล่งอ้างอิงคณิตศาสตร์ สำหรับนักเรียนระดับมัธยมศึกษาปีที่ 1–6
          </p>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 dark:text-slate-300">
            เว็บไซต์นี้รวบรวมใบงาน สรุปเนื้อหา แบบฝึกหัด เฉลย และสูตรคณิตศาสตร์
            เพื่อช่วยให้การค้นคว้าและทบทวนบทเรียนเป็นเรื่องสะดวกขึ้น
            ผู้ใช้สามารถค้นหาเอกสารตามชั้นเรียน หัวข้อ และประเภทสื่อได้จากคลังเอกสาร
          </p>
          <Link
            to="/library"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            <BookOpen className="h-4 w-4" />
            เข้าสู่คลังเอกสาร
          </Link>
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-3" aria-label="บริการของเว็บไซต์">
        {serviceHighlights.map(({ icon: Icon, title, description }) => (
          <article
            key={title}
            className="rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/90 p-5 shadow-sm backdrop-blur-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/90"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-sky-950/70 dark:text-sky-300">
              <Icon className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
              {description}
            </p>
          </article>
        ))}
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <article className="rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/90 p-5 shadow-sm backdrop-blur-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/90 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <UserRound className="h-5 w-5 text-indigo-600 dark:text-sky-400" />
            ผู้พัฒนาและผู้ดูแล
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
            พัฒนาและดูแลเว็บไซต์โดย <strong className="text-slate-900 dark:text-white">ณดล บุญมาศ</strong>
            {' '}โดยมีเป้าหมายเพื่อรวบรวมและจัดระเบียบสื่อการเรียนรู้คณิตศาสตร์ให้ค้นหาและใช้งานได้สะดวก
          </p>
        </article>

        <article className="rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/90 p-5 shadow-sm backdrop-blur-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/90 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <LockKeyhole className="h-5 w-5 text-indigo-600 dark:text-sky-400" />
            บัญชีและข้อมูลการใช้งาน
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
            การเปิดอ่านหรือดาวน์โหลด PDF ต้องเข้าสู่ระบบก่อน และการส่งรายงานปัญหาเว็บไซต์ต้องใช้บัญชีผู้ใช้
            โปรดใช้ข้อมูลบัญชีของตนเองและหลีกเลี่ยงการส่งข้อมูลส่วนตัวที่ไม่จำเป็นในรายงาน
          </p>
        </article>
      </section>

      <section className="mt-6 rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/90 p-5 shadow-sm backdrop-blur-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/90 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
          <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-sky-400" />
          ข้อตกลงการใช้งาน
        </h2>
        <ul className="mt-4 space-y-3">
          {usageGuidelines.map((guideline) => (
            <li
              key={guideline}
              className="flex gap-3 text-sm leading-6 text-slate-600 dark:text-slate-300"
            >
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500 dark:bg-sky-400" />
              {guideline}
            </li>
          ))}
        </ul>
        <p className="mt-4 border-t border-[#E4DFD1] pt-4 text-xs leading-6 text-slate-500 dark:border-[#1E3A5F] dark:text-slate-400">
          เนื้อหาและบริการอาจมีการปรับปรุงเพื่อแก้ไขข้อผิดพลาดหรือพัฒนาการใช้งาน
          หากพบปัญหา สามารถแจ้งผู้ดูแลได้จากเมนู “แจ้งปัญหาเว็บ”
        </p>
      </section>
    </div>
  );
}
