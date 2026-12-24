'use client';

import React from 'react';

import { useReaderSettings } from '@/components/reader/ReaderSettingsContext';

/* =========================================================
   ICON
========================================================= */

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
   COMPONENT
========================================================= */

/**
 * ปุ่มเล่นอนิเมชันพิมพ์ดีดของบทปัจจุบันซ้ำ
 * แสดงเฉพาะเมื่อผู้ใช้เปิดเอฟเฟกต์พิมพ์ดีดไว้
 */
export default function ReaderReplayButton() {
  const {
    settings,
    replayChapter,
  } = useReaderSettings();

  if (!settings.typewriter) {
    return null;
  }

  return (
    <button
      type="button"
      className="reader-replay-button"
      onClick={replayChapter}
      aria-label="เล่นอนิเมชันพิมพ์ดีดบทนี้อีกครั้ง"
      title="เล่นอนิเมชันพิมพ์ดีดบทนี้อีกครั้ง"
    >
      <ReplayIcon />

      <span className="reader-replay-button-text">
        เล่นซ้ำ
      </span>
    </button>
  );
}
