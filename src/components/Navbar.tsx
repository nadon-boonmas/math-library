import {
  BookOpen,
  Building2,
  Calculator,
  ChevronDown,
  Lock,
  LogIn,
  LogOut,
  MessageSquareWarning,
  Menu,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { WebsiteIssueReportModal } from './WebsiteIssueReportModal';
import { ThemeToggle } from './ThemeToggle';

interface NavbarProps {
  darkMode: boolean;
  onToggleDark: (e?: MouseEvent<HTMLButtonElement>) => void;
}

export function Navbar({ darkMode, onToggleDark }: NavbarProps) {
  const location = useLocation();
  const { user, isAdmin, openAuthModal, openProfileModal, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [websiteIssueOpen, setWebsiteIssueOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: globalThis.MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems = [
    { to: '/', label: 'เกี่ยวกับเว็บไซต์', icon: Building2 },
    { to: '/library', label: 'คลังเอกสาร', icon: BookOpen },
    { to: '/formulas', label: 'สูตรอ้างอิง', icon: Calculator },
    ...(isAdmin ? [{ to: '/admin', label: 'ผู้สอน (Admin)', icon: Lock }] : []),
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    if (path === '/library') {
      return location.pathname === '/library' || location.pathname.startsWith('/doc/');
    }
    return location.pathname.startsWith(path);
  };

  const initials = (user?.display_name || user?.email || 'U')
    .trim()
    .charAt(0)
    .toUpperCase();

  const handleWebsiteIssueClick = () => {
    if (user) {
      setWebsiteIssueOpen(true);
      return;
    }

    openAuthModal({
      mode: 'login',
      message: 'กรุณาเข้าสู่ระบบก่อนส่งรายงานปัญหาเว็บไซต์',
      onSuccess: () => setWebsiteIssueOpen(true),
    });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4DFD1] bg-[#FFFDF8]/90 backdrop-blur-md transition-colors duration-300 dark:border-[#1E3A5F] dark:bg-[#0B192E]/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm dark:bg-sky-500 dark:text-slate-950">
              π
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg">
                  Math Library Hub
                </span>
                {!isSupabaseConfigured && (
                  <span className="hidden rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 sm:inline-block">
                    Demo Mode
                  </span>
                )}
              </div>
              <p className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                คลังเอกสารและใบงานคณิตศาสตร์ ม.1 – ม.6
              </p>
            </div>
          </Link>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1.5 md:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-sky-950/70 dark:text-sky-300'
                    : 'text-slate-600 hover:bg-[#F3EFE4] hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#132948] dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={handleWebsiteIssueClick}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-[#F3EFE4] hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#132948] dark:hover:text-white"
          >
            <MessageSquareWarning className="h-4 w-4" />
            แจ้งปัญหาเว็บ
          </button>

          <ThemeToggle
            darkMode={darkMode}
            onToggle={onToggleDark}
            className="ml-2"
          />

          {/* Desktop Auth Control */}
          {user ? (
            <div ref={menuRef} className="relative ml-2">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-xl border border-[#E4DFD1] bg-[#FFFDF8] px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-[#F3EFE4] dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-slate-200 dark:hover:bg-[#132948]"
              >
                {user.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.display_name}
                    className="h-6 w-6 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white dark:bg-sky-500 dark:text-slate-950">
                    {initials}
                  </span>
                )}
                <span className="max-w-[120px] truncate">{user.display_name}</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-60" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8] p-2 shadow-xl dark:border-[#1E3A5F] dark:bg-[#0E2038]">
                  <div className="border-b border-[#E4DFD1] px-2.5 py-2 dark:border-[#1E3A5F]">
                    <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {user.display_name}
                    </div>
                    <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {user.email}
                    </div>
                    <span
                      className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isAdmin
                          ? 'bg-indigo-100 text-indigo-700 dark:bg-sky-900/60 dark:text-sky-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                      }`}
                    >
                      {isAdmin ? 'ผู้สอน (Admin)' : 'ผู้ใช้ทั่วไป'}
                    </span>
                  </div>

                  <div className="mt-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        openProfileModal();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-[#F3EFE4] dark:text-slate-200 dark:hover:bg-[#132948]"
                    >
                      <User className="h-3.5 w-3.5" />
                      โปรไฟล์ / แก้ไขชื่อ
                    </button>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-indigo-700 hover:bg-[#F3EFE4] dark:text-sky-300 dark:hover:bg-[#132948]"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        แดชบอร์ดผู้สอน
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      ออกจากระบบ
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal({ mode: 'login' })}
              className="ml-2 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              <LogIn className="h-3.5 w-3.5" />
              เข้าสู่ระบบ
            </button>
          )}
        </nav>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 md:hidden">
          {user ? (
            <button
              type="button"
              onClick={openProfileModal}
              aria-label="โปรไฟล์ผู้ใช้"
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border border-[#E4DFD1] bg-[#FFFDF8] dark:border-[#1E3A5F] dark:bg-[#0B192D]"
            >
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.display_name}
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white dark:bg-sky-500 dark:text-slate-950">
                  {initials}
                </span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal({ mode: 'login' })}
              aria-label="เข้าสู่ระบบ"
              className="flex h-9 items-center gap-1 rounded-xl bg-indigo-600 px-2.5 text-xs font-semibold text-white dark:bg-sky-500 dark:text-slate-950"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>เข้าใช้</span>
            </button>
          )}
          <ThemeToggle darkMode={darkMode} onToggle={onToggleDark} />
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="เปิดเมนู"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E4DFD1] bg-[#FFFDF8] text-slate-600 dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-slate-300"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-[#E4DFD1] bg-[#FFFDF8] px-4 py-3 dark:border-[#1E3A5F] dark:bg-[#0B192E] md:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    active
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-sky-950/70 dark:text-sky-300'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                handleWebsiteIssueClick();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              <MessageSquareWarning className="h-4 w-4" />
              แจ้งปัญหาเว็บไซต์
            </button>

            {user ? (
              <div className="mt-2 border-t border-[#E4DFD1] pt-2 dark:border-[#1E3A5F]">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openProfileModal();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300"
                >
                  <User className="h-4 w-4" />
                  โปรไฟล์ ({user.display_name})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 dark:text-rose-400"
                >
                  <LogOut className="h-4 w-4" />
                  ออกจากระบบ
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal({ mode: 'login' });
                }}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white dark:bg-sky-500 dark:text-slate-950"
              >
                <LogIn className="h-4 w-4" />
                เข้าสู่ระบบ / สมัครสมาชิก
              </button>
            )}
          </div>
        </div>
      )}
      {websiteIssueOpen && user && (
        <WebsiteIssueReportModal user={user} onClose={() => setWebsiteIssueOpen(false)} />
      )}
    </header>
  );
}
