'use client';

/* =========================================================
   DialogueLine
   แสดงบทพูดพร้อมชื่อผู้พูดต่อท้าย เช่น
   “เราต้องไปเดี๋ยวนี้” — แทน

   - ใส่เครื่องหมายคำพูดให้เองถ้าข้อความยังไม่มี
   - ชื่อผู้พูดจะแสดงเมื่อ typewriter พิมพ์บรรทัดนั้นจบแล้ว
   - ย่อหน้าประเภทอื่นแสดงข้อความตามเดิม
========================================================= */

import React from 'react';

interface DialogueLineProps {
  paragraph: {
    type: string;
    text: string;
    character?: string;
  };

  /* บรรทัดนี้กำลังถูกพิมพ์อยู่ (ยังไม่ครบ) */
  isTyping?: boolean;
}

const OPEN_QUOTE = /^["“「『]/;
const CLOSE_QUOTE = /["”」』]$/;

export default function DialogueLine({
  paragraph,
  isTyping = false,
}: DialogueLineProps) {
  const { type, text } = paragraph;
  const speaker = paragraph.character?.trim();

  const isSpoken =
    type === 'dialogue' ||
    (type === 'thought' && Boolean(speaker));

  if (!isSpoken) {
    return <>{text}</>;
  }

  /* ความคิดไม่ต้องครอบด้วยเครื่องหมายคำพูด */
  const needsQuotes =
    type === 'dialogue' && !OPEN_QUOTE.test(text);

  const done = !isTyping;

  return (
    <>
      {needsQuotes ? '“' : ''}
      {text}
      {needsQuotes && done && !CLOSE_QUOTE.test(text)
        ? '”'
        : ''}

      {speaker && done ? (
        <span className="story-reader-speaker-tag">
          <span aria-hidden="true">— </span>
          <span className="sr-only">พูดโดย </span>
          {speaker}
        </span>
      ) : null}
    </>
  );
}
