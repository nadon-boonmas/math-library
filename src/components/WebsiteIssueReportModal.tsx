import { AlertCircle, CheckCircle2, Send, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useState, type FormEvent } from 'react';
import { submitWebsiteIssueReport } from '../lib/storageService';
import type { UserProfile } from '../types';

interface WebsiteIssueReportModalProps {
  user: UserProfile;
  onClose: () => void;
}

export function WebsiteIssueReportModal({ user, onClose }: WebsiteIssueReportModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('กรุณากรอกหัวข้อและรายละเอียดปัญหา');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await submitWebsiteIssueReport({
        user_id: user.id,
        reporter_email: user.email,
        reporter_name: user.display_name,
        title: title.trim(),
        description: description.trim(),
        page_url: `${window.location.pathname}${window.location.search}${window.location.hash}`,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ส่งรายงานไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal((
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="website-issue-title"
        className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8] p-6 shadow-2xl dark:border-[#1E3A5F] dark:bg-[#0E2038]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 id="website-issue-title" className="text-base font-bold text-slate-900 dark:text-white">
                แจ้งปัญหาเว็บไซต์
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ส่งในชื่อ {user.display_name || user.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-[#F3EFE4] hover:text-slate-600 dark:hover:bg-[#132948]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {submitted ? (
          <div className="mt-6 flex flex-col items-center py-4 text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
            <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
              ส่งรายงานเรียบร้อยแล้ว
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              ขอบคุณที่ช่วยแจ้งปัญหา ทีมผู้ดูแลจะตรวจสอบให้ครับ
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
              <label htmlFor="website-issue-subject" className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                หัวข้อปัญหา <span className="text-rose-500">*</span>
              </label>
              <input
                id="website-issue-subject"
                required
                maxLength={120}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="เช่น เปิดเอกสารไม่ได้ หรือปุ่มค้นหาไม่ทำงาน"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="website-issue-description" className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                รายละเอียด <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="website-issue-description"
                required
                maxLength={3000}
                rows={5}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="อธิบายสิ่งที่เกิดขึ้น และขั้นตอนที่ทำก่อนพบปัญหา"
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              ระบบจะแนบหน้าปัจจุบันและบัญชีที่ล็อกอินให้ผู้ดูแลตรวจสอบ
            </p>

            {error && (
              <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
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
      </section>
    </div>
  ), document.body);
}
