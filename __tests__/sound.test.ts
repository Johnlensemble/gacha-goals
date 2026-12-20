import { createSoundEngine, Player, SoundName } from '../src/sound/engine';

type FakePlayer = Player & { plays: number; pauses: number; seeks: number[]; log: number[] };

function fakeFactory(opts: { throwOnCreate?: boolean; throwOnPlay?: boolean } = {}) {
  const made: Record<string, FakePlayer> = {};
  const factory = (name: SoundName): Player => {
    if (opts.throwOnCreate) throw new Error('audio failed to load');
    const p: FakePlayer = {
      loop: false,
      volume: 1,
      plays: 0,
      pauses: 0,
      seeks: [],
      log: [],
      play() {
        if (opts.throwOnPlay) throw new Error('play failed');
        p.plays++;
      },
      pause() {
        p.pauses++;
      },
      seekTo(s: number) {
        p.seeks.push(s);
        return Promise.resolve();
      },
    };
    made[name] = p;
    return p;
  };
  return { factory, made };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('holding shake starts a looping rattle', () => {
  const { factory, made } = fakeFactory();
  const sound = createSoundEngine(factory);
  sound.startRattle();
  expect(made.rattle.loop).toBe(true);
  expect(made.rattle.plays).toBe(1);
  expect(made.rattle.volume).toBeGreaterThan(0);
  expect(made.rattle.volume).toBeLessThanOrEqual(1);
});

test('starting again while already rattling does not restart it', () => {
  const { factory, made } = fakeFactory();
  const sound = createSoundEngine(factory);
  sound.startRattle();
  sound.startRattle();
  expect(made.rattle.plays).toBe(1);
});

test('intensity raises the volume and stays within 0..1', () => {
  const { factory, made } = fakeFactory();
  const sound = createSoundEngine(factory);
  sound.startRattle();
  sound.setIntensity(0);
  const low = made.rattle.volume;
  sound.setIntensity(1);
  const high = made.rattle.volume;
  sound.setIntensity(5);
  expect(high).toBeGreaterThan(low);
  expect(made.rattle.volume).toBeLessThanOrEqual(1);
  sound.setIntensity(-3);
  expect(made.rattle.volume).toBeGreaterThanOrEqual(0);
});

test('releasing fades the rattle out, then pauses it', () => {
  const { factory, made } = fakeFactory();
  const sound = createSoundEngine(factory, { fadeMs: 400 });
  sound.startRattle();
  sound.setIntensity(1);
  const before = made.rattle.volume;
  sound.stopRattle();
  jest.advanceTimersByTime(200);
  expect(made.rattle.volume).toBeLessThan(before);
  expect(made.rattle.pauses).toBe(0);
  jest.advanceTimersByTime(300);
  expect(made.rattle.pauses).toBe(1);
  expect(made.rattle.volume).toBe(0);
});

test('shaking again during the fade cancels the pause', () => {
  const { factory, made } = fakeFactory();
  const sound = createSoundEngine(factory, { fadeMs: 400 });
  sound.startRattle();
  sound.stopRattle();
  jest.advanceTimersByTime(100);
  sound.startRattle();
  jest.advanceTimersByTime(1000);
  expect(made.rattle.pauses).toBe(0);
  expect(made.rattle.volume).toBeGreaterThan(0);
});

test('when sound is off nothing plays and muting mid-shake silences it', () => {
  const { factory, made } = fakeFactory();
  const sound = createSoundEngine(factory);
  sound.setEnabled(false);
  sound.startRattle();
  sound.playClick();
  sound.playLanding();
  expect(Object.keys(made)).toHaveLength(0);

  sound.setEnabled(true);
  sound.startRattle();
  sound.setEnabled(false);
  expect(made.rattle.pauses).toBe(1);
  sound.startRattle();
  expect(made.rattle.plays).toBe(1);
});

test('one-shot sounds rewind and play each time', () => {
  const { factory, made } = fakeFactory();
  const sound = createSoundEngine(factory);
  sound.playClick();
  sound.playClick();
  sound.playLanding();
  expect(made.click.plays).toBe(2);
  expect(made.click.seeks).toEqual([0, 0]);
  expect(made.landing.plays).toBe(1);
});

test('audio that fails to load never throws and the engine keeps working', () => {
  const { factory } = fakeFactory({ throwOnCreate: true });
  const sound = createSoundEngine(factory);
  expect(() => {
    sound.startRattle();
    sound.setIntensity(0.5);
    sound.stopRattle();
    sound.playClick();
    sound.playLanding();
    sound.setEnabled(false);
    sound.setEnabled(true);
  }).not.toThrow();
  jest.advanceTimersByTime(2000);
});

test('a player that throws on play never throws out of the engine', () => {
  const { factory } = fakeFactory({ throwOnPlay: true });
  const sound = createSoundEngine(factory);
  expect(() => {
    sound.startRattle();
    sound.stopRattle();
    sound.playClick();
  }).not.toThrow();
  jest.advanceTimersByTime(2000);
});
