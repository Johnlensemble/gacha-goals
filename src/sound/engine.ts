export type SoundName = 'rattle' | 'click' | 'landing';

/** The slice of an audio player the engine needs (expo-audio's AudioPlayer satisfies it). */
export interface Player {
  loop: boolean;
  volume: number;
  play(): void;
  pause(): void;
  seekTo(seconds: number): Promise<void> | void;
}

export type PlayerFactory = (name: SoundName) => Player;

const FADE_STEP_MS = 40;
const clamp01 = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));

/**
 * Small, fail-safe sound engine: a rattle loop for shaking (volume follows intensity, fades on
 * release) plus two one-shots. Every audio call is guarded so sound can never break the app.
 */
export function createSoundEngine(factory: PlayerFactory, opts: { fadeMs?: number } = {}) {
  const fadeMs = opts.fadeMs ?? 350;
  const players = new Map<SoundName, Player | null>();
  let enabled = true;
  let intensity = 0.5;
  let rattling = false;
  let fadeTimer: ReturnType<typeof setInterval> | null = null;

  const safe = (fn: () => void) => {
    try {
      fn();
    } catch {
      // audio problems are ignored on purpose
    }
  };

  const player = (name: SoundName): Player | null => {
    if (!players.has(name)) {
      let p: Player | null = null;
      safe(() => {
        p = factory(name);
      });
      players.set(name, p);
    }
    return players.get(name) ?? null;
  };

  const rattleVolume = () => 0.25 + 0.75 * clamp01(intensity);

  const cancelFade = () => {
    if (fadeTimer) clearInterval(fadeTimer);
    fadeTimer = null;
  };

  const silenceRattle = () => {
    cancelFade();
    if (rattling) {
      const p = player('rattle');
      if (p) {
        safe(() => {
          p.volume = 0;
          p.pause();
        });
      }
    }
    rattling = false;
  };

  const playOnce = (name: SoundName) => {
    if (!enabled) return;
    const p = player(name);
    if (!p) return;
    safe(() => {
      void Promise.resolve(p.seekTo(0)).catch(() => undefined);
      p.play();
    });
  };

  return {
    setEnabled(on: boolean) {
      enabled = on;
      if (!on) silenceRattle();
    },

    startRattle() {
      if (!enabled) return;
      cancelFade();
      const p = player('rattle');
      if (!p) return;
      safe(() => {
        p.volume = rattleVolume();
        if (!rattling) {
          p.loop = true;
          p.play();
          rattling = true;
        }
      });
    },

    setIntensity(i: number) {
      intensity = clamp01(i);
      if (!rattling || fadeTimer) return;
      const p = player('rattle');
      if (p) safe(() => (p.volume = rattleVolume()));
    },

    stopRattle() {
      const p = player('rattle');
      if (!rattling || !p || fadeTimer) return;
      const start = p.volume;
      const steps = Math.max(1, Math.round(fadeMs / FADE_STEP_MS));
      let n = 0;
      fadeTimer = setInterval(() => {
        n++;
        safe(() => {
          p.volume = clamp01(start * (1 - n / steps));
          if (n >= steps) {
            p.volume = 0;
            p.pause();
          }
        });
        if (n >= steps) {
          cancelFade();
          rattling = false;
        }
      }, FADE_STEP_MS);
    },

    playClick: () => playOnce('click'),
    playLanding: () => playOnce('landing'),
  };
}

export type SoundEngine = ReturnType<typeof createSoundEngine>;
