'use client';

/* =========================================================
   GonnaTales — LO-FI BACKGROUND MUSIC
   A small procedural lo-fi loop built with the Web Audio
   API. No audio files are needed, so it can loop forever
   and stays lightweight.
========================================================= */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

export const MUSIC_STORAGE_KEY =
  'gonnatales-music-v1';

export const DEFAULT_MUSIC_VOLUME = 0.35;

/* =========================================================
   MUSICAL SETUP
   70 BPM, four chords, two bars each.
========================================================= */

const BPM = 70;
const STEP_DURATION = 60 / BPM / 4;

const STEPS_PER_BAR = 16;
const BARS = 8;
const TOTAL_STEPS = STEPS_PER_BAR * BARS;

const midiToFreq = (midi: number) =>
  440 * Math.pow(2, (midi - 69) / 12);

/* Am9 · Fmaj7 · Cmaj7 · G6 */
const CHORDS: number[][] = [
  [57, 60, 64, 67, 71],
  [53, 57, 60, 64],
  [48, 52, 55, 59],
  [55, 59, 62, 64],
];

const BASS: number[] = [45, 41, 36, 43];

/* A minor pentatonic melody, two bars long. */
const MELODY: Array<number | null> = [
  76, null, null, 72, null, 74, null, null,
  69, null, null, null, 72, null, 74, null,
  76, null, 79, null, 76, null, 74, null,
  72, null, null, 69, null, null, null, null,
];

/* =========================================================
   TYPES
========================================================= */

interface MusicPrefs {
  enabled: boolean;
  volume: number;
}

interface MusicContextValue {
  /** ผู้ใช้เปิดเพลงไว้หรือไม่ */
  enabled: boolean;

  /** 0 – 1 */
  volume: number;

  /** กำลังเล่นเสียงอยู่จริงหรือไม่ */
  isPlaying: boolean;

  /** เปิดเพลงไว้ แต่ยังรอผู้ใช้แตะหน้าเว็บก่อน */
  needsGesture: boolean;

  isReady: boolean;

  toggle: () => void;

  setEnabled: (enabled: boolean) => void;

  setVolume: (volume: number) => void;
}

const MusicContext =
  createContext<MusicContextValue | null>(
    null
  );

/* =========================================================
   ENGINE
========================================================= */

interface MusicEngine {
  ctx: AudioContext;
  master: GainNode;
  melodyBus: GainNode;
  noise: AudioBuffer;
}

const gainFor = (volume: number) =>
  Math.pow(Math.max(0, Math.min(1, volume)), 1.35) *
  0.9;

const clamp = (
  value: number,
  min: number,
  max: number
) =>
  Math.min(
    max,
    Math.max(min, value)
  );

/* =========================
   Instruments
========================= */

const schedulePad = (
  ctx: AudioContext,
  out: AudioNode,
  midi: number,
  time: number,
  duration: number
) => {
  const freq = midiToFreq(midi);

  const filter =
    ctx.createBiquadFilter();

  filter.type = 'lowpass';
  filter.Q.value = 0.3;

  filter.frequency.setValueAtTime(
    1500,
    time
  );

  filter.frequency.linearRampToValueAtTime(
    900,
    time + duration
  );

  const gain = ctx.createGain();

  gain.gain.setValueAtTime(
    0.0001,
    time
  );

  gain.gain.linearRampToValueAtTime(
    0.05,
    time + 1.1
  );

  gain.gain.setValueAtTime(
    0.05,
    time + duration - 1.4
  );

  gain.gain.linearRampToValueAtTime(
    0.0001,
    time + duration
  );

  const oscA = ctx.createOscillator();

  oscA.type = 'triangle';
  oscA.frequency.value = freq;
  oscA.detune.value = -4;

  const oscB = ctx.createOscillator();

  oscB.type = 'sine';
  oscB.frequency.value = freq * 2.003;

  const shimmer = ctx.createGain();

  shimmer.gain.value = 0.3;

  oscA.connect(filter);
  oscB.connect(shimmer);
  shimmer.connect(filter);

  filter.connect(gain);
  gain.connect(out);

  oscA.start(time);
  oscB.start(time);

  oscA.stop(time + duration + 0.2);
  oscB.stop(time + duration + 0.2);
};

