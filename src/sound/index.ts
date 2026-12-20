import { createAudioPlayer } from 'expo-audio';
import { createSoundEngine, Player, SoundName } from './engine';

const sources: Record<SoundName, number> = {
  rattle: require('../../assets/sounds/rattle.wav'),
  click: require('../../assets/sounds/click.wav'),
  landing: require('../../assets/sounds/landing.wav'),
};

/** The app's one sound engine. */
export const sound = createSoundEngine((name) => createAudioPlayer(sources[name]) as unknown as Player);
