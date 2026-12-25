import {
  BookOpen,
  Download,
  Eye,
  FileText,
  Filter,
  QrCode,
  Search,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShareModal } from '../components/ShareModal';
import { useAuth } from '../contexts/AuthContext';
import { formatFileSize } from '../lib/pdfUtils';
import { getDocuments, getLibraryCategories, incrementDownloadCount } from '../lib/storageService';
import { GRADE_LEVELS, MATERIAL_TYPES, type LibraryCategory, type MathDocument } from '../types';

type SortOption = 'newest' | 'views' | 'downloads' | 'title';

const MATERIAL_BADGE_COLORS: Record<string, string> = {
  ใบงาน: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
  สรุปเนื้อหา: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  แบบฝึกหัด: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800',
  เฉลย: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
};

export function LibraryPage() {
  const [docs, setDocs] = useState<MathDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState<LibraryCategory[]>([]);

  const [search, setSearch] = useState('');
  const [selectedGrade, setSelectedGrade] = useState<string>('ทั้งหมด');
  const [selectedType, setSelectedType] = useState<string>('ทั้งหมด');
  const [selectedTopic, setSelectedTopic] = useState<string>('ทั้งหมด');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const { user, openAuthModal } = useAuth();
  const [shareDoc, setShareDoc] = useState<MathDocument | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([getDocuments(false), getLibraryCategories()])
      .then(([data, categoryData]) => {
        if (mounted) {
          setDocs(data);
          setCategories(categoryData.filter((category) => category.is_active));
        }
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'โหลดข้อมูลไม่สำเร็จ');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const availableTopics = useMemo(() => {
    const base =
      selectedGrade === 'ทั้งหมด'
        ? docs
        : docs.filter((d) => d.grade === selectedGrade);
    const set = new Set(base.map((d) => d.topic).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'th'));
  }, [docs, selectedGrade]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = docs.filter((doc) => {
      if (selectedGrade !== 'ทั้งหมด' && doc.grade !== selectedGrade) return false;
      if (selectedType !== 'ทั้งหมด' && doc.material_type !== selectedType) return false;
      if (selectedTopic !== 'ทั้งหมด' && doc.topic !== selectedTopic) return false;
      if (q) {
        const hay = [
          doc.title,
          doc.description,
          doc.topic,
          doc.grade,
          doc.material_type,
          ...(doc.tags || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'views') return b.view_count - a.view_count;
      if (sortBy === 'downloads') return b.download_count - a.download_count;
      if (sortBy === 'title') return a.title.localeCompare(b.title, 'th');
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [docs, search, selectedGrade, selectedType, selectedTopic, sortBy]);

  const executeDownload = async (doc: MathDocument) => {
    await incrementDownloadCount(doc.id).catch(() => {});
    setDocs((prev) =>
      prev.map((d) => (d.id === doc.id ? { ...d, download_count: d.download_count + 1 } : d))
    );
    const a = document.createElement('a');
    a.href = doc.pdf_url;
    a.download = `${doc.title}.pdf`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  const handleQuickDownload = (doc: MathDocument) => {
    if (!user) {
      openAuthModal({
        mode: 'login',
        message: 'กรุณาเข้าสู่ระบบเพื่อดาวน์โหลดเอกสาร PDF',
        onSuccess: () => {
          void executeDownload(doc);
        },
      });
      return;
    }
    void executeDownload(doc);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 p-6 text-white shadow-lg transition-colors duration-500 dark:border dark:border-[#1E3A5F] dark:from-[#0A192F] dark:via-[#0F294A] dark:to-[#0C3559] sm:p-10">
        {/* Subtle Graph / Blueprint Grid inside Hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20 dark:opacity-30"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.14) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
        {/* Golden Spiral & Geometric Compass Accent */}
        <svg
          aria-hidden="true"
          viewBox="0 0 320 240"
          fill="none"
          className="pointer-events-none absolute -right-8 -bottom-10 h-60 w-80 text-white/15 transition-colors duration-500 dark:text-sky-300/20"
        >
          <rect x="30" y="20" width="260" height="161" stroke="currentColor" strokeWidth="1" />
          <circle cx="191" cy="119" r="61" stroke="currentColor" strokeWidth="0.9" strokeDasharray="4 4" />
          <path
            d="M 30 181 A 161 161 0 0 1 191 20 A 99 99 0 0 1 290 119 A 62 62 0 0 1 228 181 A 37 37 0 0 1 191 144"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>

        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-sm dark:bg-sky-400/15 dark:text-sky-200">
            <Sparkles className="h-3.5 w-3.5" />
            เปิดอ่านและดาวน์โหลดฟรี ไม่ต้องล็อกอิน
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-4xl">
            คลังเอกสารคณิตศาสตร์ ม.1 – ม.6
          </h1>
          <p className="mt-2 text-sm text-indigo-100 dark:text-sky-100/80 sm:text-base">
            รวมใบงาน สรุปเนื้อหา แบบฝึกหัด และเฉลยละเอียด เปิดอ่าน PDF บนเว็บได้ทันที
            หรือสแกน QR Code เพื่อเปิดบนมือถือและแท็บเล็ต
          </p>

          {/* Search Bar */}
          <div className="mt-6 flex items-center rounded-2xl border border-white/20 bg-[#FFFDF8] p-1.5 shadow-md dark:border-[#1E3A5F] dark:bg-[#0B192D]">
            <Search className="ml-3 h-5 w-5 shrink-0 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อใบงาน, บทเรียน, เช่น สมการ, ตรีโกณมิติ, พีทาโกรัส..."
              className="w-full bg-transparent px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="mr-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-[#F3EFE4] dark:hover:bg-[#132948]"
              >
                ล้าง
              </button>
            )}
          </div>
        </div>

        {/* Decorative math symbols */}
        <div className="pointer-events-none absolute right-6 bottom-3 select-none text-6xl font-bold leading-none text-white/10 dark:text-sky-300/10 sm:text-7xl">
          ∑∫π
        </div>
      </section>

      {/* Filters */}
      <section className="mt-6 space-y-4 rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-4 shadow-sm backdrop-blur-sm transition-colors duration-300 dark:border-[#1E3A5F] dark:bg-[#0E2038]/95 sm:p-5">
        {/* Grade Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Filter className="h-3.5 w-3.5" />
            ระดับชั้น:
          </span>
          {['ทั้งหมด', ...(categories.filter((category) => category.kind === 'grade').map((category) => category.name).length
            ? categories.filter((category) => category.kind === 'grade').map((category) => category.name)
            : [...GRADE_LEVELS])].map((grade) => (
            <button
              key={grade}
              type="button"
              onClick={() => {
                setSelectedGrade(grade);
                setSelectedTopic('ทั้งหมด');
              }}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedGrade === grade
                  ? 'bg-indigo-600 text-white shadow-sm dark:bg-sky-500 dark:text-slate-950'
                  : 'bg-[#F3EFE4] text-slate-700 hover:bg-[#E8E2D2] dark:bg-[#0B192D] dark:text-slate-300 dark:hover:bg-[#132948]'
              }`}
            >
              {grade}
            </button>
          ))}
        </div>

        {/* Material Type + Topic + Sort */}
        <div className="flex flex-col gap-3 border-t border-[#E4DFD1]/80 pt-3 dark:border-[#1E3A5F] lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              ประเภทสื่อ:
            </span>
            {['ทั้งหมด', ...(categories.filter((category) => category.kind === 'material_type').map((category) => category.name).length
              ? categories.filter((category) => category.kind === 'material_type').map((category) => category.name)
              : [...MATERIAL_TYPES])].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedType(type)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  selectedType === type
                    ? 'bg-slate-900 text-white dark:bg-sky-100 dark:text-slate-950'
                    : 'border border-[#E4DFD1] bg-[#FFFDF8] text-slate-600 hover:bg-[#F3EFE4] dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-slate-300 dark:hover:bg-[#132948]'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              aria-label="กรองตามบทเรียน"
              className="rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-slate-200"
            >
              <option value="ทั้งหมด">บทเรียน: ทั้งหมด</option>
              {availableTopics.map((topic) => (
                <option key={topic} value={topic}>
                  บท: {topic}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="เรียงลำดับ"
              className="rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-slate-200"
            >
              <option value="newest">เรียง: ใหม่ล่าสุด</option>
              <option value="views">เรียง: ยอดเปิดดูสูงสุด</option>
              <option value="downloads">เรียง: ยอดดาวน์โหลดสูงสุด</option>
              <option value="title">เรียง: ชื่อ ก-ฮ</option>
            </select>
          </div>
        </div>
      </section>

      {/* Results Count */}
      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          พบเอกสารทั้งหมด{' '}
          <span className="font-bold text-slate-900 dark:text-white">
            {filteredDocs.length}
          </span>{' '}
          รายการ
        </p>
      </div>

      {/* Content Grid */}
      {loading ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-80 animate-pulse rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8] dark:border-[#1E3A5F] dark:bg-[#0E2038]"
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D6CFC0] bg-[#FFFDF8]/90 p-12 text-center dark:border-[#1E3A5F] dark:bg-[#0E2038]/90">
          <FileText className="h-12 w-12 text-slate-300 dark:text-slate-600" />
          <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
            ไม่พบเอกสารที่ตรงกับเงื่อนไข
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            ลองเปลี่ยนคำค้นหาหรือล้างตัวกรองระดับชั้นและประเภทสื่อ
          </p>
        </div>
      ) : (
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDocs.map((doc, index) => (
            <article
              key={doc.id}
              className="group animate-card-rise flex flex-col overflow-hidden rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 shadow-sm backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl dark:border-[#1E3A5F] dark:bg-[#0E2038]/95 dark:hover:border-sky-700"
              style={{ animationDelay: `${Math.min(index * 55, 275)}ms` }}
            >
              {/* Thumbnail */}
              <Link
                to={`/doc/${doc.id}`}
                className="relative block aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-slate-800"
              >
                {doc.thumbnail_url ? (
                  <img
                    src={doc.thumbnail_url}
                    alt={doc.title}
                    className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-indigo-50 text-indigo-400 dark:from-slate-800 dark:to-slate-900">
                    <FileText className="h-12 w-12" />
                    <span className="mt-1 text-xs font-medium">PDF Document</span>
                  </div>
                )}

                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  <span className="rounded-lg bg-slate-900/80 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-sm">
                    {doc.grade}
                  </span>
                  <span
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold backdrop-blur-sm ${
                      MATERIAL_BADGE_COLORS[doc.material_type] ||
                      'bg-white/90 text-slate-700 border-slate-200'
                    }`}
                  >
                    {doc.material_type}
                  </span>
                </div>

                {doc.page_count > 0 && (
                  <span className="absolute right-3 bottom-3 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                    {doc.page_count} หน้า
                  </span>
                )}
              </Link>

              {/* Card Body */}
              <div className="flex flex-1 flex-col p-5">
                <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  {doc.topic}
                </div>
                <Link to={`/doc/${doc.id}`} className="mt-1 block">
                  <h2 className="line-clamp-2 text-base font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                    {doc.title}
                  </h2>
                </Link>
                {doc.description && (
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {doc.description}
                  </p>
                )}

                {doc.tags && doc.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {doc.tags.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Stats + Actions */}
                <div className="mt-auto pt-4">
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1" title="ยอดเปิดดู">
                        <Eye className="h-3.5 w-3.5" />
                        {doc.view_count}
                      </span>
                      <span className="inline-flex items-center gap-1" title="ยอดดาวน์โหลด">
                        <Download className="h-3.5 w-3.5" />
                        {doc.download_count}
                      </span>
                    </div>
                    <span>{formatFileSize(doc.file_size)}</span>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <Link
                      to={`/doc/${doc.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      เปิดอ่าน PDF
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleQuickDownload(doc)}
                      title="ดาวน์โหลด PDF"
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShareDoc(doc)}
                      title="แชร์ลิงก์ / QR Code"
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <QrCode className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ShareModal doc={shareDoc} onClose={() => setShareDoc(null)} />
    </div>
  );
}