const scheduleBass = (
  ctx: AudioContext,
  out: AudioNode,
  midi: number,
  time: number
) => {
  const osc = ctx.createOscillator();

  osc.type = 'sine';
  osc.frequency.value = midiToFreq(midi);

  const gain = ctx.createGain();

  gain.gain.setValueAtTime(
    0.0001,
    time
  );

  gain.gain.exponentialRampToValueAtTime(
    0.15,
    time + 0.02
  );

  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    time + 1.5
  );

  osc.connect(gain);
  gain.connect(out);

  osc.start(time);
  osc.stop(time + 1.6);
};

const scheduleMelody = (
  ctx: AudioContext,
  out: AudioNode,
  midi: number,
  time: number
) => {
  const osc = ctx.createOscillator();

  osc.type = 'triangle';
  osc.frequency.value = midiToFreq(midi);

  const filter = ctx.createBiquadFilter();

  filter.type = 'lowpass';
  filter.frequency.value = 2400;

  const gain = ctx.createGain();

  gain.gain.setValueAtTime(
    0.0001,
    time
  );

  gain.gain.exponentialRampToValueAtTime(
    0.05,
    time + 0.015
  );

  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    time + 1.05
  );

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(out);

  osc.start(time);
  osc.stop(time + 1.15);
};

const scheduleKick = (
  ctx: AudioContext,
  out: AudioNode,
  time: number
) => {
  const osc = ctx.createOscillator();

  osc.type = 'sine';

  osc.frequency.setValueAtTime(
    118,
    time
  );

  osc.frequency.exponentialRampToValueAtTime(
    44,
    time + 0.18
  );

  const gain = ctx.createGain();

  gain.gain.setValueAtTime(
    0.0001,
    time
  );

  gain.gain.exponentialRampToValueAtTime(
    0.24,
    time + 0.012
  );

  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    time + 0.4
  );

  osc.connect(gain);
  gain.connect(out);

  osc.start(time);
  osc.stop(time + 0.48);
};

const scheduleNoise = (
  ctx: AudioContext,
  out: AudioNode,
  buffer: AudioBuffer,
  time: number,
  options: {
    type: BiquadFilterType;
    frequency: number;
    q: number;
    gain: number;
    decay: number;
  }
) => {
  const source = ctx.createBufferSource();

  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();

  filter.type = options.type;
  filter.frequency.value = options.frequency;
  filter.Q.value = options.q;

  const gain = ctx.createGain();

  gain.gain.setValueAtTime(
    0.0001,
    time
  );

  gain.gain.exponentialRampToValueAtTime(
    options.gain,
    time + 0.005
  );

  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    time + options.decay
  );

  source.connect(filter);
  filter.connect(gain);
  gain.connect(out);

  source.start(time);
  source.stop(time + options.decay + 0.05);
};

/* =========================
   Step sequencer
========================= */

const scheduleStep = (
  engine: MusicEngine,
  step: number,
  time: number
) => {
  const {
    ctx,
    master,
    melodyBus,
    noise,
  } = engine;

  const bar = Math.floor(
    step / STEPS_PER_BAR
  );

  const inBar = step % STEPS_PER_BAR;

  const chordIndex =
    Math.floor(bar / 2) % CHORDS.length;

  /* Pad — a new chord every two bars */
  if (inBar === 0 && bar % 2 === 0) {
    const duration =
      STEP_DURATION * STEPS_PER_BAR * 2;

    CHORDS[chordIndex].forEach((midi) => {
      schedulePad(
        ctx,
        master,
        midi,
        time,
        duration
      );
    });
  }

  /* Bass */
  if (inBar === 0 || inBar === 10) {
    scheduleBass(
      ctx,
      master,
      BASS[chordIndex],
      time
    );
  }

  /* Melody with dotted-eighth echo */
  const melodyNote =
    MELODY[step % MELODY.length];

  if (melodyNote !== null) {
    scheduleMelody(
      ctx,
      melodyBus,
      melodyNote,
      time
    );
  }

  /* Soft boom-bap */
  if (inBar === 0 || inBar === 10) {
    scheduleKick(ctx, master, time);
  }

  if (inBar === 4 || inBar === 12) {
    scheduleNoise(ctx, master, noise, time, {
      type: 'bandpass',
      frequency: 1800,
      q: 0.8,
      gain: 0.09,
      decay: 0.16,
    });
  }

  if (
    inBar === 2 ||
    inBar === 6 ||
    inBar === 10 ||
    inBar === 14
  ) {
    scheduleNoise(ctx, master, noise, time, {
      type: 'highpass',
      frequency: 7200,
      q: 0.6,
      gain: 0.026,
      decay: 0.055,
    });
  }
};

