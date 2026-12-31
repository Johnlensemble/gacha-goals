jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('@shopify/react-native-skia', () => {
  const Stub = () => null;
  // Path objects accept any chained call (addArc, moveTo, ...) and return themselves.
  const path: any = new Proxy(function () {}, {
    get: (_t, prop) => (prop === 'then' ? undefined : () => path),
    apply: () => path,
  });
  const Skia = { Path: { Make: () => path } };
  return new Proxy(
    { __esModule: true, Skia } as Record<string, unknown>,
    { get: (target, prop: string) => (prop in target ? target[prop] : Stub) },
  );
});

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

jest.mock('expo-audio', () => ({
  createAudioPlayer: () => ({
    loop: false,
    volume: 1,
    play() {},
    pause() {},
    seekTo: async () => {},
  }),
}));
