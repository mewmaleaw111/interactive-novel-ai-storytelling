'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

/* =========================================================
   TYPES
========================================================= */

export type SpeechStatus =
  | 'idle'
  | 'playing'
  | 'paused';

export type SpeechParagraphType =
  | 'narration'
  | 'dialogue'
  | 'thought'
  | 'action'
  | 'important';

export type SpeechGender =
  | 'male'
  | 'female'
  | 'neutral';

export interface SpeechCharacter {
  name: string;
  gender?: string;
  role?: string;
}

export interface SpeechParagraph {
  text: string;

  /** ประเภทของย่อหน้า ใช้ปรับน้ำเสียงให้เหมาะกับบท */
  type?: SpeechParagraphType;

  /** ชื่อผู้พูด (ถ้ามี) */
  character?: string;

  /** เพศของผู้พูด (ถ้ามี) */
  gender?: string;
}

interface SpeechChunk {
  paragraphIndex: number;
  text: string;

  /** ระยะหยุดหลังจบ chunk นี้ (มิลลิวินาที) */
  pauseAfterMs: number;

  kind: SpeechParagraphType;
  speakerKey: string;
  gender: SpeechGender;
  pitch: number;
  lang: string;
}

export interface ChapterSpeechController {
  /** เบราว์เซอร์รองรับ Web Speech API หรือไม่ */
  supported: boolean;

  status: SpeechStatus;
  isPlaying: boolean;
  isPaused: boolean;

  /** index ของย่อหน้าที่กำลังอ่าน (-1 = ไม่ได้อ่าน) */
  activeParagraph: number;

  paragraphCount: number;
  chunkCount: number;

  voices: SpeechSynthesisVoice[];
  voiceURI: string;
  rate: number;
  autoScroll: boolean;

  error: string | null;

  setVoiceURI: (voiceURI: string) => void;
  setRate: (rate: number) => void;
  setAutoScroll: (autoScroll: boolean) => void;

  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  toggle: () => void;
}

interface UseChapterSpeechOptions {
  paragraphs: SpeechParagraph[];
  chapterKey: string;

  /** รายชื่อตัวละคร ใช้เลือกเสียงตามเพศของผู้พูด */
  characters?: SpeechCharacter[];

  /** เรียกก่อนเริ่มอ่าน เช่น ข้ามอนิเมชันพิมพ์ดีด */
  onBeforePlay?: () => void;
}

interface StoredSpeechSettings {
  voiceURI?: string;
  rate?: number;
  autoScroll?: boolean;
}

/* =========================================================
   CONSTANTS
========================================================= */

const SPEECH_SETTINGS_KEY =
  'gonnatales-reader-speech-v1';

const DEFAULT_RATE = 1;
const MIN_RATE = 0.6;
const MAX_RATE = 1.6;

const DEFAULT_AUTO_SCROLL = true;

const MAX_CHUNK_LENGTH = 140;

/* จังหวะหยุดระหว่างประโยค/ย่อหน้า (มิลลิวินาที) */

const SENTENCE_PAUSE_MS = 220;
const PARAGRAPH_PAUSE_MS = 520;
const DIALOGUE_TURN_PAUSE_MS = 360;
const SPEAKER_CHANGE_PAUSE_MS = 300;
const ELLIPSIS_PAUSE_MS = 420;
const EXCLAIM_PAUSE_MS = 300;
const CLAUSE_PAUSE_MS = 160;
const MID_SENTENCE_PAUSE_MS = 90;
const DEFAULT_PAUSE_MS = 150;

/* ตัวอักษรไทยที่ต้องไม่ถูกตัดกลางคำ */

const THAI_LEADING_VOWEL = /[\u0E40-\u0E44]/;
const THAI_COMBINING_MARK =
  /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/;

/* คำกริยาที่ใช้ระบุผู้พูดในประโยคบรรยาย */

const SPEECH_VERB_PATTERN =
  'พูด|กล่าว|ถาม|ตอบ|กระซิบ|ตะโกน|เอ่ย|ว่า';

/* =========================================================
   HELPERS
========================================================= */

const clamp = (
  value: number,
  min: number,
  max: number
) => Math.min(max, Math.max(min, value));

const isThaiLang = (lang: string) =>
  lang.toLowerCase().startsWith('th');

const detectLanguage = (text: string) => {
  const thaiChars =
    text.match(/[\u0e00-\u0e7f]/g)?.length ?? 0;

  const latinChars =
    text.match(/[a-z]/gi)?.length ?? 0;

  return thaiChars >= latinChars && thaiChars > 0
    ? 'th-TH'
    : 'en-US';
};

const normalizeVoiceLang = (lang: string) =>
  lang.toLowerCase().replace('_', '-');

