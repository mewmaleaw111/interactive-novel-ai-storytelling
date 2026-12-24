'use client';

import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

import { useMusic } from '@/components/MusicProvider';

/* =========================================================
   ICONS
========================================================= */

const NoteIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M9 18V5l10-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="16" cy="16" r="3" />
  </svg>
);

const MutedNoteIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M9 18V5l10-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="16" cy="16" r="3" />
    <path d="m4 4 16 16" />
  </svg>
);

const PlayIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M8 5.5v13l11-6.5Z" />
  </svg>
);

const PauseIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="7" y="5" width="3.6" height="14" rx="1" />
    <rect x="13.4" y="5" width="3.6" height="14" rx="1" />
  </svg>
);

const VolumeIcon = ({
  muted,
}: {
  muted: boolean;
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 9.5v5h3.4L13 19V5L7.4 9.5Z" />

    {muted ? (
      <>
        <path d="m16.5 9.5 4 5" />
        <path d="m20.5 9.5-4 5" />
      </>
    ) : (
      <>
        <path d="M16.4 9.2a4 4 0 0 1 0 5.6" />
        <path d="M19 6.8a7.5 7.5 0 0 1 0 10.4" />
      </>
    )}
  </svg>
);

/* =========================================================
   COMPONENT
========================================================= */

export default function MusicPlayer() {
  const {
    enabled,
    volume,
    isPlaying,
    needsGesture,
    toggle,
    setEnabled,
    setVolume,
  } = useMusic();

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

  const percent = Math.round(volume * 100);

  const statusLabel = isPlaying
    ? 'กำลังเล่น'
    : !enabled
      ? 'ปิดอยู่'
      : needsGesture
        ? 'รอเริ่ม'
        : 'พร้อมเล่น';

  const fabLabel = !enabled
    ? 'เปิดเพลงประกอบ'
    : isPlaying
      ? 'ปิดเพลงประกอบ'
      : 'เล่นเพลงประกอบ';

  return (
    <div
      className="music-fab-root"
      ref={rootRef}
    >
      {isOpen && (
        <div
          className="music-fab-menu"
          role="dialog"
          aria-label="ตั้งค่าเพลงประกอบ"
        >
          <div className="music-fab-header">
            <div className="music-fab-title">
              <span className="music-fab-title-icon">
                <NoteIcon />
              </span>

              <div>
                <strong>Lo-fi Ambient</strong>
                <small>
                  Midnight Pages · วนไม่รู้จบ
                </small>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label={
                enabled
                  ? 'ปิดเพลงประกอบ'
                  : 'เปิดเพลงประกอบ'
              }
              className={`music-fab-power ${
                enabled ? 'is-on' : ''
              }`}
              onClick={() => setEnabled(!enabled)}
            >
              {enabled
                ? <PauseIcon />
                : <PlayIcon />}
            </button>
          </div>

          <div className="music-fab-status">
            <span
              className={`music-fab-status-dot ${
                isPlaying ? 'is-live' : ''
              }`}
            />

            <span>{statusLabel}</span>

            {enabled &&
              needsGesture &&
              !isPlaying && (
                <em>แตะหน้าเว็บเพื่อเริ่ม</em>
              )}
          </div>

          <label className="music-fab-volume">
            <span className="music-fab-volume-label">
              <VolumeIcon
                muted={percent === 0}
              />
              <span>ระดับเสียง</span>
              <em>{percent}%</em>
            </span>

            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={percent}
              disabled={!enabled}
              onChange={(event) => {
                setVolume(
                  Number(event.target.value) / 100
                );
              }}
              aria-label="ระดับเสียงเพลงประกอบ"
            />
          </label>

          <p className="music-fab-hint">
            {enabled
              ? 'เพลงจะเล่นเบา ๆ ระหว่างอ่าน และจำค่าของคุณไว้'
              : 'เปิดเพลงเพื่อเพิ่มบรรยากาศในการอ่าน'}
          </p>
        </div>
      )}

      <button
        type="button"
        className={`music-fab ${
          isPlaying ? 'is-playing' : ''
        } ${!enabled ? 'is-muted' : ''}`}
        onPointerDown={(event) => {
          // เปิดแผงทันทีตั้งแต่ pointerdown เพราะไอคอนอาจ
          // เปลี่ยนเป็นอีควอไลเซอร์ก่อน click จะถูกยิง
          if (
            event.pointerType === 'mouse' &&
            event.button !== 0
          ) {
            return;
          }

          setIsOpen((prev) => !prev);
        }}
        onClick={(event) => {
          // รองรับการกด Enter / Space จากคีย์บอร์ด
          if (event.detail === 0) {
            setIsOpen((prev) => !prev);
          }
        }}
        aria-label={fabLabel}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        title="เพลงประกอบ"
      >
        {!enabled ? (
          <span className="music-fab-icon">
            <MutedNoteIcon />
          </span>
        ) : isPlaying ? (
          <span
            className="music-fab-equalizer"
            aria-hidden="true"
          >
            <i />
            <i />
            <i />
            <i />
          </span>
        ) : (
          <span className="music-fab-icon">
            <NoteIcon />
          </span>
        )}

        {enabled && needsGesture && !isPlaying && (
          <span
            className="music-fab-pulse"
            aria-hidden="true"
          />
        )}
      </button>
    </div>
  );
}
