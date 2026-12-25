import { Check, Copy, Download, QrCode, X } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useRef, useState } from 'react';
import type { MathDocument } from '../types';

interface ShareModalProps {
  doc: MathDocument | null;
  onClose: () => void;
}

export function ShareModal({ doc, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const qrWrapperRef = useRef<HTMLDivElement>(null);

  if (!doc) return null;

  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const shareUrl = `${baseUrl}#/doc/${doc.id}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleDownloadQr = () => {
    const canvas = qrWrapperRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `qr-${doc.id}.png`;
    a.click();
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
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-sky-950/70 dark:text-sky-400">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                แชร์เอกสารให้นักเรียน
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

        <div className="mt-5 flex flex-col items-center rounded-2xl border border-[#E4DFD1]/80 bg-[#F3EFE4]/55 p-5 dark:border-[#1E3A5F] dark:bg-[#0B192D]/80">
          <div ref={qrWrapperRef} className="rounded-xl bg-white p-3 shadow-sm">
            <QRCodeCanvas value={shareUrl} size={180} level="M" includeMargin />
          </div>
          <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
            สแกน QR Code เพื่อเปิดอ่านเอกสารนี้บนมือถือหรือแท็บเล็ต
          </p>
          <button
            type="button"
            onClick={handleDownloadQr}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#E4DFD1] bg-[#FFFDF8] px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-[#F3EFE4] dark:border-[#1E3A5F] dark:bg-[#132948] dark:text-slate-200 dark:hover:bg-[#19355B]"
          >
            <Download className="h-3.5 w-3.5" />
            บันทึกรูป QR Code
          </button>
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
            ลิงก์ตรงสำหรับส่งใน Line / Google Classroom
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/60 px-3 py-2 text-xs text-slate-700 outline-none dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-slate-200"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-indigo-700"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'คัดลอกแล้ว' : 'คัดลอก'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
