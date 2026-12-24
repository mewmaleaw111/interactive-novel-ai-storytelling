'use client';

/* =========================================================
   GonnaTales — SITE INTRO (v2)
   หนังสือปกหนังลอยขึ้นมาเต็มจอ → ปกเปิด → หน้ากระดาษพลิก
   → แสงทองจากกลางเล่ม → กล้องซูมเข้าหน้า → แสงวาบ
   → หน้าเว็บค่อย ๆ fade in เข้ามา
   แสดงเฉพาะครั้งแรกของการเข้าเว็บในแท็บนี้
========================================================= */

import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import { usePathname } from 'next/navigation';

export const INTRO_SEEN_KEY =
  'gonnatales-intro-seen-v1';

const PLAY_DURATION = 4400;
const REDUCED_DURATION = 1100;
const LEAVE_DURATION = 900;
const REVEAL_DURATION = 1600;

const LEAF_COUNT = 3;

/* อนุภาคฝุ่นแสง — ค่าคงที่เพื่อให้เรนเดอร์เหมือนกันทุกครั้ง */
const MOTES = Array.from({ length: 26 }, (_, i) => {
  const seed = (i * 7919) % 1000;

  return {
    left: (seed * 37) % 100,
    size: 2 + (seed % 5),
    delay: ((seed * 13) % 4000) / 1000,
    duration: 5 + ((seed * 17) % 5000) / 1000,
    drift: ((seed % 60) - 30),
  };
});

type Phase =
  | 'idle'
  | 'playing'
  | 'leaving'
  | 'done';

