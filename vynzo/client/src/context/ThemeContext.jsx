import { useCallback, useEffect, useMemo, useState } from 'react';
import { ThemeContext } from './ThemeContextValue';

function getInitialTheme() {
  const savedTheme = localStorage.getItem('vynzo-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);
  const [hasUserPreference, setHasUserPreference] = useState(() => localStorage.getItem('vynzo-theme') !== null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    if (hasUserPreference) localStorage.setItem('vynzo-theme', theme);
  }, [theme, hasUserPreference]);

  useEffect(() => {
    if (hasUserPreference) return undefined;
    const preference = window.matchMedia('(prefers-color-scheme: dark)');
    const syncWithSystem = (event) => setTheme(event.matches ? 'dark' : 'light');
    preference.addEventListener('change', syncWithSystem);
    return () => preference.removeEventListener('change', syncWithSystem);
  }, [hasUserPreference]);

  const toggleTheme = useCallback(() => {
    setHasUserPreference(true);
    setTheme((current) => current === 'light' ? 'dark' : 'light');
  }, []);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
