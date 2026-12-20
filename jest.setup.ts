jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('@shopify/react-native-skia', () => {
  const Stub = () => null;
  return new Proxy(
    { __esModule: true },
    { get: (target: any, prop: string) => (prop in target ? target[prop] : Stub) },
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
