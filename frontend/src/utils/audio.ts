import { Audio, AVPlaybackStatus } from 'expo-av';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import { AppLanguage } from '../types/animal';
import { LANGUAGE_LABELS } from '../data/animalsData';

/**
 * Strict 1-to-1 animal audio mapping.
 * Every animal ID maps exclusively to its own dedicated bundled MP3 file.
 * Never falls back to another animal's sound or a shared generic tone.
 */
export const ANIMAL_AUDIO_ASSETS: Record<string, number> = {
  // Wild Animals
  lion: require('../../assets/audio/lion.mp3'),
  elephant: require('../../assets/audio/elephant.mp3'),
  'red-panda': require('../../assets/audio/red-panda.mp3'),
  tiger: require('../../assets/audio/tiger.mp3'),
  giraffe: require('../../assets/audio/giraffe.mp3'),
  zebra: require('../../assets/audio/zebra.mp3'),
  cheetah: require('../../assets/audio/cheetah.mp3'),
  panda: require('../../assets/audio/panda.mp3'),

  // Pet Animals
  dog: require('../../assets/audio/dog.mp3'),
  cat: require('../../assets/audio/cat.mp3'),
  rabbit: require('../../assets/audio/rabbit.mp3'),
  hamster: require('../../assets/audio/hamster.mp3'),
  goldfish: require('../../assets/audio/goldfish.mp3'),
  'guinea-pig': require('../../assets/audio/guinea-pig.mp3'),
  hedgehog: require('../../assets/audio/hedgehog.mp3'),
  chinchilla: require('../../assets/audio/chinchilla.mp3'),

  // Farm Animals
  cow: require('../../assets/audio/cow.mp3'),
  horse: require('../../assets/audio/horse.mp3'),
  sheep: require('../../assets/audio/sheep.mp3'),
  pig: require('../../assets/audio/pig.mp3'),
  chicken: require('../../assets/audio/chicken.mp3'),
  duck: require('../../assets/audio/duck.mp3'),
  goat: require('../../assets/audio/goat.mp3'),
  donkey: require('../../assets/audio/donkey.mp3'),

  // Aquatic Animals
  dolphin: require('../../assets/audio/dolphin.mp3'),
  'blue-whale': require('../../assets/audio/blue-whale.mp3'),
  octopus: require('../../assets/audio/octopus.mp3'),
  clownfish: require('../../assets/audio/clownfish.mp3'),
  'sea-turtle': require('../../assets/audio/sea-turtle.mp3'),
  shark: require('../../assets/audio/shark.mp3'),
  seahorse: require('../../assets/audio/seahorse.mp3'),
  starfish: require('../../assets/audio/starfish.mp3'),

  // Birds
  macaw: require('../../assets/audio/macaw.mp3'),
  penguin: require('../../assets/audio/penguin.mp3'),
  owl: require('../../assets/audio/owl.mp3'),
  eagle: require('../../assets/audio/eagle.mp3'),
  flamingo: require('../../assets/audio/flamingo.mp3'),
  peacock: require('../../assets/audio/peacock.mp3'),
  toucan: require('../../assets/audio/toucan.mp3'),
  swan: require('../../assets/audio/swan.mp3'),

  // Insects
  butterfly: require('../../assets/audio/butterfly.mp3'),
  honeybee: require('../../assets/audio/honeybee.mp3'),
  ladybug: require('../../assets/audio/ladybug.mp3'),
  dragonfly: require('../../assets/audio/dragonfly.mp3'),
  ant: require('../../assets/audio/ant.mp3'),
  grasshopper: require('../../assets/audio/grasshopper.mp3'),
  'praying-mantis': require('../../assets/audio/praying-mantis.mp3'),
  firefly: require('../../assets/audio/firefly.mp3'),

  // Reptiles
  chameleon: require('../../assets/audio/chameleon.mp3'),
  gecko: require('../../assets/audio/gecko.mp3'),
  tortoise: require('../../assets/audio/tortoise.mp3'),
  crocodile: require('../../assets/audio/crocodile.mp3'),
  iguana: require('../../assets/audio/iguana.mp3'),
  'bearded-dragon': require('../../assets/audio/bearded-dragon.mp3'),
  'corn-snake': require('../../assets/audio/corn-snake.mp3'),
  'komodo-dragon': require('../../assets/audio/komodo-dragon.mp3'),
};

let activeSound: Audio.Sound | null = null;
let activePlayId = 0;

export async function stopAnimalAudioNative(): Promise<void> {
  activePlayId += 1;
  try {
    Speech.stop();
  } catch {
    // Ignore speech cleanup errors
  }
  if (activeSound) {
    const soundToUnload = activeSound;
    activeSound = null;
    try {
      await soundToUnload.stopAsync();
      await soundToUnload.unloadAsync();
    } catch {
      // Ignore audio cleanup errors
    }
  }
}

export async function playAnimalSoundByIdNative(
  animalId: string,
  onEnded?: () => void
): Promise<boolean> {
  const asset = ANIMAL_AUDIO_ASSETS[animalId];
  if (!asset) {
    return false;
  }

  const playId = ++activePlayId;
  if (activeSound) {
    const prev = activeSound;
    activeSound = null;
    prev.stopAsync().then(() => prev.unloadAsync()).catch(() => {});
  }

  try {
    const { sound } = await Audio.Sound.createAsync(asset, {
      shouldPlay: true,
      volume: 1.0,
    });
    if (playId !== activePlayId) {
      sound.unloadAsync().catch(() => {});
      return false;
    }
    activeSound = sound;
    sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
      if (status.isLoaded && status.didJustFinish) {
        if (activeSound === sound) {
          activeSound = null;
        }
        sound.unloadAsync().catch(() => {});
        if (playId === activePlayId) {
          onEnded?.();
        }
      }
    });
    return true;
  } catch {
    return false;
  }
}

export function speakTextNative(text: string, language: AppLanguage): void {
  try {
    Speech.stop();
    Speech.speak(text, {
      language: LANGUAGE_LABELS[language].speechCode,
      rate: 0.92,
      pitch: 1.05,
    });
  } catch {
    // Ignore speech errors
  }
}

export async function triggerAnimalAudioNative(
  animalId: string,
  name: string,
  options: {
    globalMuted: boolean;
    namePronunciation: boolean;
    animalSounds: boolean;
    language: AppLanguage;
  }
): Promise<void> {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  await stopAnimalAudioNative();
  if (options.globalMuted) return;

  if (options.animalSounds) {
    const started = await playAnimalSoundByIdNative(animalId, () => {
      if (options.namePronunciation) {
        speakTextNative(name, options.language);
      }
    });
    if (!started && options.namePronunciation) {
      speakTextNative(name, options.language);
    }
    return;
  }

  if (options.namePronunciation) {
    speakTextNative(name, options.language);
  }
}
