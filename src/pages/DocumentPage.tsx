import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  Lock,
  LogIn,
  QrCode,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ReportErrorModal } from '../components/ReportErrorModal';
import { ShareModal } from '../components/ShareModal';
import { useAuth } from '../contexts/AuthContext';
import { formatFileSize, pdfjsLib } from '../lib/pdfUtils';
import {
  getDocumentById,
  incrementDownloadCount,
  incrementViewCount,
} from '../lib/storageService';
import type { MathDocument } from '../types';

export function DocumentPage() {
  const { id } = useParams<{ id: string }>();
  const { user, openAuthModal } = useAuth();
  const [doc, setDoc] = useState<MathDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [pdfProxy, setPdfProxy] = useState<PDFDocumentProxy | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1.2);
  const [rendering, setRendering] = useState(false);

  const [shareOpen, setShareOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const viewIncrementedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    setLoading(true);
    setError('');

    getDocumentById(id)
      .then((found) => {
        if (!mounted) return;
        if (!found) {
          setError('ไม่พบเอกสารนี้ หรือเอกสารถูกลบไปแล้ว');
          return;
        }
        setDoc(found);
        if (viewIncrementedRef.current !== found.id) {
          viewIncrementedRef.current = found.id;
          incrementViewCount(found.id).catch(() => {});
          setDoc((prev) => (prev ? { ...prev, view_count: prev.view_count + 1 } : prev));
        }
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'โหลดเอกสารไม่สำเร็จ');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [id]);

  // Load PDF into PDF.js only when user is authenticated
  useEffect(() => {
    if (!doc?.pdf_url || !user) {
      setPdfProxy(null);
      setTotalPages(0);
      return;
    }
    let cancelled = false;
    let loadedPdf: PDFDocumentProxy | null = null;

    pdfjsLib
      .getDocument(doc.pdf_url)
      .promise.then((pdf) => {
        if (cancelled) {
          pdf.destroy();
          return;
        }
        loadedPdf = pdf;
        setPdfProxy(pdf);
        setTotalPages(pdf.numPages);
        setPageNum(1);
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('PDF load error:', err);
          setError('ไม่สามารถเปิดไฟล์ PDF ได้');
        }
      });

    return () => {
      cancelled = true;
      if (loadedPdf) {
        loadedPdf.destroy();
      }
    };
  }, [doc?.pdf_url, user]);

  // Render active page to canvas with HiDPI support
  useEffect(() => {
    if (!pdfProxy || !canvasRef.current) return;
    let cancelled = false;
    setRendering(true);

    pdfProxy
      .getPage(pageNum)
      .then((page) => {
        if (cancelled || !canvasRef.current) return;
        const containerWidth = containerRef.current
          ? Math.max(containerRef.current.clientWidth - 32, 280)
          : 800;

        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = Math.min(containerWidth / baseViewport.width, 1.5);
        const effectiveScale = fitScale * scale;
        const viewport = page.getViewport({ scale: effectiveScale });

        const dpr = window.devicePixelRatio || 1;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        return page.render({
          canvasContext: ctx,
          viewport,
        }).promise;
      })
      .catch((err) => {
        if (!cancelled) console.error('Render error:', err);
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pdfProxy, pageNum, scale]);

  const executeDownload = async () => {
    if (!doc) return;
    await incrementDownloadCount(doc.id).catch(() => {});
    setDoc((prev) => (prev ? { ...prev, download_count: prev.download_count + 1 } : prev));
    const a = document.createElement('a');
    a.href = doc.pdf_url;
    a.download = `${doc.title}.pdf`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  const handleDownload = () => {
    if (!user) {
      openAuthModal({
        mode: 'login',
        message: 'กรุณาเข้าสู่ระบบเพื่อดาวน์โหลดเอกสาร PDF',
        onSuccess: () => {
          void executeDownload();
        },
      });
      return;
    }
    void executeDownload();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-slate-500">
        กำลังโหลดเอกสาร...
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-base font-semibold text-rose-600 dark:text-rose-400">
          {error || 'ไม่พบเอกสาร'}
        </p>
        <Link
          to="/library"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          กลับไปคลังเอกสาร
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      {/* Header bar */}
      <div className="rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-4 shadow-sm transition-colors duration-300 dark:border-[#1E3A5F] dark:bg-[#0E2038]/95 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <Link
              to="/library"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:underline dark:text-sky-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              กลับไปคลังเอกสาร
            </Link>
            <h1 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
              {doc.title}
            </h1>
            {doc.description && (
              <p className="mt-1 max-w-2xl text-xs text-slate-500 dark:text-slate-400">
                {doc.description}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="rounded-md bg-slate-900 px-2 py-0.5 font-semibold text-white dark:bg-[#132948] dark:text-sky-200">
                {doc.grade}
              </span>
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700 dark:bg-sky-950/70 dark:text-sky-300">
                {doc.material_type}
              </span>
              <span className="font-medium text-slate-700 dark:text-slate-300">
                บท: {doc.topic}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Eye className="h-3.5 w-3.5" /> {doc.view_count}
              </span>
              <span className="inline-flex items-center gap-1">
                <Download className="h-3.5 w-3.5" /> {doc.download_count}
              </span>
              {doc.page_count > 0 && <span>• {doc.page_count} หน้า</span>}
              <span>• {formatFileSize(doc.file_size)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {user ? <Download className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              {user ? 'ดาวน์โหลด PDF' : 'เข้าสู่ระบบเพื่อดาวน์โหลด'}
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4DFD1] bg-[#FFFDF8] px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-[#F3EFE4] dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-slate-200 dark:hover:bg-[#132948]"
            >
              <QrCode className="h-4 w-4" />
              แชร์ / QR
            </button>
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
            >
              <AlertTriangle className="h-4 w-4" />
              แจ้งข้อผิดพลาด
            </button>
            <Link
              to="/formulas"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4DFD1] px-3 py-2 text-xs font-medium text-slate-600 hover:bg-[#F3EFE4] dark:border-[#1E3A5F] dark:text-slate-300 dark:hover:bg-[#132948]"
            >
              <Calculator className="h-4 w-4" />
              สูตรอ้างอิง
            </Link>
          </div>
        </div>
      </div>

      {!user ? (
        /* Locked PDF Gate for Guests */
        <div className="mt-4 overflow-hidden rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 shadow-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/95">
          <div className="relative flex min-h-[52vh] flex-col items-center justify-center p-8 text-center">
            {doc.thumbnail_url && (
              <img
                src={doc.thumbnail_url}
                alt={doc.title}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover object-top opacity-15 blur-md dark:opacity-10"
              />
            )}
            <div className="relative z-10 max-w-md rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-6 shadow-lg backdrop-blur-md dark:border-[#1E3A5F] dark:bg-[#0B192D]/95 sm:p-8">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-sky-950/70 dark:text-sky-400">
                <Lock className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                ลงชื่อเข้าใช้เพื่อเปิดอ่านเอกสาร PDF
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                เอกสารนี้พร้อมให้เปิดอ่านและดาวน์โหลดแล้ว เพียงเข้าสู่ระบบด้วยบัญชี Google
                หรืออีเมลของคุณเพื่อปลดล็อกเนื้อหาทั้งหมดฟรี
              </p>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal({
                      mode: 'login',
                      message: `เข้าสู่ระบบเพื่อเปิดอ่าน "${doc.title}"`,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                >
                  <LogIn className="h-4 w-4" />
                  เข้าสู่ระบบ
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal({
                      mode: 'signup',
                      message: 'สมัครสมาชิกฟรีเพื่อเปิดอ่านเอกสาร PDF',
                    })
                  }
                  className="inline-flex items-center justify-center rounded-xl border border-[#E4DFD1] bg-[#FFFDF8] px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-[#F3EFE4] dark:border-[#1E3A5F] dark:bg-[#0E2038] dark:text-slate-200 dark:hover:bg-[#132948]"
                >
                  สมัครสมาชิกใหม่
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* PDF Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 px-4 py-2.5 shadow-sm transition-colors duration-300 dark:border-[#1E3A5F] dark:bg-[#0E2038]/95">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pageNum <= 1}
                onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E4DFD1] px-2.5 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-40 dark:border-[#1E3A5F] dark:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
                ก่อนหน้า
              </button>
              <span className="px-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                หน้า {pageNum} / {totalPages || doc.page_count || 1}
              </span>
              <button
                type="button"
                disabled={pageNum >= totalPages}
                onClick={() => setPageNum((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E4DFD1] px-2.5 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-40 dark:border-[#1E3A5F] dark:text-slate-200"
              >
                ถัดไป
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
                title="ซูมออก"
                className="rounded-lg border border-[#E4DFD1] p-1.5 text-slate-600 hover:bg-[#F3EFE4] dark:border-[#1E3A5F] dark:text-slate-300 dark:hover:bg-[#132948]"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="min-w-[46px] text-center text-xs font-medium text-slate-600 dark:text-slate-300">
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setScale((s) => Math.min(2.2, +(s + 0.15).toFixed(2)))}
                title="ซูมเข้า"
                className="rounded-lg border border-[#E4DFD1] p-1.5 text-slate-600 hover:bg-[#F3EFE4] dark:border-[#1E3A5F] dark:text-slate-300 dark:hover:bg-[#132948]"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <a
                href={doc.pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                title="เปิดแท็บใหม่"
                className="ml-1 inline-flex items-center gap-1 rounded-lg border border-[#E4DFD1] px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-[#F3EFE4] dark:border-[#1E3A5F] dark:text-slate-300 dark:hover:bg-[#132948]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">แท็บใหม่</span>
              </a>
            </div>
          </div>

          {/* PDF Canvas Container */}
          <div
            ref={containerRef}
            className="mt-4 flex min-h-[60vh] flex-col items-center overflow-x-auto rounded-2xl border border-[#E4DFD1] bg-[#EAE5D7]/70 p-4 dark:border-[#1E3A5F] dark:bg-[#06101E]"
          >
            {rendering && (
              <div className="mb-2 text-xs text-slate-500">กำลังแสดงผลหน้า {pageNum}...</div>
            )}
            <canvas
              ref={canvasRef}
              className="rounded-lg bg-white shadow-lg"
            />
          </div>
        </>
      )}

      <ShareModal doc={shareOpen ? doc : null} onClose={() => setShareOpen(false)} />
      <ReportErrorModal
        doc={reportOpen ? doc : null}
        defaultPage={pageNum}
        onClose={() => setReportOpen(false)}
      />
    </div>
  );
}
