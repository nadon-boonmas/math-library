import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileUp,
  ImagePlus,
  LogOut,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  MessageSquareWarning,
  Sigma,
  Settings2,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import katex from 'katex';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ShareModal } from '../components/ShareModal';
import { useAuth } from '../contexts/AuthContext';
import { formatFileSize } from '../lib/pdfUtils';
import {
  deleteDocument,
  deleteCustomFormula,
  deleteLibraryCategory,
  deleteErrorReport,
  deleteWebsiteIssueReport,
  getDocuments,
  getCustomFormulas,
  getErrorReports,
  getLibraryCategories,
  getWebsiteIssueReports,
  replaceDocumentPdf,
  saveLibraryCategory,
  saveCustomFormula,
  updateDocumentMetadata,
  updateErrorReportStatus,
  updateWebsiteIssueReportStatus,
  uploadDocument,
} from '../lib/storageService';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  type CategoryKind,
  type CustomFormula,
  type LibraryCategory,
  type ErrorReport,
  type MathDocument,
  type WebsiteIssueReport,
} from '../types';

type AdminTab = 'documents' | 'upload' | 'reports' | 'website-issues' | 'formulas' | 'categories';

const DEFAULT_FORMULA_CATEGORIES = [
  'พื้นฐานและร้อยละ',
  'พีชคณิต',
  'เลขยกกำลังและราก',
  'เรขาคณิต',
  'พิกัดและกราฟ',
  'ตรีโกณมิติ',
  'ลำดับและอนุกรม',
  'สถิติและความน่าจะเป็น',
  'แคลคูลัส',
  'ทฤษฎีจำนวน',
];

function extractErrorMessage(err: unknown, fallback: string): string {
  if (!err) return fallback;
  if (err instanceof Error) return err.message || fallback;
  if (typeof err === 'object') {
    const obj = err as { message?: string; error?: string; details?: string; statusCode?: string | number };
    const rawMsg = obj.message || obj.error || '';
    if (/maximum allowed size|payload too large|413/i.test(`${rawMsg} ${obj.statusCode ?? ''}`)) {
      return `ไฟล์มีขนาดใหญ่เกินกำหนดของ Supabase Free (ไม่เกิน 50 MB ต่อไฟล์) กรุณาย่อขนาดไฟล์ PDF แล้วลองใหม่อีกครั้ง (${rawMsg})`;
    }
    const parts = [rawMsg, obj.details].filter(Boolean);
    if (parts.length > 0) return parts.join(' — ');
  }
  if (typeof err === 'string' && err.trim()) return err;
  return fallback;
}

