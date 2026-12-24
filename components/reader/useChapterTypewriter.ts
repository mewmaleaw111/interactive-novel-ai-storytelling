'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import type {
  TypewriterSpeed,
} from '@/components/reader/ReaderSettingsContext';

/* =========================================================
   STORAGE
========================================================= */

const SEEN_STORAGE_KEY =
  'gonnatales-reader-seen-v2';

const MAX_SEEN_ENTRIES = 800;

type SeenMap = Record<string, number>;

const readSeenMap = (): SeenMap => {
  if (typeof window === 'undefined') {
    return {};
  }

  try {
    const raw =
      window.localStorage.getItem(
        SEEN_STORAGE_KEY
      );

    if (!raw) {
      return {};
    }

    const parsed = JSON.parse(raw);

    if (
      !parsed ||
      typeof parsed !== 'object'
    ) {
      return {};
    }

    return parsed as SeenMap;
  } catch {
    return {};
  }
};

const writeSeenMap = (map: SeenMap) => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    const entries = Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, MAX_SEEN_ENTRIES);

    window.localStorage.setItem(
      SEEN_STORAGE_KEY,
      JSON.stringify(
        Object.fromEntries(entries)
      )
    );
  } catch {
    // localStorage อาจเต็มหรือถูกปิด
  }
};

export const markChapterAsSeen = (
  key: string
) => {
  if (!key) {
    return;
  }

  const map = readSeenMap();

  map[key] = Date.now();

  writeSeenMap(map);
};

export const isChapterSeen = (
  key: string
) => Boolean(readSeenMap()[key]);

/* =========================================================
   HASH
========================================================= */

export const hashStoryContent = (
  content: string
): string => {
  let hash = 5381;

  for (
    let index = 0;
    index < content.length;
    index += 1
  ) {
    hash =
      ((hash << 5) + hash) ^
      content.charCodeAt(index);
  }

  return (
    (hash >>> 0).toString(36) +
    '-' +
    content.length.toString(36)
  );
};

/* =========================================================
   HOOK
========================================================= */

interface ParagraphLike {
  text: string;
}

interface UseChapterTypewriterOptions {
  storyId: string;
  chapterId: string;
  content: string;
  paragraphs: ParagraphLike[];
  enabled: boolean;
  speed: TypewriterSpeed;
  replayToken: number;
}

interface UseChapterTypewriterResult {
  /** จำนวนตัวอักษรที่แสดงอยู่ ณ ขณะนี้ */
  revealedChars: number;

  /** กำลังเล่นอนิเมชันอยู่หรือไม่ */
  isTyping: boolean;

  /** ข้ามอนิเมชันทันที */
  skip: () => void;

  /** จำนวนตัวอักษรรวมของบทนี้ */
  totalChars: number;
}

const getDurationMs = (
  speed: TypewriterSpeed
) => {
  switch (speed) {
    case 'slow':
      return 12000;

    case 'fast':
      return 4200;

    default:
      return 7200;
  }
};

export function useChapterTypewriter({
  storyId,
  chapterId,
  content,
  paragraphs,
  enabled,
  speed,
  replayToken,
}: UseChapterTypewriterOptions): UseChapterTypewriterResult {
  const totalChars = paragraphs.reduce(
    (total, paragraph) =>
      total +
      (paragraph.text?.length || 0),
    0
  );

  const seenKey =
    storyId && chapterId
      ? `${storyId}:${chapterId}:${hashStoryContent(
          content || ''
        )}`
      : '';

  const [revealedChars, setRevealedChars] =
    useState(totalChars);

  const [isTyping, setIsTyping] =
    useState(false);

  const timerRef =
    useRef<number | null>(null);

  const lastReplayTokenRef =
    useRef(replayToken);

  const markSeen = useCallback(() => {
    markChapterAsSeen(seenKey);
  }, [seenKey]);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(
        timerRef.current
      );

      timerRef.current = null;
    }
  }, []);

  const skip = useCallback(() => {
    clearTimer();
    setRevealedChars(totalChars);
    setIsTyping(false);
    markSeen();
  }, [clearTimer, totalChars, markSeen]);

  useEffect(() => {
    clearTimer();

    // เริ่มจากข้อความเต็มก่อน เพื่อไม่ให้เนื้อหาหาย
    // แล้วค่อยย้อนกลับไปเริ่มอนิเมชันหลัง mount
    setRevealedChars(totalChars);
    setIsTyping(false);

    const lastReplayToken =
      lastReplayTokenRef.current;

    const isReplayRequest =
      replayToken !== lastReplayToken;

    lastReplayTokenRef.current =
      replayToken;

    if (
      !enabled ||
      !seenKey ||
      totalChars === 0
    ) {
      return;
    }

    const alreadySeen =
      isChapterSeen(seenKey);

    if (
      alreadySeen &&
      !isReplayRequest
    ) {
      return;
    }

    const duration =
      getDurationMs(speed);

    const startedAt =
      performance.now();

    const tickMs = 45;

    let previousValue = -1;

    setRevealedChars(0);
    setIsTyping(true);

    const tick = () => {
      const elapsed =
        performance.now() - startedAt;

      const progress = Math.min(
        1,
        elapsed / duration
      );

      // easeOutQuad — เริ่มเร็วแล้วค่อย ๆ ช้าลง
      const eased =
        1 - Math.pow(1 - progress, 2);

      const nextValue = Math.min(
        totalChars,
        Math.floor(totalChars * eased)
      );

      if (nextValue !== previousValue) {
        previousValue = nextValue;
        setRevealedChars(nextValue);
      }

      if (progress >= 1) {
        clearTimer();
        setRevealedChars(totalChars);
        setIsTyping(false);
        markSeen();
      }
    };

    timerRef.current =
      window.setInterval(tick, tickMs);

    tick();

    return () => {
      clearTimer();
    };
  }, [
    chapterId,
    seenKey,
    totalChars,
    enabled,
    speed,
    replayToken,
    clearTimer,
    markSeen,
  ]);

  return {
    revealedChars,
    isTyping,
    skip,
    totalChars,
  };
}

export default useChapterTypewriter;
