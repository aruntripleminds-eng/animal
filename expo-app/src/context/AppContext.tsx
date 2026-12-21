import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ANIMALS } from '../data/animalsData';
import { AnimalComment, AppLanguage, AppSettings } from '../types/animal';

interface AppContextValue {
  isHydrated: boolean;
  likedIds: string[];
  savedIds: string[];
  commentsByAnimal: Record<string, AnimalComment[]>;
  settings: AppSettings;
  toggleLike: (animalId: string) => void;
  toggleSave: (animalId: string) => void;
  addComment: (animalId: string, author: string, text: string) => boolean;
  updateSettings: (partial: Partial<AppSettings>) => void;
  updateParentalControls: (partial: Partial<AppSettings['parentalControls']>) => void;
  updateScreenTimeLimit: (minutes: number) => void;
  resetUsedScreenTime: () => void;
  isScreenTimeLimitReached: boolean;
}

const DEFAULT_SETTINGS: AppSettings = {
  namePronunciation: true,
  animalSounds: true,
  globalMuted: false,
  language: 'en',
  parentalControls: {
    allowComments: true,
    allowSharing: true,
    pinEnabled: false,
    pinCode: '1234',
  },
  screenTime: {
    dailyLimitMinutes: 0,
    usedSecondsToday: 0,
  },
};

const STORAGE_KEY = 'animal_names_generator_state_v2';

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isHydrated, setIsHydrated] = useState(false);
  const [likedIds, setLikedIds] = useState<string[]>(['lion', 'dolphin']);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [commentsByAnimal, setCommentsByAnimal] = useState<Record<string, AnimalComment[]>>(() => {
    const initial: Record<string, AnimalComment[]> = {};
    ANIMALS.forEach((a) => {
      initial[a.id] = a.initialComments;
    });
    return initial;
  });
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.likedIds)) setLikedIds(parsed.likedIds);
          if (Array.isArray(parsed.savedIds)) setSavedIds(parsed.savedIds);
          if (parsed.commentsByAnimal) setCommentsByAnimal(parsed.commentsByAnimal);
          if (parsed.settings) setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
        }
      } catch {
        // Fallback to defaults
      } finally {
        setIsHydrated(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ likedIds, savedIds, commentsByAnimal, settings })
    ).catch(() => {});
  }, [isHydrated, likedIds, savedIds, commentsByAnimal, settings]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSettings((prev) => ({
        ...prev,
        screenTime: {
          ...prev.screenTime,
          usedSecondsToday: prev.screenTime.usedSecondsToday + 1,
        },
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const toggleLike = useCallback((animalId: string) => {
    setLikedIds((prev) =>
      prev.includes(animalId) ? prev.filter((id) => id !== animalId) : [...prev, animalId]
    );
  }, []);

  const toggleSave = useCallback((animalId: string) => {
    setSavedIds((prev) =>
      prev.includes(animalId) ? prev.filter((id) => id !== animalId) : [...prev, animalId]
    );
  }, []);

  const addComment = useCallback(
    (animalId: string, author: string, text: string) => {
      if (!settings.parentalControls.allowComments) return false;
      const trimmed = text.trim();
      if (!trimmed) return false;
      const newComment: AnimalComment = {
        id: `c-${Date.now()}`,
        author: author.trim() || 'Young Explorer',
        text: trimmed,
        createdAt: 'Just now',
      };
      setCommentsByAnimal((prev) => ({
        ...prev,
        [animalId]: [newComment, ...(prev[animalId] || [])],
      }));
      return true;
    },
    [settings.parentalControls.allowComments]
  );

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const updateParentalControls = useCallback(
    (partial: Partial<AppSettings['parentalControls']>) => {
      setSettings((prev) => ({
        ...prev,
        parentalControls: { ...prev.parentalControls, ...partial },
      }));
    },
    []
  );

  const updateScreenTimeLimit = useCallback((minutes: number) => {
    setSettings((prev) => ({
      ...prev,
      screenTime: { ...prev.screenTime, dailyLimitMinutes: minutes },
    }));
  }, []);

  const resetUsedScreenTime = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      screenTime: { ...prev.screenTime, usedSecondsToday: 0 },
    }));
  }, []);

  const isScreenTimeLimitReached =
    settings.screenTime.dailyLimitMinutes > 0 &&
    settings.screenTime.usedSecondsToday >= settings.screenTime.dailyLimitMinutes * 60;

  return (
    <AppContext.Provider
      value={{
        isHydrated,
        likedIds,
        savedIds,
        commentsByAnimal,
        settings,
        toggleLike,
        toggleSave,
        addComment,
        updateSettings,
        updateParentalControls,
        updateScreenTimeLimit,
        resetUsedScreenTime,
        isScreenTimeLimitReached,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
