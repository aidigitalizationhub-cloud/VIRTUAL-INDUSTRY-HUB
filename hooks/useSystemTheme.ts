import { useCallback, useEffect, useSyncExternalStore } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';
export type EffectiveTheme = 'light' | 'dark';
export interface UseSystemThemeReturn {
  effectiveTheme: EffectiveTheme;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const STORAGE_KEY = 'ug_vih_theme_preference';
const CHANGE_EVENT = 'ug-theme-change';
let memoryMode: ThemeMode = 'system';

const getMode = (): ThemeMode => {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : memoryMode;
  } catch { return memoryMode; }
};

const getSnapshot = (): string => {
  if (typeof window === 'undefined') return 'system:light';
  const mode = getMode();
  const effective = mode === 'system' ? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : mode;
  return `${mode}:${effective}`;
};

const subscribe = (notify: () => void) => {
  const media = window.matchMedia?.('(prefers-color-scheme: dark)');
  const storage = (event: StorageEvent) => { if (!event.key || event.key === STORAGE_KEY) notify(); };
  window.addEventListener(CHANGE_EVENT, notify);
  window.addEventListener('storage', storage);
  media?.addEventListener('change', notify);
  return () => {
    window.removeEventListener(CHANGE_EVENT, notify);
    window.removeEventListener('storage', storage);
    media?.removeEventListener('change', notify);
  };
};

/** One external preference store keeps desktop/mobile switches and the shell synchronized. */
export const useSystemTheme = (): UseSystemThemeReturn => {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => 'system:light');
  const [themeMode, effectiveTheme] = snapshot.split(':') as [ThemeMode, EffectiveTheme];
  useEffect(() => {
    document.documentElement.classList.toggle('dark', effectiveTheme === 'dark');
    document.documentElement.style.colorScheme = effectiveTheme;
  }, [effectiveTheme]);
  const setThemeMode = useCallback((mode: ThemeMode) => {
    memoryMode = mode;
    try { window.localStorage.setItem(STORAGE_KEY, mode); } catch { /* Keep the preference in memory if storage is blocked. */ }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);
  const toggleTheme = useCallback(() => setThemeMode(effectiveTheme === 'dark' ? 'light' : 'dark'), [effectiveTheme, setThemeMode]);
  return { effectiveTheme, themeMode, setThemeMode, toggleTheme };
};
