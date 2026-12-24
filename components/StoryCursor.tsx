'use client';

import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

/* =========================================================
   SELECTORS
========================================================= */

const INTERACTIVE_SELECTOR = [
  'a',
  'button',
  '[role="button"]',
  '[role="link"]',
  '[role="switch"]',
  'summary',
  'input',
  'textarea',
  'select',
  '[contenteditable="true"]',
  '.story-card',
  '.my-story-item',
  '.favorite-button',
  '.story-reader-choice-button',
  '.reader-settings-trigger',
  '.reader-settings-caret',
  '.reader-speech-trigger',
  '.reader-speech-caret',
  '.theme-fab',
  '.music-fab',
  '.cat-pill',
].join(',');

const TEXT_SELECTOR = [
  'input',
  'textarea',
  '[contenteditable="true"]',
].join(',');

const SPARK_COLORS = [
  'var(--accent-color)',
  'var(--accent-hover)',
  '#d9b282',
];

/* =========================================================
   COMPONENT
========================================================= */

/**
 * เอฟเฟกต์เคอร์เซอร์ธีมนิยาย:
 * - จุดหมึกเรืองแสงตามตัวชี้
 * - วงแหวนหมึกที่ตามมาช้า ๆ และขยายเมื่อชี้สิ่งที่กดได้
 * - ประกายเล็ก ๆ ตอนขยับเมาส์
 *
 * ปิดอัตโนมัติบนอุปกรณ์สัมผัสและเมื่อผู้ใช้ขอ reduced motion
 */
