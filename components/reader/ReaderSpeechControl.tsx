'use client';

import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

import { createPortal } from 'react-dom';

import type { ChapterSpeechController } from '@/components/reader/useChapterSpeech';

/* =========================================================
   ICONS
========================================================= */

const Icon = ({
  children,
  size = 18,
}: {
  children: React.ReactNode;
  size?: number;
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const SpeakerIcon = () => (
  <Icon>
    <path d="M4 10v4h3.2L12 18V6L7.2 10H4Z" />
    <path d="M16 9a4.2 4.2 0 0 1 0 6" />
    <path d="M18.7 6.4a8 8 0 0 1 0 11.2" />
  </Icon>
);

const PauseIcon = () => (
  <Icon>
    <path d="M8.5 5v14" />
    <path d="M15.5 5v14" />
  </Icon>
);

const PlayIcon = () => (
  <Icon>
    <path d="m8 5 11 7-11 7V5Z" />
  </Icon>
);

const StopIcon = () => (
  <Icon>
    <rect
      x="6"
      y="6"
      width="12"
      height="12"
      rx="2.5"
    />
  </Icon>
);

const ChevronIcon = () => (
  <Icon size={14}>
    <path d="m6 9 6 6 6-6" />
  </Icon>
);

const CloseIcon = () => (
  <Icon size={14}>
    <path d="m6 6 12 12" />
    <path d="m18 6-12 12" />
  </Icon>
);

/* =========================================================
   HELPERS
========================================================= */

const RATE_OPTIONS = [0.75, 1, 1.25, 1.5];

const getPrimaryLabel = (
  speech: ChapterSpeechController
) => {
  if (speech.status === 'playing') {
    return 'หยุดพัก';
  }

  if (speech.status === 'paused') {
    return 'อ่านต่อ';
  }

  return 'อ่านออกเสียง';
};

const getPrimaryAriaLabel = (
  speech: ChapterSpeechController
) => {
  if (speech.status === 'playing') {
    return 'หยุดอ่านออกเสียงชั่วคราว';
  }

  if (speech.status === 'paused') {
    return 'อ่านออกเสียงต่อ';
  }

  return 'เริ่มอ่านออกเสียงบทนี้';
};

/* =========================================================
   COMPONENT
========================================================= */

export default function ReaderSpeechControl({
  speech,
}: {
  speech: ChapterSpeechController;
}) {
  const [isOpen, setIsOpen] = useState(false);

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

  const canPlay =
    speech.supported &&
    speech.chunkCount > 0;

  const hasThaiVoice = speech.voices.some(
    (voice) =>
      voice.lang
        .toLowerCase()
        .startsWith('th')
  );

  const selectedVoiceValue =
    speech.voices.some(
      (voice) =>
        voice.voiceURI === speech.voiceURI
    )
      ? speech.voiceURI
      : '';

  const isActive = speech.status !== 'idle';

  const primaryLabel = getPrimaryLabel(speech);

  const handlePrimaryClick = () => {
    if (!speech.supported) {
      setIsOpen(true);
      return;
    }

    speech.toggle();
  };

  return (
    <div
      className="reader-speech"
      ref={rootRef}
    >
      <button
        type="button"
        className={`reader-speech-trigger ${
          isActive ? 'is-active' : ''
        } ${speech.isPlaying ? 'is-playing' : ''}`}
        onClick={handlePrimaryClick}
        disabled={!canPlay && speech.supported}
        aria-label={getPrimaryAriaLabel(speech)}
        aria-pressed={speech.isPlaying}
        title={getPrimaryAriaLabel(speech)}
      >
        <span className="reader-speech-trigger-icon">
          {speech.isPlaying ? (
            <PauseIcon />
          ) : speech.isPaused ? (
            <PlayIcon />
          ) : (
            <SpeakerIcon />
          )}
        </span>

        <span className="reader-speech-trigger-text">
          {primaryLabel}
        </span>

        {isActive && (
          <span
            className="reader-speech-live-dot"
            aria-hidden="true"
          />
        )}
      </button>

      <button
        type="button"
        className={`reader-speech-caret ${
          isOpen ? 'is-open' : ''
        }`}
        onClick={() =>
          setIsOpen((previous) => !previous)
        }
        aria-label="ตั้งค่าการอ่านออกเสียง"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        title="ตั้งค่าการอ่านออกเสียง"
      >
        <ChevronIcon />
      </button>

      {isOpen && (
        <div
          className="reader-speech-panel"
          role="dialog"
          aria-label="ตั้งค่าการอ่านออกเสียง"
        >
          <div className="reader-speech-panel-header">
            <div>
              <strong>อ่านออกเสียง</strong>

              <small>
                ฟังเนื้อหาบทนี้ด้วยเสียงจากเบราว์เซอร์
              </small>
            </div>

            <button
              type="button"
              className="reader-speech-panel-close"
              onClick={() => setIsOpen(false)}
              aria-label="ปิดหน้าต่างตั้งค่า"
            >
              <CloseIcon />
            </button>
          </div>

          {!speech.supported && (
            <div className="reader-speech-warning">
              เบราว์เซอร์นี้ไม่รองรับการอ่านออกเสียง
              ลองใช้ Chrome, Edge หรือ Safari
              เวอร์ชันล่าสุด
            </div>
          )}

          {speech.error && (
            <div className="reader-speech-error">
              {speech.error}
            </div>
          )}

          <label
            className="reader-speech-field"
            htmlFor="reader-speech-voice"
          >
            <span>เสียงอ่าน</span>

            <select
              id="reader-speech-voice"
              value={selectedVoiceValue}
              onChange={(event) =>
                speech.setVoiceURI(
                  event.target.value
                )
              }
              disabled={!speech.supported}
            >
              <option value="">
                อัตโนมัติ (เลือกเสียงตามภาษาและเพศ)
              </option>

              {speech.voices.map((voice) => (
                <option
                  key={voice.voiceURI}
                  value={voice.voiceURI}
                >
                  {voice.name} · {voice.lang}
                </option>
              ))}
            </select>
          </label>

          {speech.supported &&
            speech.voices.length === 0 && (
              <p className="reader-speech-hint">
                กำลังโหลดรายการเสียงของเครื่อง...
              </p>
            )}

          {speech.supported &&
            speech.voices.length > 0 &&
            !hasThaiVoice && (
              <p className="reader-speech-hint">
                ไม่พบเสียงภาษาไทยในเครื่อง
                ระบบจะใช้เสียงเริ่มต้นแทน
              </p>
            )}

          <p className="reader-speech-hint">
            ระบบจะแบ่งประโยคให้จบ
            เว้นจังหวะให้อัตโนมัติ
            และปรับเสียงตามตัวละครกับเพศของผู้พูด
          </p>

          <div className="reader-speech-field">
            <span>ความเร็ว</span>

            <div className="reader-speech-segments">
              {RATE_OPTIONS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`reader-speech-segment ${
                    Math.abs(
                      speech.rate - value
                    ) < 0.01
                      ? 'active'
                      : ''
                  }`}
                  onClick={() =>
                    speech.setRate(value)
                  }
                  disabled={!speech.supported}
                >
                  {value}x
                </button>
              ))}
            </div>
          </div>

          <div className="reader-speech-row">
            <span className="reader-speech-row-label">
              เลื่อนหน้าตามย่อหน้าที่อ่าน
            </span>

            <button
              type="button"
              role="switch"
              aria-checked={speech.autoScroll}
              className={`reader-speech-switch ${
                speech.autoScroll
                  ? 'active'
                  : ''
              }`}
              onClick={() =>
                speech.setAutoScroll(
                  !speech.autoScroll
                )
              }
            >
              <span className="reader-speech-switch-thumb" />

              <span className="reader-speech-switch-text">
                {speech.autoScroll
                  ? 'เปิด'
                  : 'ปิด'}
              </span>
            </button>
          </div>

          <div className="reader-speech-actions">
            <button
              type="button"
              className="reader-speech-primary"
              onClick={speech.toggle}
              disabled={!canPlay}
            >
              {speech.isPlaying ? (
                <PauseIcon />
              ) : (
                <PlayIcon />
              )}

              <span>{primaryLabel}</span>
            </button>

            {isActive && (
              <button
                type="button"
                className="reader-speech-stop"
                onClick={speech.stop}
                aria-label="หยุดอ่านออกเสียง"
              >
                <StopIcon />
              </button>
            )}
          </div>

          <p className="reader-speech-note">
            ระบบจะเริ่มอ่านตั้งแต่ต้นบท
            และหยุดอัตโนมัติเมื่อเปลี่ยนบท
          </p>
        </div>
      )}

      {typeof document !== 'undefined' &&
        isActive &&
        createPortal(
          <div
            className={`reader-speech-dock ${
              speech.isPaused ? 'is-paused' : ''
            }`}
            role="status"
            aria-live="polite"
          >
            <span
              className="reader-speech-dock-bars"
              aria-hidden="true"
            >
              <span />
              <span />
              <span />
            </span>

            <div className="reader-speech-dock-text">
              <strong>
                {speech.isPaused
                  ? 'หยุดพักอยู่'
                  : 'กำลังอ่านออกเสียง'}
              </strong>

              <small aria-hidden="true">
                ย่อหน้าที่{' '}
                {Math.max(
                  1,
                  speech.activeParagraph + 1
                )}{' '}
                / {speech.paragraphCount}
              </small>
            </div>

            <button
              type="button"
              className="reader-speech-dock-button"
              onClick={
                speech.isPaused
                  ? speech.resume
                  : speech.pause
              }
              aria-label={
                speech.isPaused
                  ? 'อ่านต่อ'
                  : 'หยุดพักชั่วคราว'
              }
              title={
                speech.isPaused
                  ? 'อ่านต่อ'
                  : 'หยุดพักชั่วคราว'
              }
            >
              {speech.isPaused ? (
                <PlayIcon />
              ) : (
                <PauseIcon />
              )}
            </button>

            <button
              type="button"
              className="reader-speech-dock-button reader-speech-dock-stop"
              onClick={speech.stop}
              aria-label="หยุดอ่านออกเสียง"
              title="หยุดอ่านออกเสียง"
            >
              <StopIcon />
            </button>
          </div>,
          document.body
        )}
    </div>
  );
}
