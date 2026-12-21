export type CategoryId =
  | 'wild'
  | 'pets'
  | 'farm'
  | 'aquatic'
  | 'birds'
  | 'insects'
  | 'reptiles';

export type AppLanguage = 'en' | 'es' | 'fr' | 'hi';

export type SoundEffectType =
  | 'roar'
  | 'trumpet'
  | 'bark'
  | 'meow'
  | 'moo'
  | 'neigh'
  | 'baa'
  | 'oink'
  | 'cluck'
  | 'dolphin'
  | 'whale'
  | 'splash'
  | 'squawk'
  | 'hoot'
  | 'chirp'
  | 'buzz'
  | 'hiss'
  | 'chameleon'
  | 'ribbit'
  | 'squeak';

export interface AnimalComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface GallerySlide {
  id: string;
  title: string;
  caption: string;
  variant: 'portrait' | 'closeup' | 'habitat';
}

export interface AnimalItem {
  id: string;
  name: string;
  translations: Record<AppLanguage, string>;
  tagline: string;
  description: string;
  categoryId: CategoryId;
  categoryLabel: string;
  habitat: string;
  diet: string;
  lifespan: string;
  soundWord: string;
  soundType: SoundEffectType;
  photoAsset?: number;
  illustrationKey: string;
  funFacts: string[];
  gallery: GallerySlide[];
  initialLikes: number;
  initialComments: AnimalComment[];
}

export interface CategoryInfo {
  id: CategoryId;
  name: string;
  shortName: string;
  subtitle: string;
  cardBg: string;
  labelBg: string;
  accentColor: string;
  photoAsset?: number;
  illustrationKey: string;
  countLabel: string;
}

export interface AppSettings {
  namePronunciation: boolean;
  animalSounds: boolean;
  globalMuted: boolean;
  language: AppLanguage;
  parentalControls: {
    allowComments: boolean;
    allowSharing: boolean;
    pinEnabled: boolean;
    pinCode: string;
  };
  screenTime: {
    dailyLimitMinutes: number;
    usedSecondsToday: number;
  };
}

export type RootStackParamList = {
  Welcome: undefined;
  MainTabs: undefined;
  AnimalDiscovery: {
    categoryId: CategoryId;
    initialAnimalId?: string;
  };
};

export type MainTabParamList = {
  Categories: undefined;
  Discover: undefined;
  Saved: undefined;
  Settings: undefined;
};
