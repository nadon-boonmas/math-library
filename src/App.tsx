import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { AuthModal } from './components/AuthModal';
import { GoldenSpiralOverlay } from './components/GoldenSpiralOverlay';
import { MathAmbientBackground } from './components/MathAmbientBackground';
import { Navbar } from './components/Navbar';
import { ProfileModal } from './components/ProfileModal';
import { AuthProvider } from './contexts/AuthContext';
import { AdminPage } from './pages/AdminPage';
import { AboutPage } from './pages/AboutPage';
import { DocumentPage } from './pages/DocumentPage';
import { FormulasPage } from './pages/FormulasPage';
import { LibraryPage } from './pages/LibraryPage';

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

export function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('math_library_theme') === 'dark';
  });
  const [spiralState, setSpiralState] = useState<{
    active: boolean;
    targetDark: boolean;
    origin: { x: number; y: number };
  }>({
    active: false,
    targetDark: false,
    origin: { x: 0, y: 0 },
  });
  const [transitionCount, setTransitionCount] = useState(0);
  const spiralTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('math_library_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('math_library_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    return () => {
      if (spiralTimerRef.current) {
        window.clearTimeout(spiralTimerRef.current);
      }
    };
  }, []);

  const handleToggleDark = (e?: MouseEvent<HTMLButtonElement>) => {
    const nextDark = !darkMode;
    const rect = e?.currentTarget.getBoundingClientRect();
    const origin = rect
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : { x: window.innerWidth - 40, y: 32 };

    const root = document.documentElement;
    root.style.setProperty('--spiral-x', `${origin.x}px`);
    root.style.setProperty('--spiral-y', `${origin.y}px`);

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    setTransitionCount((c) => c + 1);

    if (!prefersReducedMotion) {
      if (spiralTimerRef.current) {
        window.clearTimeout(spiralTimerRef.current);
      }
      setSpiralState({ active: true, targetDark: nextDark, origin });
      spiralTimerRef.current = window.setTimeout(() => {
        setSpiralState((prev) => ({ ...prev, active: false }));
      }, 820);
    }

    const applyTheme = () => {
      flushSync(() => {
        setDarkMode(nextDark);
      });
      if (nextDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    const docWithVT = document as DocumentWithViewTransition;
    if (docWithVT.startViewTransition && !prefersReducedMotion) {
      docWithVT.startViewTransition(applyTheme);
    } else {
      applyTheme();
    }
  };

  return (
    <AuthProvider>
      <HashRouter>
        <div className="relative min-h-screen flex flex-col">
          <MathAmbientBackground
            darkMode={darkMode}
            transitionCount={transitionCount}
          />
          <GoldenSpiralOverlay
            active={spiralState.active}
            targetDark={spiralState.targetDark}
            origin={spiralState.origin}
          />
          <Navbar darkMode={darkMode} onToggleDark={handleToggleDark} />
          <main className="relative z-0 flex-1">
            <Routes>
              <Route path="/" element={<AboutPage />} />
              <Route path="/library" element={<LibraryPage />} />
              <Route path="/doc/:id" element={<DocumentPage />} />
              <Route path="/formulas" element={<FormulasPage />} />
              <Route path="/admin" element={<AdminPage />} />
            </Routes>
          </main>
          <footer className="border-t border-[#E4DFD1] bg-[#FFFDF8]/90 py-5 text-center text-xs text-slate-500 backdrop-blur-sm transition-colors duration-300 dark:border-[#1E3A5F] dark:bg-[#0B192E]/90 dark:text-slate-400">
            Math Library Hub — คลังเอกสารคณิตศาสตร์ ม.1 – ม.6
          </footer>
          <AuthModal />
          <ProfileModal />
        </div>
      </HashRouter>
    </AuthProvider>
  );
}

export default App;
