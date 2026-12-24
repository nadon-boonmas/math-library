import { useEffect, useState } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { AdminPage } from './pages/AdminPage';
import { DocumentPage } from './pages/DocumentPage';
import { FormulasPage } from './pages/FormulasPage';
import { LibraryPage } from './pages/LibraryPage';

export function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('math_library_theme') === 'dark';
  });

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

  return (
    <HashRouter>
      <div className="min-h-screen flex flex-col">
        <Navbar darkMode={darkMode} onToggleDark={() => setDarkMode((v) => !v)} />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<LibraryPage />} />
            <Route path="/doc/:id" element={<DocumentPage />} />
            <Route path="/formulas" element={<FormulasPage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Routes>
        </main>
        <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Math Library Hub — คลังเอกสารคณิตศาสตร์ ม.1 – ม.6
        </footer>
      </div>
    </HashRouter>
  );
}

export default App;
