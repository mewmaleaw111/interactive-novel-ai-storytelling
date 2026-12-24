'use client';

import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  useReaderSettings,
  type ReaderFontFamily,
  type ReaderMeasure,
  type TypewriterSpeed,
} from '@/components/reader/ReaderSettingsContext';

/* =========================================================
   ICONS
========================================================= */

const SettingsIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 7h16" />
    <path d="M4 12h16" />
    <path d="M4 17h10" />
    <circle cx="9" cy="7" r="2" fill="currentColor" stroke="none" />
    <circle cx="15" cy="12" r="2" fill="currentColor" stroke="none" />
    <circle cx="18" cy="17" r="2" fill="currentColor" stroke="none" />
  </svg>
);

const ReplayIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 10a8 8 0 1 1 2.3 7" />
    <path d="M4 4.5V10h5.5" />
  </svg>
);

/* =========================================================
   HELPERS
========================================================= */

const FONT_OPTIONS: Array<{
  value: ReaderFontFamily;
  label: string;
  hint: string;
}> = [
  {
    value: 'serif',
    label: 'คลาสสิก',
    hint: 'อ่านสบายตา',
  },
  {
    value: 'sans',
    label: 'ทันสมัย',
    hint: 'เรียบง่าย',
  },
];

const MEASURE_OPTIONS: Array<{
  value: ReaderMeasure;
  label: string;
}> = [
  { value: 'narrow', label: 'แคบ' },
  { value: 'normal', label: 'ปกติ' },
  { value: 'wide', label: 'กว้าง' },
];

const SPEED_OPTIONS: Array<{
  value: TypewriterSpeed;
  label: string;
}> = [
  { value: 'slow', label: 'ช้า' },
  { value: 'normal', label: 'ปกติ' },
  { value: 'fast', label: 'เร็ว' },
];

/* =========================================================
   COMPONENT
========================================================= */

