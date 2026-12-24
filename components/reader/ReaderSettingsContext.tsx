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
   TYPES
========================================================= */

export type ReaderFontFamily =
  | 'sans'
  | 'serif';

export type ReaderMeasure =
  | 'narrow'
  | 'normal'
  | 'wide';

export type TypewriterSpeed =
  | 'slow'
  | 'normal'
  | 'fast';

export interface ReaderSettings {
  /** ขนาดตัวอักษร (%) 85 - 165 */
  fontScale: number;

  /** ระยะบรรทัด 1.5 - 2.4 */
  lineHeight: number;

  /** ระยะห่างตัวอักษร (px) 0 - 1.2 */
  letterSpacing: number;

  /** ระยะห่างระหว่างย่อหน้า (em) 0.9 - 2.4 */
  paragraphSpacing: number;

  fontFamily: ReaderFontFamily;

  measure: ReaderMeasure;

  /** จัดข้อความแบบเต็มขอบ */
  justify: boolean;

  /** เปิด/ปิดอนิเมชันพิมพ์ดีด */
  typewriter: boolean;

  typewriterSpeed: TypewriterSpeed;
}

interface ReaderSettingsContextValue {
  settings: ReaderSettings;

  isReady: boolean;

  updateSettings: (
    patch: Partial<ReaderSettings>
  ) => void;

  resetSettings: () => void;

  /** เพิ่มค่าเมื่อต้องการเล่นอนิเมชันบทปัจจุบันซ้ำ */
  replayToken: number;

  replayChapter: () => void;
}

/* =========================================================
   DEFAULTS
========================================================= */

export const DEFAULT_READER_SETTINGS: ReaderSettings =
  {
    fontScale: 100,
    lineHeight: 1.92,
    letterSpacing: 0,
    paragraphSpacing: 1.5,
    fontFamily: 'serif',
    measure: 'normal',
    justify: false,
    typewriter: true,
    typewriterSpeed: 'normal',
  };

export const READER_SETTINGS_KEY =
  'gonnatales-reader-settings-v1';

export const READER_MEASURE_PX: Record<
  ReaderMeasure,
  string
> = {
  narrow: '640px',
  normal: '760px',
  wide: '900px',
};

/* =========================================================
   HELPERS
========================================================= */

const clamp = (
  value: number,
  min: number,
  max: number
) =>
  Math.min(
    max,
    Math.max(min, value)
  );

const sanitizeSettings = (
  value: unknown
): ReaderSettings => {
  if (
    !value ||
    typeof value !== 'object'
  ) {
    return DEFAULT_READER_SETTINGS;
  }

  const raw = value as Partial<ReaderSettings>;

  return {
    fontScale:
      typeof raw.fontScale === 'number'
        ? clamp(
            Math.round(raw.fontScale),
            85,
            165
          )
        : DEFAULT_READER_SETTINGS.fontScale,

    lineHeight:
      typeof raw.lineHeight === 'number'
        ? clamp(
            Number(
              raw.lineHeight.toFixed(2)
            ),
            1.5,
            2.4
          )
        : DEFAULT_READER_SETTINGS.lineHeight,

    letterSpacing:
      typeof raw.letterSpacing === 'number'
        ? clamp(
            Number(
              raw.letterSpacing.toFixed(2)
            ),
            0,
            1.2
          )
        : DEFAULT_READER_SETTINGS.letterSpacing,

    paragraphSpacing:
      typeof raw.paragraphSpacing === 'number'
        ? clamp(
            Number(
              raw.paragraphSpacing.toFixed(2)
            ),
            0.9,
            2.4
          )
        : DEFAULT_READER_SETTINGS.paragraphSpacing,

    fontFamily:
      raw.fontFamily === 'serif' ||
      raw.fontFamily === 'sans'
        ? raw.fontFamily
        : DEFAULT_READER_SETTINGS.fontFamily,

    measure:
      raw.measure === 'narrow' ||
      raw.measure === 'normal' ||
      raw.measure === 'wide'
        ? raw.measure
        : DEFAULT_READER_SETTINGS.measure,

    justify:
      typeof raw.justify === 'boolean'
        ? raw.justify
        : DEFAULT_READER_SETTINGS.justify,

    typewriter:
      typeof raw.typewriter === 'boolean'
        ? raw.typewriter
        : DEFAULT_READER_SETTINGS.typewriter,

    typewriterSpeed:
      raw.typewriterSpeed === 'slow' ||
      raw.typewriterSpeed === 'normal' ||
      raw.typewriterSpeed === 'fast'
        ? raw.typewriterSpeed
        : DEFAULT_READER_SETTINGS.typewriterSpeed,
  };
};

/* =========================================================
   CONTEXT
========================================================= */

const ReaderSettingsContext =
  createContext<ReaderSettingsContextValue | null>(
    null
  );

export function ReaderSettingsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, setSettings] =
    useState<ReaderSettings>(
      DEFAULT_READER_SETTINGS
    );

  const [isReady, setIsReady] =
    useState(false);

  const [replayToken, setReplayToken] =
    useState(0);

  /* =========================
     Load saved settings
  ========================= */

  useEffect(() => {
    try {
      const raw =
        window.localStorage.getItem(
          READER_SETTINGS_KEY
        );

      if (raw) {
        setSettings(
          sanitizeSettings(
            JSON.parse(raw)
          )
        );
      }
    } catch {
      // ใช้ค่าเริ่มต้น
    } finally {
      setIsReady(true);
    }
  }, []);

  /* =========================
     Persist
  ========================= */

  useEffect(() => {
    if (!isReady) {
      return;
    }

    try {
      window.localStorage.setItem(
        READER_SETTINGS_KEY,
        JSON.stringify(settings)
      );
    } catch {
      // ไม่สามารถบันทึกได้ — ยังใช้งานในหน้านี้ได้
    }
  }, [settings, isReady]);

  const updateSettings = useCallback(
    (patch: Partial<ReaderSettings>) => {
      setSettings((prev) =>
        sanitizeSettings({
          ...prev,
          ...patch,
        })
      );
    },
    []
  );

  const resetSettings = useCallback(() => {
    setSettings(
      DEFAULT_READER_SETTINGS
    );
  }, []);

  const replayChapter = useCallback(() => {
    setReplayToken(
      (prev) => prev + 1
    );
  }, []);

  const value =
    useMemo<ReaderSettingsContextValue>(
      () => ({
        settings,
        isReady,
        updateSettings,
        resetSettings,
        replayToken,
        replayChapter,
      }),
      [
        settings,
        isReady,
        updateSettings,
        resetSettings,
        replayToken,
        replayChapter,
      ]
    );

  return (
    <ReaderSettingsContext.Provider
      value={value}
    >
      {children}
    </ReaderSettingsContext.Provider>
  );
}

export function useReaderSettings(): ReaderSettingsContextValue {
  const context = useContext(
    ReaderSettingsContext
  );

  if (!context) {
    throw new Error(
      'useReaderSettings must be used within <ReaderSettingsProvider>'
    );
  }

  return context;
}

export default ReaderSettingsProvider;
