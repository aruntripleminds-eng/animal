import { AppLanguage } from '../types/animal';
import { LANGUAGE_LABELS } from '../data/animalsData';

/**
 * Strict 1-to-1 animal audio mapping.
 * Every animal ID maps exclusively to its own dedicated audio recording.
 * Never falls back to another animal's sound or a shared generic sound.
 */
export const ANIMAL_AUDIO_URLS: Record<string, string> = {
  // Wild Animals
  lion: '/assets/audio/lion.mp3',
  elephant: '/assets/audio/elephant.mp3',
  'red-panda': '/assets/audio/red-panda.mp3',
  tiger: '/assets/audio/tiger.mp3',
  giraffe: '/assets/audio/giraffe.mp3',
  zebra: '/assets/audio/zebra.mp3',
  cheetah: '/assets/audio/cheetah.mp3',
  panda: '/assets/audio/panda.mp3',

  // Pet Animals
  dog: '/assets/audio/dog.mp3',
  cat: '/assets/audio/cat.mp3',
  rabbit: '/assets/audio/rabbit.mp3',
  hamster: '/assets/audio/hamster.mp3',
  goldfish: '/assets/audio/goldfish.mp3',
  'guinea-pig': '/assets/audio/guinea-pig.mp3',
  hedgehog: '/assets/audio/hedgehog.mp3',
  chinchilla: '/assets/audio/chinchilla.mp3',

  // Farm Animals
  cow: '/assets/audio/cow.mp3',
  horse: '/assets/audio/horse.mp3',
  sheep: '/assets/audio/sheep.mp3',
  pig: '/assets/audio/pig.mp3',
  chicken: '/assets/audio/chicken.mp3',
  duck: '/assets/audio/duck.mp3',
  goat: '/assets/audio/goat.mp3',
  donkey: '/assets/audio/donkey.mp3',

  // Aquatic Animals
  dolphin: '/assets/audio/dolphin.mp3',
  'blue-whale': '/assets/audio/blue-whale.mp3',
  octopus: '/assets/audio/octopus.mp3',
  clownfish: '/assets/audio/clownfish.mp3',
  'sea-turtle': '/assets/audio/sea-turtle.mp3',
  shark: '/assets/audio/shark.mp3',
  seahorse: '/assets/audio/seahorse.mp3',
  starfish: '/assets/audio/starfish.mp3',

  // Birds
  macaw: '/assets/audio/macaw.mp3',
  penguin: '/assets/audio/penguin.mp3',
  owl: '/assets/audio/owl.mp3',
  eagle: '/assets/audio/eagle.mp3',
  flamingo: '/assets/audio/flamingo.mp3',
  peacock: '/assets/audio/peacock.mp3',
  toucan: '/assets/audio/toucan.mp3',
  swan: '/assets/audio/swan.mp3',

  // Insects
  butterfly: '/assets/audio/butterfly.mp3',
  honeybee: '/assets/audio/honeybee.mp3',
  ladybug: '/assets/audio/ladybug.mp3',
  dragonfly: '/assets/audio/dragonfly.mp3',
  ant: '/assets/audio/ant.mp3',
  grasshopper: '/assets/audio/grasshopper.mp3',
  'praying-mantis': '/assets/audio/praying-mantis.mp3',
  firefly: '/assets/audio/firefly.mp3',

  // Reptiles
  chameleon: '/assets/audio/chameleon.mp3',
  gecko: '/assets/audio/gecko.mp3',
  tortoise: '/assets/audio/tortoise.mp3',
  crocodile: '/assets/audio/crocodile.mp3',
  iguana: '/assets/audio/iguana.mp3',
  'bearded-dragon': '/assets/audio/bearded-dragon.mp3',
  'corn-snake': '/assets/audio/corn-snake.mp3',
  'komodo-dragon': '/assets/audio/komodo-dragon.mp3',
};

let activeAudio: HTMLAudioElement | null = null;
let activePlayId = 0;

export function stopAnimalAudio(): void {
  activePlayId += 1;
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
      activeAudio.src = '';
    } catch {
      // Ignore cleanup errors
    }
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speech cleanup errors
    }
  }
}

export function playAnimalSoundById(
  animalId: string,
  onEnded?: () => void
): boolean {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') {
    return false;
  }
  const src = ANIMAL_AUDIO_URLS[animalId];
  if (!src) {
    return false;
  }

  const playId = ++activePlayId;
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore pause errors
    }
    activeAudio = null;
  }

  const audio = new Audio(src);
  audio.preload = 'auto';
  audio.volume = 1.0;
  activeAudio = audio;

  const finish = () => {
    if (playId !== activePlayId) return;
    if (activeAudio === audio) {
      activeAudio = null;
    }
    onEnded?.();
  };

  audio.addEventListener('ended', finish, { once: true });
  audio.addEventListener('error', finish, { once: true });

  audio.play().catch(() => {
    finish();
  });
  return true;
}

export function speakText(text: string, language: AppLanguage): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANGUAGE_LABELS[language].speechCode;
    utterance.rate = 0.92;
    utterance.pitch = 1.05;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors in restricted environments
  }
}

export function triggerAnimalAudio(
  animalId: string,
  name: string,
  options: {
    globalMuted: boolean;
    namePronunciation: boolean;
    animalSounds: boolean;
    language: AppLanguage;
  }
): void {
  stopAnimalAudio();
  if (options.globalMuted) return;

  if (options.animalSounds) {
    const started = playAnimalSoundById(animalId, () => {
      if (options.namePronunciation) {
        speakText(name, options.language);
      }
    });
    if (!started && options.namePronunciation) {
      speakText(name, options.language);
    }
    return;
  }

  if (options.namePronunciation) {
    speakText(name, options.language);
  }
}
