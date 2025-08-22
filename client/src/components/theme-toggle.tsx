import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle() {
  const [mode, setMode] = useState<'dark'|'light'>(() => {
    try {
      const stored = localStorage.getItem('theme');
      if (stored === 'light' || stored === 'dark') return stored;
    } catch (e) {}
    // default to dark
    return 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try { localStorage.setItem('theme', mode); } catch (e) {}
  }, [mode]);

  useEffect(() => {
    // add smooth transition for theme changes
    const root = document.documentElement;
    root.style.transition = 'background-color 250ms ease, color 250ms ease';
    return () => {
      root.style.transition = '';
    };
  }, []);

  return (
    <div className="pointer-events-auto fixed top-4 right-4 z-50">
      <button
        aria-label="Toggle theme"
        className="p-2 rounded-lg glass-effect hover-lift focus:outline-none focus:ring-2 focus:ring-offset-2"
        onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}
      >
        {mode === 'dark' ? <Sun className="w-5 h-5 text-yellow-300" /> : <Moon className="w-5 h-5 text-indigo-300" />}
      </button>
    </div>
  );
}