export default function IntroBookAnimation() {
  const pathname = usePathname();

  const [phase, setPhase] =
    useState<Phase>('idle');

  /* =========================
     Decide whether to play
  ========================= */

  useEffect(() => {
    const root = document.documentElement;

    let seen = false;

    try {
      seen =
        window.sessionStorage.getItem(
          INTRO_SEEN_KEY
        ) === '1';
    } catch {
      seen = false;
    }

    const isHome = pathname === '/';

    if (!isHome || seen) {
      root.classList.remove('intro-active');
      root.classList.add('intro-seen');

      setPhase('done');

      return;
    }

    root.classList.remove('intro-seen');
    root.classList.add('intro-active');

    setPhase('playing');
  }, [pathname]);

  /* =========================
     Reveal the page only once the overlay is committed
  ========================= */

  useEffect(() => {
    if (phase === 'idle') {
      return;
    }

    document.documentElement.classList.remove(
      'intro-pending'
    );
  }, [phase]);

  /* =========================
     Timeline
  ========================= */

  useEffect(() => {
    if (phase !== 'playing') {
      return;
    }

    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const timer = window.setTimeout(
      () => setPhase('leaving'),
      reduce
        ? REDUCED_DURATION
        : PLAY_DURATION
    );

    return () => {
      window.clearTimeout(timer);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'leaving') {
      return;
    }

    const root = document.documentElement;

    /* เริ่ม fade in หน้าเว็บพร้อมกับที่ overlay จางออก */
    root.classList.add('intro-revealing');
    root.classList.remove('intro-active');

    /* อย่าเพิ่ม intro-seen ตอนนี้ — คลาสนี้ซ่อน overlay ทันที
       จะทำให้เฟดออกไม่ทัน ให้เพิ่มตอน unmount แทน */

    try {
      window.sessionStorage.setItem(
        INTRO_SEEN_KEY,
        '1'
      );
    } catch {
      // sessionStorage อาจถูกปิด
    }

    /* ไม่ clear timer นี้ตอนเปลี่ยน phase — ต้องลบคลาสให้ได้เสมอ */
    window.setTimeout(() => {
      root.classList.remove('intro-revealing');
    }, REVEAL_DURATION);

    const timer = window.setTimeout(
      () => setPhase('done'),
      LEAVE_DURATION
    );

    return () => {
      window.clearTimeout(timer);
    };
  }, [phase]);

  useEffect(() => {
    if (phase === 'done') {
      const root = document.documentElement;

      root.classList.remove('intro-active');
      root.classList.add('intro-seen');
    }
  }, [phase]);

  const skip = useCallback(() => {
    setPhase((current) =>
      current === 'playing'
        ? 'leaving'
        : current
    );
  }, []);

  useEffect(() => {
    if (phase !== 'playing') {
      return;
    }

    const onKey = (event: KeyboardEvent) => {
      if (
        event.key === 'Escape' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        skip();
      }
    };

    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [phase, skip]);

  if (phase !== 'playing' && phase !== 'leaving') {
    return null;
  }

  return (
    <div
      className={`site-intro ${
        phase === 'leaving' ? 'is-leaving' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="GonnaTales กำลังเปิดหนังสือ"
    >
      {/* ---------- Atmosphere ---------- */}

      <div className="site-intro-backdrop" aria-hidden="true">
        <div className="site-intro-rays" />
        <div className="site-intro-vignette" />
      </div>

      <div className="site-intro-motes" aria-hidden="true">
        {MOTES.map((mote, index) => (
          <span
            key={index}
            style={
              {
                left: `${mote.left}%`,
                width: `${mote.size}px`,
                height: `${mote.size}px`,
                '--mote-delay': `${mote.delay}s`,
                '--mote-duration': `${mote.duration}s`,
                '--mote-drift': `${mote.drift}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* ---------- Book ---------- */}

      <div className="site-intro-stage" aria-hidden="true">
        <div className="site-intro-shift">
          <div className="site-intro-shadow" />

          <div className="site-intro-book">
            {/* back board */}
            <div className="site-intro-board" />

            {/* right-hand page block (with page edges) */}
            <div className="site-intro-block">
              <div className="site-intro-paper site-intro-paper-right">
                <span className="site-intro-chapter">
                  บทที่ ๑
                </span>

                <span className="site-intro-heading">
                  กาลครั้งหนึ่ง…
                </span>

                <span className="site-intro-divider">
                  ✦
                </span>

                <div className="site-intro-lines">
                  {Array.from({ length: 15 }, (_, i) => (
                    <i
                      key={i}
                      style={
                        {
                          '--line': i,
                        } as React.CSSProperties
                      }
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* turning leaves */}
            {Array.from({ length: LEAF_COUNT }, (_, i) => (
              <div
                key={i}
                className="site-intro-leaf"
                style={
                  {
                    '--i': i,
                    '--z-start': 25 - i,
                    '--z-end': 5 + i,
                  } as React.CSSProperties
                }
              >
                <div className="site-intro-face site-intro-face-front">
                  <div className="site-intro-paper site-intro-paper-right site-intro-paper-plain" />
                </div>

                <div className="site-intro-face site-intro-face-back">
                  <div className="site-intro-paper site-intro-paper-left">
                    {i === LEAF_COUNT - 1 ? (
                      <div className="site-intro-emblem">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          className="site-intro-emblem-logo"
                          src="/images/logo-mark.png"
                          alt=""
                          draggable={false}
                        />

                        <strong>GonnaTales</strong>

                        <small>
                          ทุกการเลือก คือเรื่องเล่าใหม่
                        </small>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}

            {/* front cover */}
            <div className="site-intro-cover">
              <div className="site-intro-face site-intro-cover-outside">
                <div className="site-intro-cover-band" />

                <div className="site-intro-cover-frame">
                  <span className="site-intro-corner site-intro-corner-tl" />
                  <span className="site-intro-corner site-intro-corner-tr" />
                  <span className="site-intro-corner site-intro-corner-bl" />
                  <span className="site-intro-corner site-intro-corner-br" />

                  <div className="site-intro-cover-title">
                    <span className="site-intro-cover-medallion">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/logo-mark.png"
                        alt=""
                        draggable={false}
                      />
                    </span>

                    <strong>GonnaTales</strong>

                    <span className="site-intro-cover-rule">
                      <i>✦</i>
                    </span>

                    <small>
                      Interactive AI Storytelling
                    </small>
                  </div>
                </div>

                <div className="site-intro-cover-shine" />
              </div>

              <div className="site-intro-face site-intro-cover-inside" />
            </div>

            {/* magical light from the gutter */}
            <div className="site-intro-glow" />
          </div>
        </div>
      </div>

      <div className="site-intro-flash" aria-hidden="true" />

      <button
        type="button"
        className="site-intro-skip"
        onClick={skip}
      >
        ข้ามการแนะนำ
        <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}
