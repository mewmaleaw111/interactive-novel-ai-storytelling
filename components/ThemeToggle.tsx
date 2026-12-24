'use client';

import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  useTheme,
  type ThemeMode,
} from '@/components/ThemeProvider';

/* =========================================================
   ICONS
========================================================= */

const SunIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2" />
    <path d="M12 19.5v2" />
    <path d="M4.3 4.3 5.7 5.7" />
    <path d="M18.3 18.3l1.4 1.4" />
    <path d="M2.5 12h2" />
    <path d="M19.5 12h2" />
    <path d="M4.3 19.7 5.7 18.3" />
    <path d="M18.3 5.7l1.4-1.4" />
  </svg>
);

const MoonIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" />
  </svg>
);

const SystemIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect
      x="3"
      y="4.5"
      width="18"
      height="12"
      rx="2"
    />
    <path d="M8.5 20h7" />
    <path d="M12 16.5V20" />
  </svg>
);

const CheckIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m5 12.5 4.2 4.2L19 7" />
  </svg>
);

/* =========================================================
   OPTIONS
========================================================= */

const THEME_OPTIONS: Array<{
  mode: ThemeMode;
  label: string;
  description: string;
  icon: React.ReactNode;
}> = [
  {
    mode: 'light',
    label: 'โหมดสว่าง',
    description: 'กระดาษครีมอบอุ่น',
    icon: <SunIcon />,
  },
  {
    mode: 'dark',
    label: 'โหมดมืด',
    description: 'ถนอมสายตาตอนกลางคืน',
    icon: <MoonIcon />,
  },
  {
    mode: 'system',
    label: 'ตามระบบ',
    description: 'ใช้ค่าจากอุปกรณ์ของคุณ',
    icon: <SystemIcon />,
  },
];

/* =========================================================
   COMPONENT
========================================================= */

export default function ThemeToggle() {
  const {
    mode,
    resolved,
    isReady,
    setMode,
    toggle,
  } = useTheme();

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

  const handleQuickToggle = (
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    // คลิกปกติ = สลับสว่าง/มืดทันที
    // กด Alt / Shift หรือคลิกขวา = เปิดเมนูเลือกโหมด
    if (event.altKey || event.shiftKey) {
      setIsOpen((prev) => !prev);
      return;
    }

    toggle();
  };

  const label =
    resolved === 'dark'
      ? 'เปลี่ยนเป็นโหมดสว่าง'
      : 'เปลี่ยนเป็นโหมดมืด';

  return (
    <div
      className="theme-fab-root"
      ref={rootRef}
    >
      {isOpen && (
        <div
          className="theme-fab-menu"
          role="menu"
          aria-label="เลือกธีม"
        >
          <div className="theme-fab-menu-header">
            <strong>ธีมของเว็บไซต์</strong>

            <span>
              {resolved === 'dark'
                ? 'โหมดมืด'
                : 'โหมดสว่าง'}
            </span>
          </div>

          {THEME_OPTIONS.map(
            (option) => {
              const isActive =
                mode === option.mode;

              return (
                <button
                  key={option.mode}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isActive}
                  className={`theme-fab-option ${
                    isActive ? 'active' : ''
                  }`}
                  onClick={() => {
                    setMode(option.mode);
                    setIsOpen(false);
                  }}
                >
                  <span className="theme-fab-option-icon">
                    {option.icon}
                  </span>

                  <span className="theme-fab-option-text">
                    <strong>
                      {option.label}
                    </strong>
                    <small>
                      {option.description}
                    </small>
                  </span>

                  <span className="theme-fab-option-check">
                    {isActive
                      ? <CheckIcon />
                      : null}
                  </span>
                </button>
              );
            }
          )}

          <p className="theme-fab-hint">
            คลิกปุ่มเพื่อสลับโหมดทันที ·
            กด Alt + คลิกเพื่อเลือกโหมด
          </p>
        </div>
      )}

      <button
        type="button"
        className="theme-fab"
        onClick={handleQuickToggle}
        onContextMenu={(event) => {
          event.preventDefault();
          setIsOpen(true);
        }}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title={`${label} (Alt + คลิก เพื่อเลือกโหมด)`}
        data-theme-ready={isReady}
      >
        <span className="theme-fab-icon">
          {resolved === 'dark'
            ? <SunIcon />
            : <MoonIcon />}
        </span>
      </button>
    </div>
  );
}