const selectVoice = (
  voices: SpeechSynthesisVoice[],
  preferredURI: string,
  lang: string
): SpeechSynthesisVoice | null => {
  if (!voices.length) {
    return null;
  }

  if (preferredURI) {
    const preferred = voices.find(
      (voice) => voice.voiceURI === preferredURI
    );

    if (preferred) {
      return preferred;
    }
  }

  const target = normalizeVoiceLang(lang);

  const exact = voices.find(
    (voice) =>
      normalizeVoiceLang(voice.lang) === target
  );

  if (exact) {
    return exact;
  }

  const base = target.split('-')[0];

  const sameLanguage = voices.find((voice) =>
    normalizeVoiceLang(voice.lang).startsWith(base)
  );

  if (sameLanguage) {
    return sameLanguage;
  }

  const thaiVoice = voices.find((voice) =>
    isThaiLang(voice.lang)
  );

  return thaiVoice ?? voices[0] ?? null;
};

const compareVoices = (
  a: SpeechSynthesisVoice,
  b: SpeechSynthesisVoice
) => {
  const aThai = isThaiLang(a.lang) ? 0 : 1;
  const bThai = isThaiLang(b.lang) ? 0 : 1;

  if (aThai !== bThai) {
    return aThai - bThai;
  }

  return `${a.lang} ${a.name}`.localeCompare(
    `${b.lang} ${b.name}`
  );
};

/* ---------------------------------------------------------
   เสียงตามเพศของตัวละคร
--------------------------------------------------------- */

const FEMALE_VOICE_HINTS =
  /(female|\bwoman\b|\bgirl\b|kanya|premwadee|pattara|achara|siri|samantha|victoria|zira|susan|hazel|aria|jenny|sonia|natasha|libby|emma|ava|allison|joanna|amy|nicole|karen|moira|tessa|fiona|veena|lekha|kalpana|heera|swara)/i;

const MALE_VOICE_HINTS =
  /(\bmale\b|\bman\b|\bboy\b|niwat|somsak|arthit|somchai|david|mark|george|james|daniel|alex|fred|tom|guy|ryan|brian|eric|christopher|roger|steffan|rishi|prabhat|hemant|kunal)/i;

const guessVoiceGender = (
  voice: SpeechSynthesisVoice
): SpeechGender => {
  const label = `${voice.name} ${voice.voiceURI}`;

  if (FEMALE_VOICE_HINTS.test(label)) {
    return 'female';
  }

  if (MALE_VOICE_HINTS.test(label)) {
    return 'male';
  }

  return 'neutral';
};

const selectVoiceForGender = (
  voices: SpeechSynthesisVoice[],
  preferredURI: string,
  lang: string,
  gender: SpeechGender
): SpeechSynthesisVoice | null => {
  const base = selectVoice(
    voices,
    preferredURI,
    lang
  );

  // ถ้าผู้ใช้เลือกเสียงเอง ให้เคารพเสียงที่เลือก
  // แล้วใช้ pitch ช่วยแยกน้ำเสียงตัวละครแทน
  if (!base || gender === 'neutral' || preferredURI) {
    return base;
  }

  const target = normalizeVoiceLang(lang).split(
    '-'
  )[0];

  const sameLanguage = voices.filter(
    (voice) =>
      normalizeVoiceLang(voice.lang).split(
        '-'
      )[0] === target
  );

  const pool = sameLanguage.length
    ? sameLanguage
    : voices;

  return (
    pool.find(
      (voice) => guessVoiceGender(voice) === gender
    ) ?? base
  );
};

/* ---------------------------------------------------------
   ทำความสะอาดข้อความให้อ่านลื่นและเว้นวรรคถูกต้อง
--------------------------------------------------------- */

