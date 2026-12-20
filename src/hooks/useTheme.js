import { useCallback, useEffect, useState } from 'react';

const KEY = 'tm-theme'; // only stores the preference: 'light' | 'dark' | 'auto'

function readMode() {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === 'light' || saved === 'dark' || saved === 'auto' ? saved : 'auto';
  } catch {
    return 'auto';
  }
}

function apply(mode) {
  const dark =
    mode === 'dark' || (mode === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#111827' : '#2563EB');
}

export function useTheme() {
  const [mode, setModeState] = useState(readMode);

  useEffect(() => {
    apply(mode);
    if (mode !== 'auto') return undefined;
    // In auto mode, follow the device setting live (for example at sunset).
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => apply('auto');
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [mode]);

  const setMode = useCallback((next) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* storage may be blocked; the choice still applies for this visit */
    }
    setModeState(next);
  }, []);

  return { mode, setMode };
}