export function AdminPage() {
  const {
    user,
    loading: authLoading,
    isAdmin,
    loginWithPassword,
    loginWithGoogle,
    openAuthModal,
    logout,
  } = useAuth();

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  // Dashboard data
  const [activeTab, setActiveTab] = useState<AdminTab>('documents');
  const [docs, setDocs] = useState<MathDocument[]>([]);
  const [reports, setReports] = useState<ErrorReport[]>([]);
  const [websiteIssues, setWebsiteIssues] = useState<WebsiteIssueReport[]>([]);
  const [customFormulas, setCustomFormulas] = useState<CustomFormula[]>([]);
  const [categories, setCategories] = useState<LibraryCategory[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Custom formula management
  const [formulaCategory, setFormulaCategory] = useState('');
  const [formulaLabel, setFormulaLabel] = useState('');
  const [formulaLatex, setFormulaLatex] = useState('');
  const [editingFormula, setEditingFormula] = useState<CustomFormula | null>(null);
  const [savingFormula, setSavingFormula] = useState(false);
  const [formulaError, setFormulaError] = useState('');

  // Category management
  const [categoryKind, setCategoryKind] = useState<CategoryKind>('grade');
  const [categoryName, setCategoryName] = useState('');
  const [categorySort, setCategorySort] = useState(1);
  const [editingCategory, setEditingCategory] = useState<LibraryCategory | null>(null);

  // Document metadata editor
  const [editingDoc, setEditingDoc] = useState<MathDocument | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editGrade, setEditGrade] = useState('');
  const [editTopic, setEditTopic] = useState('');
  const [editMaterialType, setEditMaterialType] = useState('');
  const [editTags, setEditTags] = useState('');

  // Upload form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [grade, setGrade] = useState<string>('ม.1');
  const [topic, setTopic] = useState('');
  const [materialType, setMaterialType] = useState<string>('ใบงาน');
  const [tagsText, setTagsText] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');
  const [uploadErr, setUploadErr] = useState('');

  // Replace PDF state
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [replacingDocId, setReplacingDocId] = useState<string | null>(null);

  // Report filter
  const [reportFilter, setReportFilter] = useState<'all' | 'pending' | 'resolved'>('all');

  // Share modal
  const [shareDoc, setShareDoc] = useState<MathDocument | null>(null);

  const loadDashboardData = async () => {
    setDataLoading(true);
    try {
      const [docsData, reportsData, categoriesData, formulasData, websiteIssuesData] = await Promise.all([
        getDocuments(true),
        getErrorReports(),
        getLibraryCategories(),
        getCustomFormulas(true),
        getWebsiteIssueReports(),
      ]);
      setDocs(docsData);
      setReports(reportsData);
      setCategories(categoriesData);
      setCustomFormulas(formulasData);
      setWebsiteIssues(websiteIssuesData);
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadDashboardData();
    }
  }, [isAdmin]);

  const stats = useMemo(() => {
    const totalViews = docs.reduce((sum, d) => sum + d.view_count, 0);
    const totalDownloads = docs.reduce((sum, d) => sum + d.download_count, 0);
    const pendingReports = reports.filter((r) => r.status === 'pending').length;
    const pendingWebsiteIssues = websiteIssues.filter((report) => report.status === 'pending').length;
    return {
      totalDocs: docs.length,
      totalViews,
      totalDownloads,
      pendingReports,
      pendingWebsiteIssues,
    };
  }, [docs, reports, websiteIssues]);

  const filteredReports = useMemo(() => {
    if (reportFilter === 'all') return reports;
    return reports.filter((r) => r.status === reportFilter);
  }, [reports, reportFilter]);

  const filteredWebsiteIssues = useMemo(() => {
    if (reportFilter === 'all') return websiteIssues;
    return websiteIssues.filter((report) => report.status === reportFilter);
  }, [websiteIssues, reportFilter]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setSigningIn(true);
    setAuthError('');
    try {
      await loginWithPassword(email, password, 'admin');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError('');
    try {
      await loginWithGoogle('admin');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'เข้าสู่ระบบด้วย Google ไม่สำเร็จ');
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pdfFile) {
      setUploadErr('กรุณาเลือกไฟล์ PDF');
      return;
    }
    if (!title.trim() || !topic.trim()) {
      setUploadErr('กรุณากรอกชื่อเอกสารและบทเรียน');
      return;
    }

    setUploading(true);
    setUploadErr('');
    setUploadMsg('');
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const created = await uploadDocument({
        title: title.trim(),
        description: description.trim(),
        grade,
        topic: topic.trim(),
        material_type: materialType,
        tags,
        pdfFile,
        customThumbnailFile: thumbFile,
        is_published: true,
      });

      setDocs((prev) => [created, ...prev]);
      setTitle('');
      setDescription('');
      setTopic('');
      setTagsText('');
      setPdfFile(null);
      setThumbFile(null);
      setUploadMsg('อัปโหลดเอกสารเรียบร้อยแล้ว! นักเรียนสามารถเปิดดูได้ทันที');
      setActiveTab('documents');
    } catch (err) {
      const msg = extractErrorMessage(err, 'อัปโหลดไม่สำเร็จ');
      setUploadErr(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleTriggerReplace = (docId: string) => {
    setReplacingDocId(docId);
    replaceInputRef.current?.click();
  };

  const handleReplaceFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !replacingDocId) return;

    try {
      const updated = await replaceDocumentPdf(replacingDocId, file);
      setDocs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      alert('อัปโหลดไฟล์ PDF ใหม่ทับไฟล์เดิมเรียบร้อยแล้ว (ลิงก์และ QR Code เดิมยังใช้งานได้)');
    } catch (err) {
      alert(extractErrorMessage(err, 'อัปโหลดไฟล์ทับไม่สำเร็จ'));
    } finally {
      setReplacingDocId(null);
    }
  };

  const handleTogglePublish = async (doc: MathDocument) => {
    try {
      const updated = await updateDocumentMetadata(doc.id, {
        is_published: !doc.is_published,
      });
      setDocs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'อัปเดตสถานะไม่สำเร็จ');
    }
  };

  const openDocumentEditor = (doc: MathDocument) => {
    setEditingDoc(doc);
    setEditTitle(doc.title);
    setEditDescription(doc.description);
    setEditGrade(doc.grade);
    setEditTopic(doc.topic);
    setEditMaterialType(doc.material_type);
    setEditTags(doc.tags.join(', '));
  };

  const handleSaveDocumentMetadata = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingDoc) return;
    if (!editTitle.trim() || !editTopic.trim()) {
      alert('กรุณากรอกชื่อเอกสารและบทเรียน');
      return;
    }
    try {
      const updated = await updateDocumentMetadata(editingDoc.id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        grade: editGrade,
        topic: editTopic.trim(),
        material_type: editMaterialType,
        tags: editTags.split(',').map((tag) => tag.trim()).filter(Boolean),
      });
      setDocs((prev) => prev.map((doc) => (doc.id === updated.id ? updated : doc)));
      setEditingDoc(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'บันทึกเอกสารไม่สำเร็จ');
    }
  };

  const resetCategoryForm = () => {
    setEditingCategory(null);
    setCategoryName('');
    setCategorySort(1);
  };

  const openCategoryEditor = (category: LibraryCategory) => {
    setEditingCategory(category);
    setCategoryKind(category.kind);
    setCategoryName(category.name);
    setCategorySort(category.sort_order);
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!categoryName.trim()) {
      alert('กรุณากรอกชื่อหมวดหมู่');
      return;
    }
    try {
      const saved = await saveLibraryCategory({
        id: editingCategory?.id,
        kind: categoryKind,
        name: categoryName.trim(),
        sort_order: categorySort,
        is_active: editingCategory?.is_active ?? true,
      });
      setCategories((prev) => {
        const next = editingCategory
          ? prev.map((category) => (category.id === saved.id ? saved : category))
          : [...prev, saved];
        return next.sort((a, b) => a.sort_order - b.sort_order);
      });
      resetCategoryForm();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'บันทึกหมวดหมู่ไม่สำเร็จ');
    }
  };

  const handleToggleCategory = async (category: LibraryCategory) => {
    try {
      const saved = await saveLibraryCategory({
        id: category.id,
        kind: category.kind,
        name: category.name,
        sort_order: category.sort_order,
        is_active: !category.is_active,
      });
      setCategories((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'อัปเดตหมวดหมู่ไม่สำเร็จ');
    }
  };

  const handleDeleteCategory = async (category: LibraryCategory) => {
    if (!confirm(`ยืนยันการลบหมวดหมู่ "${category.name}" ?`)) return;
    try {
      await deleteLibraryCategory(category.id);
      setCategories((prev) => prev.filter((item) => item.id !== category.id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'ลบหมวดหมู่ไม่สำเร็จ');
    }
  };

  const resetFormulaForm = () => {
    setEditingFormula(null);
    setFormulaCategory('');
    setFormulaLabel('');
    setFormulaLatex('');
    setFormulaError('');
  };

  const openFormulaEditor = (formula: CustomFormula) => {
    setEditingFormula(formula);
    setFormulaCategory(formula.category);
    setFormulaLabel(formula.label);
    setFormulaLatex(formula.latex);
    setFormulaError('');
  };

  const handleSaveFormula = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) {
      setFormulaError('กรุณาเข้าสู่ระบบผู้ดูแลก่อนบันทึกสูตร');
      return;
    }
    const category = formulaCategory.trim();
    const label = formulaLabel.trim();
    const latex = formulaLatex.trim();
    if (!category || !label || !latex) {
      setFormulaError('กรุณากรอกหมวดหมู่ ชื่อสูตร และนิพจน์ LaTeX ให้ครบ');
      return;
    }

    try {
      katex.renderToString(latex, { throwOnError: true });
    } catch (err) {
      setFormulaError(err instanceof Error ? `นิพจน์ LaTeX ไม่ถูกต้อง: ${err.message}` : 'นิพจน์ LaTeX ไม่ถูกต้อง');
      return;
    }

    setSavingFormula(true);
    setFormulaError('');
    try {
      const saved = await saveCustomFormula({
        id: editingFormula?.id,
        category,
        label,
        latex,
        created_by: user.id,
        is_published: true,
      });
      setCustomFormulas((prev) => {
        const next = editingFormula
          ? prev.map((formula) => (formula.id === saved.id ? saved : formula))
          : [saved, ...prev];
        return next.sort((a, b) => a.category.localeCompare(b.category, 'th'));
      });
      resetFormulaForm();
    } catch (err) {
      setFormulaError(err instanceof Error ? err.message : 'บันทึกสูตรไม่สำเร็จ');
    } finally {
      setSavingFormula(false);
    }
  };

  const handleDeleteFormula = async (formula: CustomFormula) => {
    if (!confirm(`ยืนยันการลบสูตร "${formula.label}" ?`)) return;
    try {
      await deleteCustomFormula(formula.id);
      setCustomFormulas((prev) => prev.filter((item) => item.id !== formula.id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'ลบสูตรไม่สำเร็จ');
    }
  };

  const handleToggleWebsiteIssueStatus = async (report: WebsiteIssueReport) => {
    const nextStatus = report.status === 'pending' ? 'resolved' : 'pending';
    try {
      await updateWebsiteIssueReportStatus(report.id, nextStatus);
      setWebsiteIssues((prev) =>
        prev.map((item) =>
          item.id === report.id
            ? {
                ...item,
                status: nextStatus,
                resolved_at: nextStatus === 'resolved' ? new Date().toISOString() : null,
              }
            : item
        )
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'อัปเดตสถานะรายงานไม่สำเร็จ');
    }
  };

  const handleDeleteWebsiteIssue = async (report: WebsiteIssueReport) => {
    if (!confirm(`ยืนยันการลบรายงาน "${report.title}" ?`)) return;
    try {
      await deleteWebsiteIssueReport(report.id);
      setWebsiteIssues((prev) => prev.filter((item) => item.id !== report.id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'ลบรายงานไม่สำเร็จ');
    }
  };

  const handleDeleteDoc = async (doc: MathDocument) => {
    if (!confirm(`ยืนยันการลบ "${doc.title}" ?`)) return;
    try {
      await deleteDocument(doc);
      setDocs((prev) => prev.filter((d) => d.id !== doc.id));
      setReports((prev) => prev.filter((r) => r.document_id !== doc.id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'ลบเอกสารไม่สำเร็จ');
    }
  };

  const handleToggleReportStatus = async (report: ErrorReport) => {
    const nextStatus = report.status === 'pending' ? 'resolved' : 'pending';
    try {
      await updateErrorReportStatus(report.id, nextStatus, report.admin_note);
      setReports((prev) =>
        prev.map((r) =>
          r.id === report.id
            ? {
                ...r,
                status: nextStatus,
                resolved_at: nextStatus === 'resolved' ? new Date().toISOString() : null,
              }
            : r
        )
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'อัปเดตสถานะรายงานไม่สำเร็จ');
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!confirm('ยืนยันการลบรายงานนี้?')) return;
    try {
      await deleteErrorReport(reportId);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'ลบรายงานไม่สำเร็จ');
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-slate-500">
        กำลังตรวจสอบสิทธิ์ผู้สอน...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-3xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-6 shadow-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/95 sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
            เข้าสู่ระบบผู้สอน (Admin)
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            สำหรับอัปโหลดไฟล์ PDF จัดการบทเรียน และตรวจสอบรายงานข้อผิดพลาดจากนักเรียน
          </p>

          {!isSupabaseConfigured && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
              <strong>Demo Mode:</strong> ยังไม่ได้เชื่อมต่อ Supabase คุณสามารถกรอกอีเมล/รหัสผ่านใดก็ได้ หรือกดปุ่มเข้าสู่ระบบทันทีเพื่อทดลองใช้งาน
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                อีเมลผู้สอน
              </label>
              <input
                type="email"
                required={isSupabaseConfigured}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teacher@school.ac.th"
                className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                รหัสผ่าน
              </label>
              <input
                type="password"
                required={isSupabaseConfigured}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
              />
            </div>

            {authError && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {signingIn ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            หรือ
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full rounded-xl border border-[#E4DFD1] bg-[#FFFDF8]/95 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {isSupabaseConfigured
              ? 'เข้าสู่ระบบด้วย Google'
              : 'ทดลองเข้าสู่ระบบผู้สอนทันที (Demo)'}
          </button>
          <button
            type="button"
            onClick={() => openAuthModal({ mode: 'forgot' })}
            className="mt-3 block w-full text-center text-xs font-medium text-indigo-600 hover:underline dark:text-sky-400"
          >
            ลืมรหัสผ่าน?
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-3xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-6 text-center shadow-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/95 sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
            ไม่มีสิทธิ์เข้าถึงหน้าผู้สอน
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            บัญชี <strong className="text-slate-800 dark:text-slate-200">{user.email}</strong>{' '}
            เป็นบัญชีผู้ใช้ทั่วไป หากคุณเป็นผู้สอน กรุณาให้ผู้ดูแลฐานข้อมูลกำหนดสิทธิ์{' '}
            <code className="rounded bg-[#F3EFE4] px-1.5 py-0.5 text-xs dark:bg-[#0B192D]">
              role = &apos;admin&apos;
            </code>{' '}
            ในตาราง <code className="rounded bg-[#F3EFE4] px-1.5 py-0.5 text-xs dark:bg-[#0B192D]">profiles</code>
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link
              to="/library"
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700 dark:bg-sky-500 dark:text-slate-950"
            >
              กลับไปคลังเอกสาร
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-[#E4DFD1] bg-[#FFFDF8] px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-[#F3EFE4] dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-slate-200"
            >
              สลับบัญชี / ออกจากระบบ
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <input
        ref={replaceInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={handleReplaceFileChange}
      />

      {/* Top Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            แดชบอร์ดผู้สอน (Admin)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            เข้าสู่ระบบในชื่อ: {user.email}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            อัปโหลด PDF ใหม่
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            ออกจากระบบ
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-4 shadow-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/95">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            เอกสารทั้งหมด
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalDocs}
          </div>
        </div>
        <div className="rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-4 shadow-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/95">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            ยอดเปิดดูรวม
          </div>
          <div className="mt-1 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {stats.totalViews}
          </div>
        </div>
        <div className="rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-4 shadow-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/95">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            ยอดดาวน์โหลดรวม
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {stats.totalDownloads}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className="rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-4 text-left shadow-sm transition hover:border-amber-300 dark:border-[#1E3A5F] dark:bg-[#0E2038]/95"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            รายงานข้อผิดพลาด (รอแก้ไข)
          </div>
          <div className="mt-1 flex items-center gap-2 text-2xl font-bold text-amber-600 dark:text-amber-400">
            {stats.pendingReports}
            {stats.pendingReports > 0 && <AlertTriangle className="h-5 w-5" />}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('website-issues')}
          className="rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-4 text-left shadow-sm transition hover:border-rose-300 dark:border-[#1E3A5F] dark:bg-[#0E2038]/95"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            ปัญหาเว็บไซต์ (รอตรวจสอบ)
          </div>
          <div className="mt-1 flex items-center gap-2 text-2xl font-bold text-rose-600 dark:text-rose-400">
            {stats.pendingWebsiteIssues}
            {stats.pendingWebsiteIssues > 0 && <MessageSquareWarning className="h-5 w-5" />}
          </div>
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('documents')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'documents'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          จัดการเอกสาร ({docs.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('upload')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'upload'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          อัปโหลดไฟล์ PDF
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'reports'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          รายงานข้อผิดพลาด
          {stats.pendingReports > 0 && (
            <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white">
              {stats.pendingReports}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('website-issues')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'website-issues'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <MessageSquareWarning className="h-4 w-4" />
          ปัญหาเว็บไซต์
          {stats.pendingWebsiteIssues > 0 && (
            <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
              {stats.pendingWebsiteIssues}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('formulas')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'formulas'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Sigma className="h-4 w-4" />
          จัดการสูตร ({customFormulas.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('categories')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'categories'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Settings2 className="h-4 w-4" />
          จัดการหมวดหมู่
        </button>
      </div>

      {uploadMsg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {uploadMsg}
        </div>
      )}

      {/* Tab 1: Document List */}
      {activeTab === 'documents' && (
        <div className="mt-5 space-y-3">
          {dataLoading ? (
            <p className="py-8 text-center text-sm text-slate-500">กำลังโหลด...</p>
          ) : docs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
              ยังไม่มีเอกสารในระบบ กดปุ่ม &quot;อัปโหลด PDF ใหม่&quot; เพื่อเริ่มต้น
            </div>
          ) : (
            docs.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col gap-4 rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-4 shadow-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/95 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-4">
                  {doc.thumbnail_url ? (
                    <img
                      src={doc.thumbnail_url}
                      alt={doc.title}
                      className="h-20 w-16 shrink-0 rounded-lg border border-slate-200 object-cover object-top dark:border-slate-700"
                    />
                  ) : (
                    <div className="flex h-20 w-16 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-400 dark:bg-slate-800">
                      PDF
                    </div>
                  )}

                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white dark:bg-slate-700">
                        {doc.grade}
                      </span>
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {doc.material_type}
                      </span>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        • {doc.topic}
                      </span>
                      {!doc.is_published && (
                        <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                          ซ่อนอยู่
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                      {doc.title}
                    </h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" /> {doc.view_count}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Download className="h-3.5 w-3.5" /> {doc.download_count}
                      </span>
                      <span>{doc.page_count} หน้า</span>
                      <span>{formatFileSize(doc.file_size)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openDocumentEditor(doc)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    แก้ไข
                  </button>
                  <Link
                    to={`/doc/${doc.id}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    เปิดดู
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShareDoc(doc)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    QR
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTriggerReplace(doc.id)}
                    title="อัปโหลดไฟล์ PDF ใหม่ทับไฟล์เดิมโดยใช้ลิงก์เดิม"
                    className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    อัปโหลดไฟล์ทับ
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(doc)}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                  >
                    {doc.is_published ? 'ซ่อน' : 'เผยแพร่'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteDoc(doc)}
                    title="ลบเอกสาร"
                    className="rounded-xl border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Category Management */}
      {activeTab === 'categories' && (
        <div className="mt-5 grid gap-5 lg:grid-cols-[340px_1fr]">
          <form
            onSubmit={handleSaveCategory}
            className="h-fit rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-5 shadow-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/95"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {editingCategory ? 'แก้ไขหมวดหมู่' : 'เพิ่มหมวดหมู่'}
            </h2>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  ประเภทหมวดหมู่
                </label>
                <select
                  value={categoryKind}
                  onChange={(e) => setCategoryKind(e.target.value as CategoryKind)}
                  disabled={Boolean(editingCategory)}
                  className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3 py-2 text-sm dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
                >
                  <option value="grade">ระดับชั้น</option>
                  <option value="material_type">ประเภทสื่อ</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  ชื่อหมวดหมู่
                </label>
                <input
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder={categoryKind === 'grade' ? 'เช่น ม.ปรับ' : 'เช่น ใบกิจกรรม'}
                  className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3 py-2 text-sm dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  ลำดับ
                </label>
                <input
                  type="number"
                  min={1}
                  value={categorySort}
                  onChange={(e) => setCategorySort(Number(e.target.value) || 1)}
                  className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3 py-2 text-sm dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
                />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                {editingCategory ? 'บันทึกการแก้ไข' : 'เพิ่มหมวดหมู่'}
              </button>
              {editingCategory && (
                <button
                  type="button"
                  onClick={resetCategoryForm}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700"
                >
                  ยกเลิก
                </button>
              )}
            </div>
          </form>

          <div className="space-y-5">
            {(['grade', 'material_type'] as CategoryKind[]).map((kind) => (
              <section
                key={kind}
                className="rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-5 shadow-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/95"
              >
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {kind === 'grade' ? 'ระดับชั้น' : 'ประเภทสื่อ'}
                </h3>
                <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                  {categories.filter((category) => category.kind === kind).map((category) => (
                    <div key={category.id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {category.name}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          ลำดับ {category.sort_order} · {category.is_active ? 'ใช้งานอยู่' : 'ซ่อนอยู่'}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleCategory(category)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700"
                        >
                          {category.is_active ? 'ซ่อน' : 'เปิดใช้'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openCategoryEditor(category)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-indigo-600 dark:border-slate-700"
                        >
                          แก้ไข
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(category)}
                          className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs text-rose-600 dark:border-rose-900"
                        >
                          ลบ
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Upload Form */}
      {activeTab === 'upload' && (
        <form
          onSubmit={handleUploadSubmit}
          className="mt-5 max-w-2xl space-y-5 rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-6 shadow-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/95"
        >
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            อัปโหลดเอกสาร PDF ใหม่
          </h2>

          {/* PDF File Input */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              ไฟล์ PDF <span className="text-rose-500">*</span>
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-[#1E3A5F] dark:bg-[#0B192D]/60">
              <FileUp className="h-8 w-8 text-indigo-500" />
              <span className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                {pdfFile ? pdfFile.name : 'คลิกเพื่อเลือกไฟล์ PDF'}
              </span>
              <span className="mt-1 text-xs text-slate-400">
                {pdfFile
                  ? `ขนาด ${formatFileSize(pdfFile.size)}`
                  : 'ระบบจะสร้างภาพปก (Thumbnail) จากหน้าแรกให้อัตโนมัติ'}
              </span>
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setPdfFile(f);
                  if (f && !title) {
                    setTitle(f.name.replace(/\.pdf$/i, ''));
                  }
                }}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                ระดับชั้น <span className="text-rose-500">*</span>
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
              >
                {categories.filter((category) => category.kind === 'grade' && category.is_active).map((category) => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                ประเภทสื่อ <span className="text-rose-500">*</span>
              </label>
              <select
                value={materialType}
                onChange={(e) => setMaterialType(e.target.value)}
                className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
              >
                {categories.filter((category) => category.kind === 'material_type' && category.is_active).map((category) => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              บทเรียน / หัวข้อ <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="เช่น สมการเชิงเส้น, ตรีโกณมิติ, แคลคูลัสเบื้องต้น"
              className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              ชื่อเอกสาร <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น ใบงานที่ 1 เรื่อง การแก้สมการเชิงเส้นตัวแปรเดียว"
              className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              คำอธิบายสั้นๆ
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="รายละเอียดเนื้อหาหรือคำแนะนำสำหรับนักเรียน"
              className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                แท็ก (คั่นด้วยจุลภาค ,)
              </label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="เช่น เทอม 1, กลางภาค, A-Level"
                className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                ภาพปกกำหนดเอง (ไม่บังคับ)
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-xs text-slate-600 hover:bg-slate-100 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-slate-300">
                <ImagePlus className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="truncate">
                  {thumbFile ? thumbFile.name : 'อัปโหลดรูปปก (ถ้าไม่ใส่จะดึงหน้า 1)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setThumbFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          {uploadErr && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
              {uploadErr}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('documents')}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Upload className="h-4 w-4" />
              {uploading ? 'กำลังอัปโหลด...' : 'บันทึกและเผยแพร่'}
            </button>
          </div>
        </form>
      )}

      {/* Tab 3: Error Reports */}
      {activeTab === 'reports' && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', 'ทั้งหมด'],
                ['pending', 'รอแก้ไข'],
                ['resolved', 'แก้ไขแล้ว'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setReportFilter(key)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  reportFilter === key
                    ? 'bg-indigo-600 text-white'
                    : 'border border-[#E4DFD1] bg-[#FFFDF8]/95 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredReports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
              ไม่มีรายงานข้อผิดพลาดในหมวดนี้
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReports.map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-5 shadow-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/95"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            rep.status === 'pending'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          }`}
                        >
                          {rep.status === 'pending' ? 'รอแก้ไข' : 'แก้ไขแล้ว'}
                        </span>
                        {rep.page_number && (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            หน้าที่ {rep.page_number}
                          </span>
                        )}
                        <span className="text-xs text-slate-400">
                          {new Date(rep.created_at).toLocaleString('th-TH')}
                        </span>
                      </div>

                      <Link
                        to={`/doc/${rep.document_id}`}
                        className="mt-1.5 inline-flex items-center gap-1 text-sm font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        {rep.document_title}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>

                      <p className="mt-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                        {rep.description}
                      </p>

                      {rep.reporter_name && (
                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                          ผู้แจ้ง: {rep.reporter_name}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                      <button
                        type="button"
                        onClick={() => handleTriggerReplace(rep.document_id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        อัปโหลดไฟล์แก้ทับ
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleReportStatus(rep)}
                        className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                          rep.status === 'pending'
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {rep.status === 'pending' ? 'ทำเครื่องหมายแก้ไขแล้ว' : 'เปิดสถานะรอแก้ไข'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteReport(rep.id)}
                        className="rounded-xl border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'formulas' && (
        <div className="mt-5 grid gap-5 lg:grid-cols-[380px_1fr]">
          <form
            onSubmit={handleSaveFormula}
            className="h-fit space-y-4 rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-5 shadow-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/95"
          >
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingFormula ? 'แก้ไขสูตร' : 'เพิ่มสูตรใหม่'}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                สูตรจะแสดงให้ผู้เข้าชมเห็นทันทีหลังบันทึก
              </p>
            </div>
            <div>
              <label htmlFor="formula-category" className="mb-1.5 block text-xs font-semibold">
                หมวดหมู่
              </label>
              <input
                id="formula-category"
                required
                maxLength={80}
                list="formula-category-options"
                value={formulaCategory}
                onChange={(event) => setFormulaCategory(event.target.value)}
                placeholder="เลือกหรือพิมพ์หมวดใหม่"
                className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
              />
              <datalist id="formula-category-options">
                {[...new Set([...DEFAULT_FORMULA_CATEGORIES, ...customFormulas.map((formula) => formula.category)])]
                  .sort((a, b) => a.localeCompare(b, 'th'))
                  .map((category) => <option key={category} value={category} />)}
              </datalist>
            </div>
            <div>
              <label htmlFor="formula-label" className="mb-1.5 block text-xs font-semibold">
                ชื่อสูตร
              </label>
              <input
                id="formula-label"
                required
                maxLength={120}
                value={formulaLabel}
                onChange={(event) => setFormulaLabel(event.target.value)}
                placeholder="เช่น สูตรหาพื้นที่วงกลม"
                className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="formula-latex" className="mb-1.5 block text-xs font-semibold">
                สูตร LaTeX
              </label>
              <textarea
                id="formula-latex"
                required
                maxLength={2000}
                rows={4}
                spellCheck={false}
                value={formulaLatex}
                onChange={(event) => setFormulaLatex(event.target.value)}
                placeholder="เช่น A = \\pi r^2"
                className="w-full resize-y rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
              />
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                ใช้คำสั่ง LaTeX เช่น \frac{'{a}{b}'} สำหรับเศษส่วน และ \sqrt{'{x}'} สำหรับรากที่สอง
              </p>
            </div>
            {formulaError && (
              <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
                {formulaError}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={savingFormula}
                className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {savingFormula ? 'กำลังบันทึก...' : editingFormula ? 'บันทึกการแก้ไข' : 'เพิ่มสูตร'}
              </button>
              {editingFormula && (
                <button
                  type="button"
                  onClick={resetFormulaForm}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  ยกเลิก
                </button>
              )}
            </div>
          </form>

          <section className="rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-5 shadow-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/95">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              สูตรที่แอดมินเพิ่ม ({customFormulas.length})
            </h2>
            {customFormulas.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                ยังไม่มีสูตรที่เพิ่มเอง
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {customFormulas.map((formula) => (
                  <div key={formula.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {formula.category}
                      </span>
                      <h3 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                        {formula.label}
                      </h3>
                      <code className="mt-1 block break-all text-xs text-slate-500 dark:text-slate-400">
                        {formula.latex}
                      </code>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => openFormulaEditor(formula)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-indigo-600 dark:border-slate-700 dark:text-sky-300"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        แก้ไข
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteFormula(formula)}
                        className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs text-rose-600 dark:border-rose-900"
                      >
                        ลบ
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'website-issues' && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', 'ทั้งหมด'],
                ['pending', 'รอตรวจสอบ'],
                ['resolved', 'จัดการแล้ว'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setReportFilter(key)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  reportFilter === key
                    ? 'bg-indigo-600 text-white'
                    : 'border border-[#E4DFD1] bg-[#FFFDF8]/95 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredWebsiteIssues.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
              ไม่มีรายงานปัญหาเว็บไซต์ในหมวดนี้
            </div>
          ) : (
            <div className="space-y-3">
              {filteredWebsiteIssues.map((report) => (
                <article
                  key={report.id}
                  className="rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-5 shadow-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/95"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          report.status === 'pending'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        }`}>
                          {report.status === 'pending' ? 'รอตรวจสอบ' : 'จัดการแล้ว'}
                        </span>
                        <span className="text-xs text-slate-400">
                          {new Date(report.created_at).toLocaleString('th-TH')}
                        </span>
                      </div>
                      <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                        {report.title}
                      </h3>
                      <p className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                        {report.description}
                      </p>
                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        ผู้แจ้ง: {report.reporter_name || 'ไม่ระบุชื่อ'} ({report.reporter_email})
                      </p>
                      {report.page_url && (
                        <a
                          href={report.page_url}
                          className="mt-1 inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline dark:text-sky-400"
                        >
                          หน้าที่พบปัญหา: {report.page_url}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleWebsiteIssueStatus(report)}
                        className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                          report.status === 'pending'
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {report.status === 'pending' ? 'ทำเครื่องหมายจัดการแล้ว' : 'เปิดสถานะรอตรวจสอบ'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteWebsiteIssue(report)}
                        aria-label={`ลบรายงาน ${report.title}`}
                        className="rounded-xl border border-rose-200 p-2 text-rose-600 dark:border-rose-900"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {editingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveDocumentMetadata}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8] p-6 shadow-2xl dark:border-[#1E3A5F] dark:bg-[#0E2038]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">แก้ไขข้อมูลเอกสาร</h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  แก้ชื่อ หมวดหมู่ บทเรียน คำอธิบาย และแท็กได้ทันที
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingDoc(null)}
                className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                ปิด
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">ชื่อเอกสาร</label>
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">ระดับชั้น</label>
                  <select
                    value={editGrade}
                    onChange={(e) => setEditGrade(e.target.value)}
                    className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
                  >
                    {categories.filter((category) => category.kind === 'grade' && category.is_active).map((category) => (
                      <option key={category.id} value={category.name}>{category.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">ประเภทสื่อ</label>
                  <select
                    value={editMaterialType}
                    onChange={(e) => setEditMaterialType(e.target.value)}
                    className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
                  >
                    {categories.filter((category) => category.kind === 'material_type' && category.is_active).map((category) => (
                      <option key={category.id} value={category.name}>{category.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">บทเรียน / หัวข้อ</label>
                <input
                  value={editTopic}
                  onChange={(e) => setEditTopic(e.target.value)}
                  className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">คำอธิบาย</label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full resize-y rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">แท็ก (คั่นด้วย comma)</label>
                <input
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  placeholder="สมการ, ม.1, เทอม 2"
                  className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingDoc(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                บันทึกข้อมูล
              </button>
            </div>
          </form>
        </div>
      )}

      <ShareModal doc={shareDoc} onClose={() => setShareDoc(null)} />
    </div>
  );
}
