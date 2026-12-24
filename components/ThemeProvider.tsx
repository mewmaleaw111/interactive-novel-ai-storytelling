'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

/* =========================================================
   THEME
   light / dark / system
========================================================= */

export type ThemeMode =
  | 'light'
  | 'dark'
  | 'system';

export type ResolvedTheme =
  | 'light'
  | 'dark';

export const THEME_STORAGE_KEY =
  'gonnatales-theme';

interface ThemeContextValue {
  /** โหมดที่ผู้ใช้เลือก (light / dark / system) */
  mode: ThemeMode;

  /** โหมดที่แสดงผลจริงหลังคำนวณ system แล้ว */
  resolved: ResolvedTheme;

  /** true หลังอ่านค่าจาก localStorage เสร็จ */
  isReady: boolean;

  setMode: (mode: ThemeMode) => void;

  /** สลับ light <-> dark */
  toggle: () => void;

  /** วน light -> dark -> system */
  cycle: () => void;
}

const ThemeContext =
  createContext<ThemeContextValue | null>(
    null
  );

const isThemeMode = (
  value: unknown
): value is ThemeMode =>
  value === 'light' ||
  value === 'dark' ||
  value === 'system';

const getSystemTheme = (): ResolvedTheme => {
  if (typeof window === 'undefined') {
    return 'light';
  }

  return window.matchMedia(
    '(prefers-color-scheme: dark)'
  ).matches
    ? 'dark'
    : 'light';
};

const resolveTheme = (
  mode: ThemeMode
): ResolvedTheme =>
  mode === 'system'
    ? getSystemTheme()
    : mode;

const applyTheme = (
  resolved: ResolvedTheme
) => {
  if (typeof document === 'undefined') {
    return;
  }

  const root =
    document.documentElement;

  root.setAttribute(
    'data-theme',
    resolved
  );

  root.style.colorScheme = resolved;
};

/* =========================================================
   PROVIDER
========================================================= */

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mode, setModeState] =
    useState<ThemeMode>('system');

  const [resolved, setResolved] =
    useState<ResolvedTheme>('light');

  const [isReady, setIsReady] =
    useState(false);

  /* =========================
     Load saved theme
  ========================= */

  useEffect(() => {
    let saved: string | null = null;

    try {
      saved = window.localStorage.getItem(
        THEME_STORAGE_KEY
      );
    } catch {
      saved = null;
    }

    const initialMode: ThemeMode =
      isThemeMode(saved)
        ? saved
        : 'system';

    const initialResolved =
      resolveTheme(initialMode);

    setModeState(initialMode);
    setResolved(initialResolved);
    applyTheme(initialResolved);
    setIsReady(true);
  }, []);

  /* =========================
     React to mode / system change
  ========================= */

  useEffect(() => {
    if (!isReady) {
      return;
    }

    const media = window.matchMedia(
      '(prefers-color-scheme: dark)'
    );

    const sync = () => {
      const next = resolveTheme(mode);

      setResolved(next);
      applyTheme(next);
    };

    sync();

    media.addEventListener(
      'change',
      sync
    );

    return () => {
      media.removeEventListener(
        'change',
        sync
      );
    };
  }, [mode, isReady]);

  const setMode = useCallback(
    (nextMode: ThemeMode) => {
      setModeState(nextMode);

      try {
        window.localStorage.setItem(
          THEME_STORAGE_KEY,
          nextMode
        );
      } catch {
        // localStorage อาจถูกปิด — ยังใช้ค่าใน state ได้
      }

      const next =
        resolveTheme(nextMode);

      setResolved(next);
      applyTheme(next);
    },
    []
  );

  const toggle = useCallback(() => {
    setMode(
      resolved === 'dark'
        ? 'light'
        : 'dark'
    );
  }, [resolved, setMode]);

  const cycle = useCallback(() => {
    setMode(
      mode === 'light'
        ? 'dark'
        : mode === 'dark'
          ? 'system'
          : 'light'
    );
  }, [mode, setMode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      resolved,
      isReady,
      setMode,
      toggle,
      cycle,
    }),
    [
      mode,
      resolved,
      isReady,
      setMode,
      toggle,
      cycle,
    ]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

/* =========================================================
   HOOK
========================================================= */

export function useTheme(): ThemeContextValue {
  const context =
    useContext(ThemeContext);

  if (!context) {
    throw new Error(
      'useTheme must be used within <ThemeProvider>'
    );
  }

  return context;
}

export default ThemeProvider;
