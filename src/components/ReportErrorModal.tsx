import { AlertTriangle, CheckCircle2, Send, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { submitErrorReport } from '../lib/storageService';
import type { MathDocument } from '../types';

interface ReportErrorModalProps {
  doc: MathDocument | null;
  defaultPage?: number;
  onClose: () => void;
}

export function ReportErrorModal({ doc, defaultPage, onClose }: ReportErrorModalProps) {
  const [pageNumber, setPageNumber] = useState<string>(defaultPage ? String(defaultPage) : '');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  if (!doc) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setError('กรุณาระบุรายละเอียดข้อผิดพลาดที่พบ');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await submitErrorReport({
        document_id: doc.id,
        document_title: doc.title,
        page_number: pageNumber ? Number(pageNumber) : null,
        description: description.trim(),
        reporter_name: reporterName.trim(),
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถส่งรายงานได้ กรุณาลองใหม่');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8] p-6 shadow-2xl dark:border-[#1E3A5F] dark:bg-[#0E2038]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                รายงานข้อผิดพลาดของเนื้อหา
              </h3>
              <p className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                {doc.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-[#F3EFE4] hover:text-slate-600 dark:hover:bg-[#132948]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {submitted ? (
          <div className="mt-6 flex flex-col items-center py-4 text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
            <h4 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
              ส่งรายงานเรียบร้อยแล้ว
            </h4>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              ขอบคุณที่ช่วยแจ้งครับ ผู้สอนจะตรวจสอบและแก้ไขเอกสารให้ถูกต้องต่อไป
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              ปิดหน้าต่าง
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                หน้าที่พบข้อผิดพลาด (ถ้าทราบ)
              </label>
              <input
                type="number"
                min={1}
                max={doc.page_count || 999}
                value={pageNumber}
                onChange={(e) => setPageNumber(e.target.value)}
                placeholder={`เช่น 1${doc.page_count ? ` (ทั้งหมด ${doc.page_count} หน้า)` : ''}`}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                รายละเอียดข้อผิดพลาด <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="เช่น ข้อ 3 เครื่องหมายหน้า 2x น่าจะเป็นลบ, สูตรบรรทัดที่ 4 ขาดเลขยกกำลัง 2"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                ชื่อผู้แจ้ง (ไม่บังคับ)
              </label>
              <input
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="เช่น น้องมิน ม.3/1 (เว้นว่างได้)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {error && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-amber-700 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'กำลังส่ง...' : 'ส่งรายงาน'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