const normalizeSpeechText = (text: string) =>
  text
    .replace(/\r\n?/g, '\n')
    .replace(/^\[[^\]]+\]\s*/, '')
    .replace(/[“”"「」『』]/g, ' ')
    .replace(/[*_~`#>|]+/g, ' ')
    .replace(/[—–]/g, ', ')
    .replace(/\.{3,}/g, '…')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s+([,.;:!?…])/g, '$1')
    .replace(
      /([.!?…])(?=[A-Za-zก-๙])/g,
      '$1 '
    )
    .replace(/\s+/g, ' ')
    .trim();

/* ---------------------------------------------------------
   ตัวละคร / เพศ / ผู้พูด
--------------------------------------------------------- */

const normalizeGender = (
  value?: string
): SpeechGender => {
  const text = (value || '')
    .trim()
    .toLowerCase();

  if (!text) {
    return 'neutral';
  }

  if (
    /(female|หญิง|ผู้หญิง|woman|girl|^f$)/i.test(
      text
    )
  ) {
    return 'female';
  }

  if (
    /(male|ชาย|ผู้ชาย|man|boy|^m$)/i.test(
      text
    )
  ) {
    return 'male';
  }

  return 'neutral';
};

const normalizeName = (value: string) =>
  value.trim().toLowerCase().replace(/\s+/g, '');

const findCharacter = (
  name: string,
  characters: SpeechCharacter[]
): SpeechCharacter | undefined => {
  const target = normalizeName(name);

  if (!target) {
    return undefined;
  }

  const exact = characters.find(
    (character) =>
      normalizeName(character.name) === target
  );

  if (exact) {
    return exact;
  }

  return characters.find((character) => {
    const candidate = normalizeName(
      character.name
    );

    return (
      candidate.length > 1 &&
      (candidate.includes(target) ||
        target.includes(candidate))
    );
  });
};

const resolveSpeakerGender = (
  name: string | undefined,
  paragraph: SpeechParagraph,
  characters: SpeechCharacter[]
): SpeechGender => {
  if (paragraph.gender) {
    return normalizeGender(paragraph.gender);
  }

  const matched = name
    ? findCharacter(name, characters)
    : undefined;

  return normalizeGender(matched?.gender);
};

interface SpeakerResult {
  text: string;
  name?: string;
  gender: SpeechGender;
}

const stripSpeakerLabel = (
  text: string,
  name: string
) => {
  const escaped = name.replace(
    /[.*+?^${}()|[\]\\]/g,
    '\\$&'
  );

  return text
    .replace(
      new RegExp(
        `^\\s*${escaped}\\s*[:：]\\s*`,
        'iu'
      ),
      ''
    )
    .trim();
};

const detectSpeaker = (
  rawText: string,
  paragraph: SpeechParagraph,
  characters: SpeechCharacter[]
): SpeakerResult => {
  const text = rawText.trim();
  const explicitName =
    paragraph.character?.trim();

  if (explicitName) {
    return {
      text: stripSpeakerLabel(text, explicitName),
      name: explicitName,
      gender: resolveSpeakerGender(
        explicitName,
        paragraph,
        characters
      ),
    };
  }

  const paragraphGender = paragraph.gender
    ? normalizeGender(paragraph.gender)
    : undefined;

  /* รูปแบบ: ชื่อ: "บทพูด" */

  const colonMatch = text.match(
    /^([^:：\n]{1,32})\s*[:：]\s*([\s\S]+)$/
  );

  if (colonMatch) {
    const candidate = colonMatch[1].trim();
    const rest = colonMatch[2].trim();
    const matched = findCharacter(
      candidate,
      characters
    );
    const looksLikeDialogue =
      /^["“「『]/.test(rest);

    if (
      matched ||
      (looksLikeDialogue &&
        !/\d/.test(candidate))
    ) {
      const name = matched?.name ?? candidate;

      return {
        text: rest,
        name,
        gender:
          paragraphGender ??
          normalizeGender(matched?.gender),
      };
    }
  }

  /* รูปแบบ: "บทพูด" ชื่อกล่าว */

  const trailingMatch = text.match(
    new RegExp(
      `^(["“「『][\\s\\S]*?["”」』])\\s*([^\\s,.;!?]{1,32})\\s*(?:${SPEECH_VERB_PATTERN})`,
      'u'
    )
  );

  if (trailingMatch) {
    const name = trailingMatch[2].trim();
    const matched = findCharacter(
      name,
      characters
    );

    return {
      text: trailingMatch[1].trim(),
      name: matched?.name ?? name,
      gender:
        paragraphGender ??
        normalizeGender(matched?.gender),
    };
  }

  /* รูปแบบ: "บทพูด" ชื่อ (ไม่มีคำกริยา) */

  const quoteThenName = text.match(
    /^(["“「『][\s\S]*?["”」』])\s*([^\s,.;!?]{1,32})\s*$/u
  );

  if (quoteThenName) {
    const name = quoteThenName[2].trim();
    const matched = findCharacter(
      name,
      characters
    );

    if (matched) {
      return {
        text: quoteThenName[1].trim(),
        name: matched.name,
        gender:
          paragraphGender ??
          normalizeGender(matched.gender),
      };
    }
  }

  /* รูปแบบ: ชื่อกล่าว "บทพูด" */

  const leadingMatch = text.match(
    new RegExp(
      `^([^\\s,.;!?]{1,32})\\s*(?:${SPEECH_VERB_PATTERN})(?:ว่า)?\\s*[:：]?\\s*([\\s\\S]+)$`,
      'u'
    )
  );

  if (leadingMatch) {
    const name = leadingMatch[1].trim();
    const matched = findCharacter(
      name,
      characters
    );

    if (matched) {
      return {
        text: leadingMatch[2].trim(),
        name: matched.name,
        gender:
          paragraphGender ??
          normalizeGender(matched.gender),
      };
    }
  }

  return {
    text,
    name: undefined,
    gender: paragraphGender ?? 'neutral',
  };
};

const getSpeakerPitchOffset = (
  name?: string
) => {
  if (!name) {
    return 0;
  }

  let hash = 0;

  for (
    let index = 0;
    index < name.length;
    index += 1
  ) {
    hash =
      (hash * 31 + name.charCodeAt(index)) >>>
      0;
  }

  // ความต่างเล็กน้อยระดับ -0.03 ถึง +0.03
  return ((hash % 7) - 3) / 100;
};

const getChunkPitch = (
  kind: SpeechParagraphType,
  gender: SpeechGender
) => {
  if (kind === 'thought') {
    if (gender === 'male') {
      return 0.92;
    }

    if (gender === 'female') {
      return 1.06;
    }

    return 0.96;
  }

  if (kind === 'dialogue') {
    if (gender === 'male') {
      return 0.88;
    }

    if (gender === 'female') {
      return 1.1;
    }
  }

  return 1;
};

/* ---------------------------------------------------------
   แบ่งประโยคและท่อนเสียง
--------------------------------------------------------- */

const SENTENCE_GUARD = '\u0001';

const splitIntoSentences = (
  text: string
): string[] => {
  // กันไม่ให้จุดในทศนิยมหรือคำย่อถูกมองเป็นจุดจบประโยค
  const guarded = text
    .replace(
      /(\d)\.(\d)/g,
      `$1${SENTENCE_GUARD}$2`
    )
    .replace(
      /\b(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|etc)\./gi,
      `$1${SENTENCE_GUARD}`
    );

  const parts = guarded
    .replace(
      /([.!?。！？…]+)/g,
      '$1\u0000'
    )
    .split('\u0000')
    .map((part) =>
      part
        .trim()
        .split(SENTENCE_GUARD)
        .join('.')
    )
    .filter(Boolean);

  return parts.length ? parts : [text];
};

const createThaiWordSegmenter = () => {
  if (
    typeof Intl === 'undefined' ||
    !('Segmenter' in Intl)
  ) {
    return null;
  }

  try {
    return new Intl.Segmenter('th', {
      granularity: 'word',
    });
  } catch {
    return null;
  }
};

const thaiWordSegmenter =
  createThaiWordSegmenter();

const adjustThaiCut = (
  text: string,
  cut: number
) => {
  if (thaiWordSegmenter) {
    let best = 0;

    for (const segment of thaiWordSegmenter.segment(
      text
    )) {
      const end =
        segment.index + segment.segment.length;

      if (end > cut) {
        break;
      }

      best = end;
    }

    if (best > 0) {
      return best;
    }
  }

  let index = Math.min(cut, text.length);

  while (index > 1) {
    const current = text[index];
    const previous = text[index - 1];

    if (
      THAI_COMBINING_MARK.test(current) ||
      THAI_LEADING_VOWEL.test(previous)
    ) {
      index -= 1;
      continue;
    }

    break;
  }

  return Math.max(1, index);
};

const findBreakPoint = (
  text: string,
  maxLength: number
) => {
  const limit = Math.min(
    maxLength,
    text.length - 1
  );
  const floor = Math.floor(maxLength * 0.5);

  for (
    let index = limit;
    index > floor;
    index -= 1
  ) {
    const char = text[index];

    if (char === ' ') {
      return index;
    }

    if (/[,;:—–]/.test(char)) {
      return index + 1;
    }
  }

  return adjustThaiCut(text, maxLength);
};

const splitLongText = (
  text: string,
  maxLength: number
): string[] => {
  const result: string[] = [];

  let rest = text.trim();

  while (rest.length > maxLength) {
    const cut = findBreakPoint(
      rest,
      maxLength
    );
    const piece = rest.slice(0, cut).trim();

    if (!piece) {
      break;
    }

    result.push(piece);
    rest = rest.slice(cut).trim();
  }

  if (rest) {
    result.push(rest);
  }

  return result;
};

const getPauseAfter = (
  text: string,
  isParagraphEnd: boolean,
  isSentenceEnd: boolean
) => {
  if (isParagraphEnd) {
    return PARAGRAPH_PAUSE_MS;
  }

  if (!isSentenceEnd) {
    return /[,;:—–]$/.test(text)
      ? CLAUSE_PAUSE_MS
      : MID_SENTENCE_PAUSE_MS;
  }

  if (/[…]$/.test(text)) {
    return ELLIPSIS_PAUSE_MS;
  }

  if (/[!?！？]$/.test(text)) {
    return EXCLAIM_PAUSE_MS;
  }

  if (/[.]$/.test(text)) {
    return SENTENCE_PAUSE_MS;
  }

  if (/[,;:—–]$/.test(text)) {
    return CLAUSE_PAUSE_MS;
  }

  return DEFAULT_PAUSE_MS;
};

/**
 * แบ่งเนื้อหาเป็นประโยคสมบูรณ์เพื่อให้เล่นเสียงต่อเนื่องได้
 * หลบข้อจำกัดของ Chrome ที่อาจตัดเสียงข้อความยาว
 * พร้อมกำหนดจังหวะหยุดและน้ำเสียงตามตัวละคร
 */
export const buildSpeechChunks = (
  paragraphs: SpeechParagraph[],
  characters: SpeechCharacter[] = []
): SpeechChunk[] => {
  const chunks: SpeechChunk[] = [];

  paragraphs.forEach(
    (paragraph, paragraphIndex) => {
      if (!paragraph.text?.trim()) {
        return;
      }

      const speaker = detectSpeaker(
        paragraph.text,
        paragraph,
        characters
      );

      const text = normalizeSpeechText(
        speaker.text
      );

      if (!text) {
        return;
      }

      const kind =
        paragraph.type ?? 'narration';

      let speakerGender = speaker.gender;
      let voiceName = speaker.name;

      // ความคิดที่ไม่ระบุตัวละคร ให้ใช้เสียงของตัวเอก
      if (
        speakerGender === 'neutral' &&
        kind === 'thought' &&
        !speaker.name
      ) {
        const player = characters.find(
          (character) =>
            /player|ผู้เล่น|protagonist|ตัวเอก/i.test(
              character.role || ''
            ) ||
            normalizeName(character.name) ===
              'player'
        );

        speakerGender = normalizeGender(
          player?.gender
        );
        voiceName = player?.name;
      }

      const pitch = clamp(
        getChunkPitch(kind, speakerGender) +
          getSpeakerPitchOffset(voiceName),
        0.7,
        1.3
      );
      const speakerKey = `${kind}:${
        speaker.name ?? 'narrator'
      }`;
      const sentences =
        splitIntoSentences(text);

      sentences.forEach(
        (sentence, sentenceIndex) => {
          const parts =
            sentence.length > MAX_CHUNK_LENGTH
              ? splitLongText(
                  sentence,
                  MAX_CHUNK_LENGTH
                )
              : [sentence];

          parts.forEach((part, partIndex) => {
            const isSentenceEnd =
              partIndex === parts.length - 1;
            const isParagraphEnd =
              sentenceIndex ===
                sentences.length - 1 &&
              isSentenceEnd;

            chunks.push({
              paragraphIndex,
              text: part,
              pauseAfterMs: getPauseAfter(
                part,
                isParagraphEnd,
                isSentenceEnd
              ),
              kind,
              speakerKey,
              gender: speakerGender,
              pitch,
              lang: detectLanguage(part),
            });
          });
        }
      );
    }
  );

  return chunks;
};

const readStoredSettings =
  (): StoredSpeechSettings => {
    if (typeof window === 'undefined') {
      return {};
    }

    try {
      const raw = window.localStorage.getItem(
        SPEECH_SETTINGS_KEY
      );

      if (!raw) {
        return {};
      }

      const parsed = JSON.parse(raw);

      if (!parsed || typeof parsed !== 'object') {
        return {};
      }

      return parsed as StoredSpeechSettings;
    } catch {
      return {};
    }
  };

/* =========================================================
   CLIENT SUPPORT (no setState needed in an effect)
========================================================= */

const subscribeToSpeechSupport = () => () => {};

const getSpeechSupportSnapshot = () =>
  typeof window !== 'undefined' &&
  'speechSynthesis' in window &&
  typeof window.SpeechSynthesisUtterance !==
    'undefined';

const getSpeechSupportServerSnapshot = () => false;

/* =========================================================
   HOOK
========================================================= */

export function useChapterSpeech({
  paragraphs,
  chapterKey,
  characters,
  onBeforePlay,
}: UseChapterSpeechOptions): ChapterSpeechController {
  const supported = useSyncExternalStore(
    subscribeToSpeechSupport,
    getSpeechSupportSnapshot,
    getSpeechSupportServerSnapshot
  );

  const [status, setStatus] =
    useState<SpeechStatus>('idle');

  const [activeParagraph, setActiveParagraph] =
    useState(-1);

  const [voices, setVoices] = useState<
    SpeechSynthesisVoice[]
  >([]);

  const [storedSettings] =
    useState<StoredSpeechSettings>(
      readStoredSettings
    );

  const [voiceURI, setVoiceURIState] =
    useState(() =>
      typeof storedSettings.voiceURI ===
      'string'
        ? storedSettings.voiceURI
        : ''
    );

  const [rate, setRateState] = useState(() =>
    typeof storedSettings.rate === 'number' &&
    Number.isFinite(storedSettings.rate)
      ? clamp(
          storedSettings.rate,
          MIN_RATE,
          MAX_RATE
        )
      : DEFAULT_RATE
  );

  const [autoScroll, setAutoScrollState] =
    useState(() =>
      typeof storedSettings.autoScroll ===
      'boolean'
        ? storedSettings.autoScroll
        : DEFAULT_AUTO_SCROLL
    );

  const [error, setError] = useState<
    string | null
  >(null);

  /* =========================
     DERIVED
  ========================= */

  const characterRoster = useMemo(
    () => characters ?? [],
    [characters]
  );

  const chunks = useMemo(
    () =>
      buildSpeechChunks(
        paragraphs,
        characterRoster
      ),
    [paragraphs, characterRoster]
  );

  const paragraphCount = useMemo(
    () =>
      paragraphs.filter((paragraph) =>
        paragraph.text?.trim()
      ).length,
    [paragraphs]
  );

  const language = useMemo(
    () =>
      detectLanguage(
        paragraphs
          .map((paragraph) => paragraph.text)
          .join(' ')
      ),
    [paragraphs]
  );

  /* =========================
     REFS
  ========================= */

  const chunksRef = useRef(chunks);
  const languageRef = useRef(language);
  const voicesRef = useRef<
    SpeechSynthesisVoice[]
  >([]);
  const voiceURIRef = useRef(voiceURI);
  const rateRef = useRef(rate);
  const autoScrollRef = useRef(autoScroll);

  const statusRef =
    useRef<SpeechStatus>('idle');

  const indexRef = useRef(0);
  const runIdRef = useRef(0);

  const utteranceRef =
    useRef<SpeechSynthesisUtterance | null>(
      null
    );

  const pendingTimerRef =
    useRef<number | null>(null);

  /** chunk ที่รอเล่นต่อ послеกดหยุดพักชั่วคราว */
  const pendingIndexRef =
    useRef<number | null>(null);

  const onBeforePlayRef = useRef(
    onBeforePlay
  );

  const speakChunkRef = useRef<
    (index: number, runId: number) => void
  >(() => {});

  /* =========================
     KEEP REFS IN SYNC
  ========================= */

  useEffect(() => {
    chunksRef.current = chunks;
  }, [chunks]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    voicesRef.current = voices;
  }, [voices]);

  useEffect(() => {
    voiceURIRef.current = voiceURI;
  }, [voiceURI]);

  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);

  useEffect(() => {
    autoScrollRef.current = autoScroll;
  }, [autoScroll]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    onBeforePlayRef.current = onBeforePlay;
  }, [onBeforePlay]);

  /* =========================
     PERSIST SETTINGS
  ========================= */

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SPEECH_SETTINGS_KEY,
        JSON.stringify({
          voiceURI,
          rate,
          autoScroll,
        })
      );
    } catch {
      // ไม่สามารถบันทึกได้ — ยังใช้งานในหน้านี้ได้
    }
  }, [voiceURI, rate, autoScroll]);

  /* =========================
     LOAD VOICES
  ========================= */

  useEffect(() => {
    if (!supported) {
      return;
    }

    const synth = window.speechSynthesis;

    let cancelled = false;

    const loadVoices = () => {
      if (cancelled) {
        return;
      }

      const loaded = synth
        .getVoices()
        .filter(
          (voice, index, all) =>
            all.findIndex(
              (item) =>
                item.voiceURI === voice.voiceURI
            ) === index
        )
        .sort(compareVoices);

      voicesRef.current = loaded;
      setVoices(loaded);
    };

    loadVoices();

    synth.addEventListener(
      'voiceschanged',
      loadVoices
    );

    const timers = [300, 1200, 3000].map(
      (delay) =>
        window.setTimeout(loadVoices, delay)
    );

    return () => {
      cancelled = true;

      synth.removeEventListener(
        'voiceschanged',
        loadVoices
      );

      timers.forEach((timer) =>
        window.clearTimeout(timer)
      );
    };
  }, [supported]);

  /* =========================
     TIMER HELPERS
  ========================= */

  const clearPendingTimer = useCallback(() => {
    if (pendingTimerRef.current !== null) {
      window.clearTimeout(
        pendingTimerRef.current
      );

      pendingTimerRef.current = null;
    }
  }, []);

  const resetPlayback = useCallback(() => {
    runIdRef.current += 1;
    clearPendingTimer();

    if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      window.speechSynthesis.cancel();
    }

    utteranceRef.current = null;
    indexRef.current = 0;
    pendingIndexRef.current = null;
    statusRef.current = 'idle';

    setActiveParagraph(-1);
    setStatus('idle');
  }, [clearPendingTimer]);

  /* =========================
     SPEAK ONE CHUNK
  ========================= */

  const speakChunk = useCallback(
    (index: number, runId: number) => {
      if (runId !== runIdRef.current) {
        return;
      }

      if (typeof window === 'undefined') {
        return;
      }

      const synth = window.speechSynthesis;
      const currentChunks = chunksRef.current;

      if (index >= currentChunks.length) {
        utteranceRef.current = null;
        indexRef.current = 0;
        pendingIndexRef.current = null;
        statusRef.current = 'idle';

        setActiveParagraph(-1);
        setStatus('idle');

        return;
      }

      const chunk = currentChunks[index];

      const utterance =
        new window.SpeechSynthesisUtterance(
          chunk.text
        );

      const currentLanguage =
        chunk.lang || languageRef.current;

      utterance.lang = currentLanguage;

      const voice = selectVoiceForGender(
        voicesRef.current,
        voiceURIRef.current,
        currentLanguage,
        chunk.gender
      );

      if (voice) {
        utterance.voice = voice;
      }

      utterance.rate = rateRef.current;
      utterance.pitch = chunk.pitch;
      utterance.volume =
        chunk.kind === 'thought' ? 0.92 : 1;

      utterance.onstart = () => {
        if (runId !== runIdRef.current) {
          return;
        }

        indexRef.current = index;

        setActiveParagraph(
          chunk.paragraphIndex
        );

        if (statusRef.current !== 'paused') {
          statusRef.current = 'playing';

          setStatus('playing');
        }
      };

      utterance.onend = () => {
        if (runId !== runIdRef.current) {
          return;
        }

        utteranceRef.current = null;

        const nextChunk =
          currentChunks[index + 1];

        if (!nextChunk) {
          speakChunkRef.current(
            index + 1,
            runId
          );

          return;
        }

        let delay = chunk.pauseAfterMs;

        if (
          nextChunk.paragraphIndex !==
          chunk.paragraphIndex
        ) {
          delay = Math.max(
            delay,
            PARAGRAPH_PAUSE_MS
          );
        }

        if (
          nextChunk.speakerKey !==
          chunk.speakerKey
        ) {
          delay = Math.max(
            delay,
            SPEAKER_CHANGE_PAUSE_MS
          );
        }

        if (
          nextChunk.kind === 'dialogue' &&
          chunk.kind !== 'dialogue'
        ) {
          delay = Math.max(
            delay,
            SPEAKER_CHANGE_PAUSE_MS
          );
        }

        // บทสนทนาสลับคู่สนทนากันควรกระชับกว่าการขึ้นย่อหน้าใหม่
        if (
          chunk.kind === 'dialogue' &&
          nextChunk.kind === 'dialogue'
        ) {
          delay = Math.min(
            delay,
            DIALOGUE_TURN_PAUSE_MS
          );
        }

        clearPendingTimer();

        pendingTimerRef.current =
          window.setTimeout(() => {
            pendingTimerRef.current = null;

            if (runId !== runIdRef.current) {
              return;
            }

            if (
              statusRef.current === 'paused'
            ) {
              pendingIndexRef.current =
                index + 1;

              return;
            }

            speakChunkRef.current(
              index + 1,
              runId
            );
          }, delay);
      };

      utterance.onerror = (event) => {
        if (runId !== runIdRef.current) {
          return;
        }

        utteranceRef.current = null;

        if (
          event.error === 'canceled' ||
          event.error === 'interrupted'
        ) {
          return;
        }

        setError(
          'ไม่สามารถเล่นเสียงได้ ลองเลือกเสียงอื่นหรือกดเริ่มอ่านอีกครั้ง'
        );

        indexRef.current = 0;
        statusRef.current = 'idle';

        setActiveParagraph(-1);
        setStatus('idle');
      };

      utteranceRef.current = utterance;

      synth.speak(utterance);
    },
    [clearPendingTimer]
  );

  useEffect(() => {
    speakChunkRef.current = speakChunk;
  }, [speakChunk]);

  /* =========================
     START / PAUSE / RESUME / STOP
  ========================= */

  const start = useCallback(() => {
    if (!supported) {
      setError(
        'เบราว์เซอร์นี้ไม่รองรับการอ่านออกเสียง'
      );

      return;
    }

    if (statusRef.current === 'playing') {
      return;
    }

    if (statusRef.current === 'paused') {
      const pendingIndex =
        pendingIndexRef.current;

      pendingIndexRef.current = null;

      if (pendingIndex !== null) {
        window.speechSynthesis.resume();

        statusRef.current = 'playing';

        setStatus('playing');

        speakChunkRef.current(
          pendingIndex,
          runIdRef.current
        );

        return;
      }

      window.speechSynthesis.resume();

      statusRef.current = 'playing';

      setStatus('playing');

      return;
    }

    if (!chunksRef.current.length) {
      return;
    }

    onBeforePlayRef.current?.();

    runIdRef.current += 1;

    const runId = runIdRef.current;

    clearPendingTimer();

    pendingIndexRef.current = null;
    statusRef.current = 'playing';

    setError(null);

    const synth = window.speechSynthesis;

    const hadSpeech =
      synth.speaking || synth.pending;

    if (hadSpeech) {
      synth.cancel();
    }

    indexRef.current = 0;

    setActiveParagraph(
      chunksRef.current[0].paragraphIndex
    );

    setStatus('playing');

    if (hadSpeech) {
      // ให้ Chrome เก็บกวาด utterance เดิมก่อนเริ่มใหม่
      pendingTimerRef.current =
        window.setTimeout(() => {
          pendingTimerRef.current = null;

          if (runId !== runIdRef.current) {
            return;
          }

          if (statusRef.current === 'paused') {
            pendingIndexRef.current = 0;

            return;
          }

          speakChunkRef.current(0, runId);
        }, 60);
    } else {
      speakChunkRef.current(0, runId);
    }
  }, [supported, clearPendingTimer]);

  const pause = useCallback(() => {
    if (
      statusRef.current !== 'playing' ||
      typeof window === 'undefined'
    ) {
      return;
    }

    statusRef.current = 'paused';

    window.speechSynthesis.pause();

    setStatus('paused');
  }, []);

  const resume = useCallback(() => {
    if (
      statusRef.current !== 'paused' ||
      typeof window === 'undefined'
    ) {
      return;
    }

    const pendingIndex =
      pendingIndexRef.current;

    pendingIndexRef.current = null;

    if (pendingIndex !== null) {
      window.speechSynthesis.resume();

      statusRef.current = 'playing';

      setStatus('playing');

      speakChunkRef.current(
        pendingIndex,
        runIdRef.current
      );

      return;
    }

    window.speechSynthesis.resume();

    statusRef.current = 'playing';

    setStatus('playing');
  }, []);

  const stop = useCallback(() => {
    resetPlayback();
    setError(null);
  }, [resetPlayback]);

  const toggle = useCallback(() => {
    if (statusRef.current === 'playing') {
      pause();

      return;
    }

    if (statusRef.current === 'paused') {
      resume();

      return;
    }

    start();
  }, [pause, resume, start]);

  /* =========================
     APPLY VOICE / RATE CHANGES
  ========================= */

  const restartCurrentChunk = useCallback(() => {
    if (
      typeof window === 'undefined' ||
      statusRef.current !== 'playing'
    ) {
      return;
    }

    const index = indexRef.current;

    runIdRef.current += 1;

    const runId = runIdRef.current;

    clearPendingTimer();

    pendingIndexRef.current = null;

    const synth = window.speechSynthesis;

    synth.cancel();

    utteranceRef.current = null;

    pendingTimerRef.current =
      window.setTimeout(() => {
        pendingTimerRef.current = null;

        if (runId !== runIdRef.current) {
          return;
        }

        if (statusRef.current === 'paused') {
          pendingIndexRef.current = index;

          return;
        }

        speakChunkRef.current(index, runId);
      }, 80);
  }, [clearPendingTimer]);

  const setRate = useCallback(
    (nextRate: number) => {
      const clamped = clamp(
        Number(nextRate.toFixed(2)),
        MIN_RATE,
        MAX_RATE
      );

      rateRef.current = clamped;
      setRateState(clamped);

      restartCurrentChunk();
    },
    [restartCurrentChunk]
  );

  const setVoiceURI = useCallback(
    (nextVoiceURI: string) => {
      voiceURIRef.current = nextVoiceURI;
      setVoiceURIState(nextVoiceURI);

      restartCurrentChunk();
    },
    [restartCurrentChunk]
  );

  const setAutoScroll = useCallback(
    (nextAutoScroll: boolean) => {
      autoScrollRef.current = nextAutoScroll;
      setAutoScrollState(nextAutoScroll);
    },
    []
  );

  /* =========================
     CHAPTER CHANGE
  ========================= */

  useEffect(() => {
    // ตัดเสียงบทเดิมทันที
    runIdRef.current += 1;
    clearPendingTimer();

    if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      window.speechSynthesis.cancel();
    }

    utteranceRef.current = null;
    indexRef.current = 0;
    pendingIndexRef.current = null;
    statusRef.current = 'idle';

    // Reset state หลังจบรอบ render ปัจจุบัน
    const timer = window.setTimeout(() => {
      setActiveParagraph(-1);
      setStatus('idle');
      setError(null);
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [chapterKey, clearPendingTimer]);

  /* =========================
     AUTO SCROLL
  ========================= */

  useEffect(() => {
    if (
      !autoScroll ||
      status !== 'playing' ||
      activeParagraph < 0
    ) {
      return;
    }

    const element =
      document.querySelector<HTMLElement>(
        `[data-speech-paragraph="${activeParagraph}"]`
      );

    if (!element) {
      return;
    }

    const rect = element.getBoundingClientRect();

    const topLimit = 140;
    const bottomLimit =
      window.innerHeight - 120;

    if (
      rect.top < topLimit ||
      rect.bottom > bottomLimit
    ) {
      element.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [
    activeParagraph,
    autoScroll,
    status,
  ]);

  /* =========================
     CLEANUP
  ========================= */

  useEffect(() => {
    return () => {
      runIdRef.current += 1;

      if (pendingTimerRef.current !== null) {
        window.clearTimeout(
          pendingTimerRef.current
        );

        pendingTimerRef.current = null;
      }

      if (
        typeof window !== 'undefined' &&
        'speechSynthesis' in window
      ) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  /* =========================
     RESULT
  ========================= */

  return {
    supported,
    status,
    isPlaying: status === 'playing',
    isPaused: status === 'paused',
    activeParagraph,
    paragraphCount,
    chunkCount: chunks.length,
    voices,
    voiceURI,
    rate,
    autoScroll,
    error,
    setVoiceURI,
    setRate,
    setAutoScroll,
    start,
    pause,
    resume,
    stop,
    toggle,
  };
}

export default useChapterSpeech;
