import { Check, LogOut, ShieldCheck, User, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function ProfileModal() {
  const {
    user,
    isAdmin,
    profileModalOpen,
    closeProfileModal,
    updateDisplayName,
    logout,
  } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (profileModalOpen && user) {
      setName(user.display_name);
      setError('');
      setSaved(false);
    }
  }, [profileModalOpen, user]);

  if (!profileModalOpen || !user) return null;

  const initials = (user.display_name || user.email || 'U')
    .trim()
    .charAt(0)
    .toUpperCase();

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await updateDisplayName(name);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'บันทึกไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={closeProfileModal}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8] p-6 shadow-2xl dark:border-[#1E3A5F] dark:bg-[#0E2038]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            โปรไฟล์บัญชีผู้ใช้
          </h3>
          <button
            type="button"
            onClick={closeProfileModal}
            aria-label="ปิดหน้าต่าง"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-[#F3EFE4] hover:text-slate-600 dark:hover:bg-[#132948]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3.5 rounded-2xl border border-[#E4DFD1]/80 bg-[#F3EFE4]/60 p-3.5 dark:border-[#1E3A5F] dark:bg-[#0B192D]">
          {user.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user.display_name}
              className="h-12 w-12 rounded-full border border-[#E4DFD1] object-cover dark:border-[#1E3A5F]"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-lg font-bold text-white dark:bg-sky-500 dark:text-slate-950">
              {initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
              {user.display_name}
            </div>
            <div className="truncate text-xs text-slate-500 dark:text-slate-400">
              {user.email}
            </div>
            <span
              className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                isAdmin
                  ? 'bg-indigo-100 text-indigo-700 dark:bg-sky-900/60 dark:text-sky-300'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
              }`}
            >
              {isAdmin ? (
                <>
                  <ShieldCheck className="h-3 w-3" /> ผู้สอน (Admin)
                </>
              ) : (
                <>
                  <User className="h-3 w-3" /> ผู้ใช้ทั่วไป
                </>
              )}
            </span>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              ชื่อที่แสดง
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white dark:focus:border-sky-400"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950"
          >
            {saved ? (
              <>
                <Check className="h-3.5 w-3.5" /> บันทึกแล้ว
              </>
            ) : saving ? (
              'กำลังบันทึก...'
            ) : (
              'บันทึกชื่อที่แสดง'
            )}
          </button>
        </form>

        <div className="mt-4 flex flex-col gap-2 border-t border-[#E4DFD1] pt-3 dark:border-[#1E3A5F]">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                closeProfileModal();
                navigate('/admin');
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E4DFD1] bg-[#FFFDF8] py-2 text-xs font-semibold text-indigo-700 transition hover:bg-[#F3EFE4] dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-sky-300 dark:hover:bg-[#132948]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              ไปยังแดชบอร์ดผู้สอน (Admin)
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
          >
            <LogOut className="h-3.5 w-3.5" />
            ออกจากระบบ
          </button>
        </div>
      </div>
    </div>
  );
}
