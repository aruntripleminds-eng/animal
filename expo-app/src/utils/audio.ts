import { Audio, AVPlaybackStatus } from 'expo-av';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import { AppLanguage, SoundEffectType } from '../types/animal';
import { LANGUAGE_LABELS } from '../data/animalsData';

const SOUND_FREQ_PROFILE: Record<SoundEffectType, { startHz: number; endHz: number; durationMs: number }> = {
  roar: { startHz: 140, endHz: 65, durationMs: 520 },
  trumpet: { startHz: 320, endHz: 580, durationMs: 460 },
  bark: { startHz: 360, endHz: 180, durationMs: 220 },
  meow: { startHz: 540, endHz: 780, durationMs: 420 },
  moo: { startHz: 145, endHz: 118, durationMs: 620 },
  neigh: { startHz: 520, endHz: 840, durationMs: 450 },
  baa: { startHz: 260, endHz: 215, durationMs: 360 },
  oink: { startHz: 210, endHz: 145, durationMs: 240 },
  cluck: { startHz: 620, endHz: 360, durationMs: 210 },
  dolphin: { startHz: 1300, endHz: 2050, durationMs: 340 },
  whale: { startHz: 180, endHz: 112, durationMs: 640 },
  splash: { startHz: 440, endHz: 860, durationMs: 280 },
  squawk: { startHz: 780, endHz: 520, durationMs: 320 },
  hoot: { startHz: 440, endHz: 365, durationMs: 480 },
  chirp: { startHz: 1120, endHz: 1750, durationMs: 260 },
  buzz: { startHz: 215, endHz: 245, durationMs: 400 },
  hiss: { startHz: 880, endHz: 420, durationMs: 260 },
  chameleon: { startHz: 760, endHz: 460, durationMs: 260 },
  ribbit: { startHz: 270, endHz: 490, durationMs: 240 },
  squeak: { startHz: 980, endHz: 1480, durationMs: 240 },
};

function encodeBase64(bytes: Uint8Array): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triple = (a << 16) | (b << 8) | c;
    result += chars[(triple >> 18) & 63];
    result += chars[(triple >> 12) & 63];
    result += i + 1 < bytes.length ? chars[(triple >> 6) & 63] : '=';
    result += i + 2 < bytes.length ? chars[triple & 63] : '=';
  }
  return result;
}

function buildWavDataUri(startHz: number, endHz: number, durationMs: number): string {
  const sampleRate = 16000;
  const numSamples = Math.floor((sampleRate * durationMs) / 1000);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let phase = 0;
  for (let i = 0; i < numSamples; i++) {
    const t = i / numSamples;
    const freq = startHz + (endHz - startHz) * t;
    phase += (2 * Math.PI * freq) / sampleRate;
    const envelope = Math.sin(Math.PI * t);
    const sample = Math.sin(phase) * 0.45 * envelope;
    view.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, sample * 32767)), true);
  }

  return `data:audio/wav;base64,${encodeBase64(new Uint8Array(buffer))}`;
}

export async function playAnimalSoundNative(soundType: SoundEffectType): Promise<void> {
  try {
    const profile = SOUND_FREQ_PROFILE[soundType] ?? SOUND_FREQ_PROFILE.chirp;
    const uri = buildWavDataUri(profile.startHz, profile.endHz, profile.durationMs);
    const { sound } = await Audio.Sound.createAsync({ uri }, { shouldPlay: true });
    sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
      if (status.isLoaded && status.didJustFinish) {
        sound.unloadAsync().catch(() => {});
      }
    });
  } catch {
    // Gracefully ignore audio errors on headless environments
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
  name: string,
  soundType: SoundEffectType,
  options: {
    globalMuted: boolean;
    namePronunciation: boolean;
    animalSounds: boolean;
    language: AppLanguage;
  }
): Promise<void> {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  if (options.globalMuted) return;

  if (options.animalSounds) {
    await playAnimalSoundNative(soundType);
  }

  if (options.namePronunciation) {
    setTimeout(() => {
      speakTextNative(name, options.language);
    }, options.animalSounds ? 320 : 0);
  }
}