export default function StoryCursor() {
  const rootRef =
    useRef<HTMLDivElement | null>(null);

  const dotRef =
    useRef<HTMLDivElement | null>(null);

  const ringRef =
    useRef<HTMLDivElement | null>(null);

  const trailRef =
    useRef<HTMLDivElement | null>(null);

  /* ไม่ render เลยบนอุปกรณ์สัมผัสหรือเมื่อผู้ใช้
     ต้องการลดการเคลื่อนไหว */
  const [enabled, setEnabled] =
    useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia(
      '(hover: hover) and (pointer: fine)'
    );

    const coarsePointer = window.matchMedia(
      '(pointer: coarse)'
    );

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    const update = () => {
      setEnabled(
        finePointer.matches &&
          !coarsePointer.matches &&
          !reduceMotion.matches
      );
    };

    update();

    finePointer.addEventListener(
      'change',
      update
    );
    coarsePointer.addEventListener(
      'change',
      update
    );
    reduceMotion.addEventListener(
      'change',
      update
    );

    return () => {
      finePointer.removeEventListener(
        'change',
        update
      );
      coarsePointer.removeEventListener(
        'change',
        update
      );
      reduceMotion.removeEventListener(
        'change',
        update
      );
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const dot = dotRef.current;
    const ring = ringRef.current;
    const trail = trailRef.current;

    if (!root || !dot || !ring || !trail) {
      return;
    }

    if (!enabled) {
      return;
    }

    const finePointer = window.matchMedia(
      '(hover: hover) and (pointer: fine)'
    );

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    if (
      !finePointer.matches ||
      reduceMotion.matches
    ) {
      return;
    }

    root.classList.add('is-enabled');

    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight / 2;

    let ringX = pointerX;
    let ringY = pointerY;

    let visible = false;
    let lastSparkAt = 0;
    let lastSparkX = pointerX;
    let lastSparkY = pointerY;

    let frame = 0;

    const setVisible = (next: boolean) => {
      if (visible === next) {
        return;
      }

      visible = next;

      root.classList.toggle(
        'is-visible',
        next
      );
    };

    const spawnSpark = (
      x: number,
      y: number
    ) => {
      if (trail.childElementCount >= 22) {
        trail.firstElementChild?.remove();
      }

      const spark =
        document.createElement('span');

      spark.className = 'story-cursor-spark';

      spark.style.left = `${x}px`;
      spark.style.top = `${y}px`;

      spark.style.setProperty(
        '--spark-size',
        `${3 + Math.random() * 5}px`
      );

      spark.style.setProperty(
        '--spark-color',
        SPARK_COLORS[
          Math.floor(
            Math.random() *
              SPARK_COLORS.length
          )
        ]
      );

      spark.style.setProperty(
        '--spark-drift-x',
        `${(Math.random() - 0.5) * 30}px`
      );

      spark.style.setProperty(
        '--spark-drift-y',
        `${10 + Math.random() * 26}px`
      );

      spark.style.setProperty(
        '--spark-rotate',
        `${Math.random() * 180}deg`
      );

      spark.style.setProperty(
        '--spark-duration',
        `${620 + Math.random() * 480}ms`
      );

      trail.appendChild(spark);

      const removeSpark = () => {
        spark.remove();
      };

      spark.addEventListener(
        'animationend',
        removeSpark,
        { once: true }
      );

      window.setTimeout(removeSpark, 1500);
    };

    const handlePointerMove = (
      event: PointerEvent
    ) => {
      pointerX = event.clientX;
      pointerY = event.clientY;

      if (!visible) {
        ringX = pointerX;
        ringY = pointerY;

        // Hide the native pointer only once the
        // custom cursor is ready to appear.
        document.documentElement.classList.add(
          'story-cursor-active'
        );

        setVisible(true);
      }

      const target = event.target as Element | null;

      const isInteractive = Boolean(
        target &&
          typeof target.closest ===
            'function' &&
          target.closest(
            INTERACTIVE_SELECTOR
          )
      );

      ring.classList.toggle(
        'is-hovering',
        isInteractive
      );

      dot.classList.toggle(
        'is-text',
        Boolean(
          target &&
            typeof target.closest ===
              'function' &&
            target.closest(TEXT_SELECTOR)
        )
      );

      const now = performance.now();

      const distance = Math.hypot(
        pointerX - lastSparkX,
        pointerY - lastSparkY
      );

      if (
        distance > 16 &&
        now - lastSparkAt > 42
      ) {
        // เริ่มประกายจากด้านหลังจุดเล็กน้อย
        spawnSpark(
          pointerX +
            (Math.random() - 0.5) * 10,
          pointerY +
            (Math.random() - 0.5) * 10
        );

        lastSparkX = pointerX;
        lastSparkY = pointerY;
        lastSparkAt = now;
      }
    };

    const handlePointerDown = () => {
      ring.classList.add('is-pressed');
    };

    const handlePointerUp = () => {
      ring.classList.remove('is-pressed');
    };

    const handleDocumentLeave = () => {
      setVisible(false);

      ring.classList.remove(
        'is-hovering',
        'is-pressed'
      );
    };

    const handleWindowBlur = () => {
      setVisible(false);

      ring.classList.remove('is-pressed');
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setVisible(false);
      }
    };

    const render = () => {
      if (visible) {
        ringX += (pointerX - ringX) * 0.18;
        ringY += (pointerY - ringY) * 0.18;

        dot.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%)`;

        ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      }

      frame =
        window.requestAnimationFrame(render);
    };

    document.addEventListener(
      'pointermove',
      handlePointerMove,
      { passive: true }
    );

    document.addEventListener(
      'pointerdown',
      handlePointerDown,
      { passive: true }
    );

    document.addEventListener(
      'pointerup',
      handlePointerUp,
      { passive: true }
    );

    document.documentElement.addEventListener(
      'mouseleave',
      handleDocumentLeave
    );

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    );

    window.addEventListener(
      'blur',
      handleWindowBlur
    );

    frame =
      window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(frame);

      document.removeEventListener(
        'pointermove',
        handlePointerMove
      );

      document.removeEventListener(
        'pointerdown',
        handlePointerDown
      );

      document.removeEventListener(
        'pointerup',
        handlePointerUp
      );

      document.documentElement.removeEventListener(
        'mouseleave',
        handleDocumentLeave
      );

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      );

      window.removeEventListener(
        'blur',
        handleWindowBlur
      );

      document.documentElement.classList.remove(
        'story-cursor-active'
      );

      root.classList.remove(
        'is-enabled',
        'is-visible'
      );

      trail.replaceChildren();
    };
  }, [enabled]);

  if (!enabled) {
    return null;
  }

  return (
    <div
      ref={rootRef}
      className="story-cursor"
      aria-hidden="true"
    >
      <div
        ref={trailRef}
        className="story-cursor-trail"
      />

      <div
        ref={ringRef}
        className="story-cursor-ring"
      />

      <div
        ref={dotRef}
        className="story-cursor-dot"
      />
    </div>
  );
}