/* =========================================================
   PROVIDER
========================================================= */

export function MusicProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [enabled, setEnabledState] =
    useState(true);

  const [volume, setVolumeState] =
    useState(DEFAULT_MUSIC_VOLUME);

  const [isPlaying, setIsPlaying] =
    useState(false);

  const [needsGesture, setNeedsGesture] =
    useState(false);

  const [isReady, setIsReady] =
    useState(false);

  const engineRef =
    useRef<MusicEngine | null>(null);

  const timerRef =
    useRef<number | null>(null);

  const suspendTimerRef =
    useRef<number | null>(null);

  const nextTimeRef = useRef(0);

  const stepRef = useRef(0);

  const startedRef = useRef(false);

  const enabledRef = useRef(true);

  const volumeRef = useRef(
    DEFAULT_MUSIC_VOLUME
  );

  const persist = useCallback(
    (prefs: MusicPrefs) => {
      try {
        window.localStorage.setItem(
          MUSIC_STORAGE_KEY,
          JSON.stringify(prefs)
        );
      } catch {
        // localStorage อาจถูกปิด — ยังเล่นเพลงได้
      }
    },
    []
  );

  /* =========================
     Audio graph
  ========================= */

  const createEngine = useCallback(
    (): MusicEngine => {
      const AudioCtor =
        window.AudioContext ||
        (
          window as unknown as {
            webkitAudioContext?: typeof AudioContext;
          }
        ).webkitAudioContext;

      if (!AudioCtor) {
        throw new Error(
          'Web Audio API is not supported'
        );
      }

      const ctx = new AudioCtor();

      const master = ctx.createGain();

      master.gain.value = 0;

      const tone = ctx.createBiquadFilter();

      tone.type = 'lowpass';
      tone.frequency.value = 5200;
      tone.Q.value = 0.2;

      const compressor =
        ctx.createDynamicsCompressor();

      compressor.threshold.value = -22;
      compressor.knee.value = 24;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.008;
      compressor.release.value = 0.25;

      master.connect(tone);
      tone.connect(compressor);
      compressor.connect(
        ctx.destination
      );

      /* Melody bus + echo */
      const melodyBus = ctx.createGain();

      melodyBus.gain.value = 0.9;
      melodyBus.connect(master);

      const delay = ctx.createDelay(1);

      delay.delayTime.value =
        (60 / BPM) * 0.75;

      const feedback = ctx.createGain();

      feedback.gain.value = 0.26;

      const wet = ctx.createGain();

      wet.gain.value = 0.22;

      melodyBus.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      wet.connect(master);

      /* Shared noise buffer */
      const noise = ctx.createBuffer(
        1,
        Math.floor(ctx.sampleRate * 2),
        ctx.sampleRate
      );

      const data = noise.getChannelData(0);

      for (
        let i = 0;
        i < data.length;
        i += 1
      ) {
        data[i] = Math.random() * 2 - 1;
      }

      /* Very quiet tape hiss */
      const hiss =
        ctx.createBufferSource();

      hiss.buffer = noise;
      hiss.loop = true;

      const hissFilter =
        ctx.createBiquadFilter();

      hissFilter.type = 'lowpass';
      hissFilter.frequency.value = 900;

      const hissGain = ctx.createGain();

      hissGain.gain.value = 0.006;

      hiss.connect(hissFilter);
      hissFilter.connect(hissGain);
      hissGain.connect(master);

      hiss.start();

      return {
        ctx,
        master,
        melodyBus,
        noise,
      };
    },
    []
  );

  const startScheduler = useCallback(
    (engine: MusicEngine) => {
      if (timerRef.current !== null) {
        return;
      }

      const tick = () => {
        const { ctx } = engine;

        if (ctx.state !== 'running') {
          return;
        }

        if (
          nextTimeRef.current <
          ctx.currentTime
        ) {
          nextTimeRef.current =
            ctx.currentTime + 0.05;
        }

        while (
          nextTimeRef.current <
          ctx.currentTime + 0.35
        ) {
          scheduleStep(
            engine,
            stepRef.current,
            nextTimeRef.current
          );

          nextTimeRef.current +=
            STEP_DURATION;

          stepRef.current =
            (stepRef.current + 1) %
            TOTAL_STEPS;
        }
      };

      tick();

      timerRef.current =
        window.setInterval(tick, 90);
    },
    []
  );

  const stopPlayback = useCallback(() => {
    setIsPlaying(false);

    const engine = engineRef.current;

    if (!engine) {
      return;
    }

    const now = engine.ctx.currentTime;

    engine.master.gain.cancelScheduledValues(
      now
    );

    engine.master.gain.setValueAtTime(
      Math.max(
        engine.master.gain.value,
        0.0001
      ),
      now
    );

    engine.master.gain.linearRampToValueAtTime(
      0.0001,
      now + 0.4
    );

    if (suspendTimerRef.current !== null) {
      window.clearTimeout(
        suspendTimerRef.current
      );
    }

    suspendTimerRef.current =
      window.setTimeout(() => {
        suspendTimerRef.current = null;

        if (
          !enabledRef.current &&
          engineRef.current
        ) {
          void engineRef.current.ctx
            .suspend()
            .catch(() => {
              // ถูกปิดไปแล้ว
            });
        }
      }, 520);
  }, []);

  const startPlayback = useCallback(async () => {
    if (
      startedRef.current &&
      engineRef.current?.ctx.state ===
        'running'
    ) {
      return;
    }

    try {
      if (
        suspendTimerRef.current !== null
      ) {
        window.clearTimeout(
          suspendTimerRef.current
        );

        suspendTimerRef.current = null;
      }

      let engine = engineRef.current;

      if (!engine) {
        engine = createEngine();

        engineRef.current = engine;

        nextTimeRef.current =
          engine.ctx.currentTime + 0.15;
      }

      if (engine.ctx.state === 'suspended') {
        await engine.ctx.resume();
      }

      if (
        nextTimeRef.current <
        engine.ctx.currentTime
      ) {
        nextTimeRef.current =
          engine.ctx.currentTime + 0.08;
      }

      const now = engine.ctx.currentTime;

      engine.master.gain.cancelScheduledValues(
        now
      );

      engine.master.gain.setValueAtTime(
        Math.max(
          engine.master.gain.value,
          0.0001
        ),
        now
      );

      engine.master.gain.linearRampToValueAtTime(
        gainFor(volumeRef.current),
        now + 0.8
      );

      startScheduler(engine);

      startedRef.current = true;

      setNeedsGesture(false);
      setIsPlaying(true);

      engine.ctx.onstatechange = () => {
        const current = engineRef.current;

        setIsPlaying(
          current?.ctx.state === 'running' &&
            enabledRef.current
        );
      };
    } catch {
      startedRef.current = false;

      setNeedsGesture(true);
      setIsPlaying(false);
    }
  }, [createEngine, startScheduler]);

  /* =========================
     Load saved preferences
  ========================= */

  useEffect(() => {
    let stored: Partial<MusicPrefs> = {};

    try {
      const raw =
        window.localStorage.getItem(
          MUSIC_STORAGE_KEY
        );

      if (raw) {
        stored = JSON.parse(raw);
      }
    } catch {
      stored = {};
    }

    const nextEnabled =
      typeof stored.enabled === 'boolean'
        ? stored.enabled
        : true;

    const nextVolume =
      typeof stored.volume === 'number'
        ? clamp(stored.volume, 0, 1)
        : DEFAULT_MUSIC_VOLUME;

    enabledRef.current = nextEnabled;
    volumeRef.current = nextVolume;

    setEnabledState(nextEnabled);
    setVolumeState(nextVolume);
    setNeedsGesture(nextEnabled);
    setIsReady(true);
  }, []);

  /* =========================
     Autoplay unlock
     (browsers need one gesture)
  ========================= */

  useEffect(() => {
    if (!isReady || !enabled) {
      return;
    }

    if (startedRef.current) {
      return;
    }

    const unlock = () => {
      void startPlayback();
    };

    document.addEventListener(
      'pointerdown',
      unlock,
      { once: true }
    );

    document.addEventListener(
      'keydown',
      unlock,
      { once: true }
    );

    document.addEventListener(
      'touchstart',
      unlock,
      { once: true, passive: true }
    );

    return () => {
      document.removeEventListener(
        'pointerdown',
        unlock
      );

      document.removeEventListener(
        'keydown',
        unlock
      );

      document.removeEventListener(
        'touchstart',
        unlock
      );
    };
  }, [isReady, enabled, startPlayback]);

  /* =========================
     Controls
  ========================= */

  const setEnabled = useCallback(
    (next: boolean) => {
      enabledRef.current = next;

      setEnabledState(next);
      setNeedsGesture(next);

      persist({
        enabled: next,
        volume: volumeRef.current,
      });

      if (next) {
        void startPlayback();
      } else {
        stopPlayback();
      }
    },
    [persist, startPlayback, stopPlayback]
  );

  const toggle = useCallback(() => {
    setEnabled(!enabledRef.current);
  }, [setEnabled]);

  const setVolume = useCallback(
    (next: number) => {
      const clamped = clamp(next, 0, 1);

      volumeRef.current = clamped;

      setVolumeState(clamped);

      persist({
        enabled: enabledRef.current,
        volume: clamped,
      });

      const engine = engineRef.current;

      if (
        engine &&
        enabledRef.current &&
        engine.ctx.state === 'running'
      ) {
        const now = engine.ctx.currentTime;

        engine.master.gain.cancelScheduledValues(
          now
        );

        engine.master.gain.setValueAtTime(
          Math.max(
            engine.master.gain.value,
            0.0001
          ),
          now
        );

        engine.master.gain.linearRampToValueAtTime(
          gainFor(clamped),
          now + 0.12
        );
      }
    },
    [persist]
  );

  /* =========================
     Cleanup
  ========================= */

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(
          timerRef.current
        );
      }

      if (suspendTimerRef.current !== null) {
        window.clearTimeout(
          suspendTimerRef.current
        );
      }

      const engine = engineRef.current;

      if (engine) {
        void engine.ctx.close().catch(() => {
          // ถูกปิดไปแล้ว
        });
      }

      engineRef.current = null;
    };
  }, []);

  const value = useMemo<MusicContextValue>(
    () => ({
      enabled,
      volume,
      isPlaying,
      needsGesture,
      isReady,
      toggle,
      setEnabled,
      setVolume,
    }),
    [
      enabled,
      volume,
      isPlaying,
      needsGesture,
      isReady,
      toggle,
      setEnabled,
      setVolume,
    ]
  );

  return (
    <MusicContext.Provider value={value}>
      {children}
    </MusicContext.Provider>
  );
}

/* =========================================================
   HOOK
========================================================= */

export function useMusic(): MusicContextValue {
  const context = useContext(MusicContext);

  if (!context) {
    throw new Error(
      'useMusic must be used within <MusicProvider>'
    );
  }

  return context;
}

export default MusicProvider;
