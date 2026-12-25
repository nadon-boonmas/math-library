import {
  CheckCircle2,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function mapAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (/invalid login credentials/i.test(raw)) {
    return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
  }
  if (/email not confirmed/i.test(raw)) {
    return 'กรุณายืนยันอีเมลของคุณผ่านลิงก์ที่ส่งไปก่อนเข้าสู่ระบบ';
  }
  if (/already registered|user already exists/i.test(raw)) {
    return 'อีเมลนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบแทน';
  }
  if (/password should be at least/i.test(raw)) {
    return 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร';
  }
  if (/provider is not enabled/i.test(raw)) {
    return 'ยังไม่ได้เปิดใช้งานผู้ให้บริการนี้ใน Supabase Auth Settings';
  }
  return raw || 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง';
}

export function AuthModal() {
  const {
    authModalOpen,
    authModalMode,
    authModalMessage,
    closeAuthModal,
    setAuthModalMode,
    loginWithPassword,
    registerWithPassword,
    loginWithGoogle,
    requestPasswordReset,
    changePassword,
  } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (authModalOpen) {
      setError('');
      setSuccessMsg('');
      setPassword('');
      setConfirmPassword('');
    }
  }, [authModalOpen, authModalMode]);

  if (!authModalOpen) return null;

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await loginWithPassword(email, password, 'user');
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
      return;
    }
    if (password !== confirmPassword) {
      setError('รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { needsEmailConfirmation } = await registerWithPassword(
        email,
        password,
        displayName
      );
      if (needsEmailConfirmation) {
        setSuccessMsg(
          'สมัครสมาชิกสำเร็จ! กรุณาตรวจสอบอีเมลของคุณเพื่อกดยืนยันบัญชีก่อนเข้าสู่ระบบ'
        );
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await requestPasswordReset(email);
      setSuccessMsg(
        isSupabaseConfigured
          ? 'ส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมลของคุณแล้ว กรุณาตรวจสอบกล่องจดหมาย'
          : 'Demo Mode: จำลองการส่งอีเมลรีเซ็ตรหัสผ่านเรียบร้อยแล้ว'
      );
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleUpdatePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError('รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
      return;
    }
    if (password !== confirmPassword) {
      setError('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await changePassword(password);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async (demoRole: 'user' | 'admin' = 'user') => {
    setBusy(true);
    setError('');
    try {
      await loginWithGoogle(demoRole);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const headerConfig = {
    login: {
      icon: LogIn,
      title: 'เข้าสู่ระบบ',
      subtitle: 'ลงชื่อเข้าใช้เพื่อเปิดอ่านและดาวน์โหลดเอกสาร PDF',
    },
    signup: {
      icon: UserPlus,
      title: 'สมัครสมาชิกใหม่',
      subtitle: 'สร้างบัญชีฟรีสำหรับเข้าถึงคลังเอกสารคณิตศาสตร์',
    },
    forgot: {
      icon: Mail,
      title: 'ลืมรหัสผ่าน',
      subtitle: 'กรอกอีเมลที่ใช้สมัครเพื่อรับลิงก์ตั้งรหัสผ่านใหม่',
    },
    'update-password': {
      icon: KeyRound,
      title: 'ตั้งรหัสผ่านใหม่',
      subtitle: 'กรุณากำหนดรหัสผ่านใหม่สำหรับบัญชีของคุณ',
    },
  }[authModalMode];

  const HeaderIcon = headerConfig.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={closeAuthModal}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8] p-6 shadow-2xl dark:border-[#1E3A5F] dark:bg-[#0E2038]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-sky-950/70 dark:text-sky-400">
              <HeaderIcon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {headerConfig.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {headerConfig.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="ปิดหน้าต่าง"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-[#F3EFE4] hover:text-slate-600 dark:hover:bg-[#132948]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Context Banner */}
        {authModalMessage && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/80 px-3 py-2 text-xs font-medium text-indigo-800 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-200">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>{authModalMessage}</span>
          </div>
        )}

        {/* Demo Mode Notice */}
        {!isSupabaseConfigured && (
          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300">
            <strong>Demo Mode:</strong> ยังไม่ได้ต่อ Supabase — เลือกทดลองเข้าใช้เป็นนักเรียนหรือผู้สอนได้ทันที
          </div>
        )}

        {/* Tabs (Login / Signup) */}
        {(authModalMode === 'login' || authModalMode === 'signup') && (
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-[#F3EFE4] p-1 dark:bg-[#0B192D]">
            <button
              type="button"
              onClick={() => setAuthModalMode('login')}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                authModalMode === 'login'
                  ? 'bg-[#FFFDF8] text-slate-900 shadow-sm dark:bg-[#132948] dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              เข้าสู่ระบบ
            </button>
            <button
              type="button"
              onClick={() => setAuthModalMode('signup')}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                authModalMode === 'signup'
                  ? 'bg-[#FFFDF8] text-slate-900 shadow-sm dark:bg-[#132948] dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              สมัครสมาชิก
            </button>
          </div>
        )}

        {/* Success Message */}
        {successMsg ? (
          <div className="mt-5 flex flex-col items-center py-3 text-center">
            <CheckCircle2 className="h-11 w-11 text-emerald-500" />
            <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-100">
              {successMsg}
            </p>
            <button
              type="button"
              onClick={() => setAuthModalMode('login')}
              className="mt-5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 dark:bg-sky-500 dark:text-slate-950"
            >
              กลับไปหน้าเข้าสู่ระบบ
            </button>
          </div>
        ) : (
          <>
            {/* Google OAuth Button (Login & Signup) */}
            {(authModalMode === 'login' || authModalMode === 'signup') && (
              <div className="mt-4 space-y-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleGoogle('user')}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#E4DFD1] bg-[#FFFDF8] px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-[#F3EFE4] disabled:opacity-60 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-slate-100 dark:hover:bg-[#132948]"
                >
                  <GoogleIcon />
                  {isSupabaseConfigured
                    ? 'ดำเนินการต่อด้วย Google'
                    : 'ทดลองเข้าใช้ด้วย Google (นักเรียน)'}
                </button>

                {!isSupabaseConfigured && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleGoogle('admin')}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100/80 disabled:opacity-60 dark:border-sky-800/70 dark:bg-sky-950/40 dark:text-sky-300 dark:hover:bg-sky-950/70"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    ทดลองเข้าใช้เป็นผู้สอน (Demo Admin)
                  </button>
                )}

                <div className="flex items-center gap-3 pt-2 text-[11px] text-slate-400">
                  <div className="h-px flex-1 bg-[#E4DFD1] dark:bg-[#1E3A5F]" />
                  หรือใช้อีเมลและรหัสผ่าน
                  <div className="h-px flex-1 bg-[#E4DFD1] dark:bg-[#1E3A5F]" />
                </div>
              </div>
            )}

            {/* Login Form */}
            {authModalMode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="mt-3 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    อีเมล
                  </label>
                  <input
                    type="email"
                    required={isSupabaseConfigured}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white dark:focus:border-sky-400"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      รหัสผ่าน
                    </label>
                    <button
                      type="button"
                      onClick={() => setAuthModalMode('forgot')}
                      className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-sky-400"
                    >
                      ลืมรหัสผ่าน?
                    </button>
                  </div>
                  <input
                    type="password"
                    required={isSupabaseConfigured}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white dark:focus:border-sky-400"
                  />
                </div>

                {error && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                >
                  {busy ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
                </button>
              </form>
            )}

            {/* Signup Form */}
            {authModalMode === 'signup' && (
              <form onSubmit={handleSignupSubmit} className="mt-3 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    ชื่อที่แสดง
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="เช่น น้องก้อง ม.4/1"
                    className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white dark:focus:border-sky-400"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    อีเมล
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white dark:focus:border-sky-400"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      รหัสผ่าน
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="อย่างน้อย 6 ตัว"
                      className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white dark:focus:border-sky-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      ยืนยันรหัสผ่าน
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="กรอกซ้ำ"
                      className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white dark:focus:border-sky-400"
                    />
                  </div>
                </div>

                {error && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                >
                  {busy ? 'กำลังสร้างบัญชี...' : 'สมัครสมาชิก'}
                </button>
              </form>
            )}

            {/* Forgot Password Form */}
            {authModalMode === 'forgot' && (
              <form onSubmit={handleForgotSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    อีเมลที่ใช้สมัครสมาชิก
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white dark:focus:border-sky-400"
                  />
                </div>

                {error && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
                    {error}
                  </p>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAuthModalMode('login')}
                    className="flex-1 rounded-xl border border-[#E4DFD1] py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-[#F3EFE4] dark:border-[#1E3A5F] dark:text-slate-200 dark:hover:bg-[#132948]"
                  >
                    ย้อนกลับ
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex-[1.5] rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950"
                  >
                    {busy ? 'กำลังส่ง...' : 'ส่งลิงก์รีเซ็ตรหัสผ่าน'}
                  </button>
                </div>
              </form>
            )}

            {/* Update Password Form (Recovery) */}
            {authModalMode === 'update-password' && (
              <form onSubmit={handleUpdatePasswordSubmit} className="mt-4 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    รหัสผ่านใหม่
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="อย่างน้อย 6 ตัวอักษร"
                    className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white dark:focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    ยืนยันรหัสผ่านใหม่
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="กรอกซ้ำอีกครั้ง"
                    className="w-full rounded-xl border border-[#E4DFD1] bg-[#F3EFE4]/70 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-white dark:focus:border-sky-400"
                  />
                </div>

                {error && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950"
                >
                  {busy ? 'กำลังบันทึก...' : 'บันทึกรหัสผ่านใหม่'}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