export default function ReaderSettingsPanel() {
  const {
    settings,
    updateSettings,
    resetSettings,
    replayChapter,
  } = useReaderSettings();

  const [isOpen, setIsOpen] =
    useState(false);

  const rootRef =
    useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (
      event: PointerEvent
    ) => {
      if (
        rootRef.current &&
        !rootRef.current.contains(
          event.target as Node
        )
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (
      event: KeyboardEvent
    ) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener(
      'pointerdown',
      handlePointerDown
    );

    document.addEventListener(
      'keydown',
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        'pointerdown',
        handlePointerDown
      );

      document.removeEventListener(
        'keydown',
        handleKeyDown
      );
    };
  }, [isOpen]);

  return (
    <div
      className="reader-settings"
      ref={rootRef}
    >
      <button
        type="button"
        className={`reader-settings-trigger ${
          isOpen ? 'active' : ''
        }`}
        onClick={() =>
          setIsOpen((prev) => !prev)
        }
        aria-label="ตั้งค่าการอ่าน"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        title="ตั้งค่าการอ่าน"
      >
        <SettingsIcon />

        <span className="reader-settings-trigger-text">
          ตัวอักษร
        </span>
      </button>

      {isOpen && (
        <div
          className="reader-settings-panel"
          role="dialog"
          aria-label="ตั้งค่าการอ่าน"
        >
          <div className="reader-settings-header">
            <div>
              <strong>
                ตั้งค่าการอ่าน
              </strong>

              <small>
                ปรับได้ตามใจและจำค่าไว้ให้ทุกบท
              </small>
            </div>

            <button
              type="button"
              className="reader-settings-reset"
              onClick={resetSettings}
            >
              รีเซ็ต
            </button>
          </div>

          {/* =========================
              FONT SIZE
          ========================= */}

          <section className="reader-settings-group">
            <div className="reader-settings-label-row">
              <label htmlFor="reader-font-scale">
                ขนาดตัวอักษร
              </label>

              <strong className="reader-settings-value">
                {settings.fontScale}%
              </strong>
            </div>

            <div className="reader-settings-size-row">
              <button
                type="button"
                className="reader-settings-size-button"
                onClick={() =>
                  updateSettings({
                    fontScale:
                      settings.fontScale - 5,
                  })
                }
                disabled={
                  settings.fontScale <= 85
                }
                aria-label="ลดขนาดตัวอักษร"
              >
                A−
              </button>

              <input
                id="reader-font-scale"
                type="range"
                min={85}
                max={165}
                step={5}
                value={settings.fontScale}
                onChange={(event) =>
                  updateSettings({
                    fontScale: Number(
                      event.target.value
                    ),
                  })
                }
                className="reader-settings-range"
              />

              <button
                type="button"
                className="reader-settings-size-button reader-settings-size-button-lg"
                onClick={() =>
                  updateSettings({
                    fontScale:
                      settings.fontScale + 5,
                  })
                }
                disabled={
                  settings.fontScale >= 165
                }
                aria-label="เพิ่มขนาดตัวอักษร"
              >
                A+
              </button>
            </div>
          </section>

          {/* =========================
              LINE HEIGHT
          ========================= */}

          <section className="reader-settings-group">
            <div className="reader-settings-label-row">
              <label htmlFor="reader-line-height">
                ระยะบรรทัด
              </label>

              <strong className="reader-settings-value">
                {settings.lineHeight.toFixed(2)}
              </strong>
            </div>

            <input
              id="reader-line-height"
              type="range"
              min={1.5}
              max={2.4}
              step={0.02}
              value={settings.lineHeight}
              onChange={(event) =>
                updateSettings({
                  lineHeight: Number(
                    event.target.value
                  ),
                })
              }
              className="reader-settings-range"
            />
          </section>

          {/* =========================
              LETTER SPACING
          ========================= */}

          <section className="reader-settings-group">
            <div className="reader-settings-label-row">
              <label htmlFor="reader-letter-spacing">
                ระยะห่างตัวอักษร
              </label>

              <strong className="reader-settings-value">
                {settings.letterSpacing.toFixed(2)}px
              </strong>
            </div>

            <input
              id="reader-letter-spacing"
              type="range"
              min={0}
              max={1.2}
              step={0.05}
              value={settings.letterSpacing}
              onChange={(event) =>
                updateSettings({
                  letterSpacing: Number(
                    event.target.value
                  ),
                })
              }
              className="reader-settings-range"
            />
          </section>

          {/* =========================
              PARAGRAPH SPACING
          ========================= */}

          <section className="reader-settings-group">
            <div className="reader-settings-label-row">
              <label htmlFor="reader-paragraph-spacing">
                ระยะห่างย่อหน้า
              </label>

              <strong className="reader-settings-value">
                {settings.paragraphSpacing.toFixed(1)}em
              </strong>
            </div>

            <input
              id="reader-paragraph-spacing"
              type="range"
              min={0.9}
              max={2.4}
              step={0.1}
              value={settings.paragraphSpacing}
              onChange={(event) =>
                updateSettings({
                  paragraphSpacing: Number(
                    event.target.value
                  ),
                })
              }
              className="reader-settings-range"
            />
          </section>

          {/* =========================
              FONT FAMILY
          ========================= */}

          <div className="reader-settings-row">
            <span className="reader-settings-row-label">
              แบบตัวอักษร
            </span>

            <div className="reader-settings-segments">
              {FONT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`reader-settings-segment ${
                    settings.fontFamily ===
                    option.value
                      ? 'active'
                      : ''
                  }`}
                  onClick={() =>
                    updateSettings({
                      fontFamily:
                        option.value,
                    })
                  }
                  title={option.hint}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* =========================
              MEASURE
          ========================= */}

          <div className="reader-settings-row">
            <span className="reader-settings-row-label">
              ความกว้างคอลัมน์
            </span>

            <div className="reader-settings-segments">
              {MEASURE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`reader-settings-segment ${
                    settings.measure ===
                    option.value
                      ? 'active'
                      : ''
                  }`}
                  onClick={() =>
                    updateSettings({
                      measure:
                        option.value,
                    })
                  }
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* =========================
              JUSTIFY
          ========================= */}

          <div className="reader-settings-row">
            <span className="reader-settings-row-label">
              จัดข้อความเต็มขอบ
            </span>

            <button
              type="button"
              role="switch"
              aria-checked={settings.justify}
              className={`reader-settings-switch ${
                settings.justify
                  ? 'active'
                  : ''
              }`}
              onClick={() =>
                updateSettings({
                  justify:
                    !settings.justify,
                })
              }
            >
              <span className="reader-settings-switch-thumb" />

              <span className="reader-settings-switch-text">
                {settings.justify
                  ? 'เปิด'
                  : 'ปิด'}
              </span>
            </button>
          </div>

          {/* =========================
              TYPEWRITER
          ========================= */}

          <section className="reader-settings-typewriter">
            <div className="reader-settings-row">
              <span className="reader-settings-row-label">
                เอฟเฟกต์พิมพ์ดีด
              </span>

              <button
                type="button"
                role="switch"
                aria-checked={
                  settings.typewriter
                }
                className={`reader-settings-switch ${
                  settings.typewriter
                    ? 'active'
                    : ''
                }`}
                onClick={() =>
                  updateSettings({
                    typewriter:
                      !settings.typewriter,
                  })
                }
              >
                <span className="reader-settings-switch-thumb" />

                <span className="reader-settings-switch-text">
                  {settings.typewriter
                    ? 'เปิด'
                    : 'ปิด'}
                </span>
              </button>
            </div>

            <div className="reader-settings-row">
              <span className="reader-settings-row-label">
                ความเร็ว
              </span>

              <div className="reader-settings-segments">
                {SPEED_OPTIONS.map(
                  (option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={`reader-settings-segment ${
                        settings.typewriterSpeed ===
                        option.value
                          ? 'active'
                          : ''
                      }`}
                      onClick={() =>
                        updateSettings({
                          typewriterSpeed:
                            option.value,
                        })
                      }
                      disabled={
                        !settings.typewriter
                      }
                    >
                      {option.label}
                    </button>
                  )
                )}
              </div>
            </div>

            <button
              type="button"
              className="reader-settings-replay"
              onClick={replayChapter}
              disabled={!settings.typewriter}
            >
              <ReplayIcon />

              <span>
                เล่นอนิเมชันบทนี้อีกครั้ง
              </span>
            </button>

            <p className="reader-settings-note">
              อนิเมชันจะเล่นอัตโนมัติเมื่อคุณเปิดบทใหม่
              หรือบทที่เพิ่งสร้างครั้งแรก ·
              บทที่อ่านแล้วกดปุ่ม “เล่นซ้ำ” ริมหัวเรื่องได้
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
