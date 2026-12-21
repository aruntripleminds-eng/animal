import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ANIMALS } from '../data/animalsData';
import { AnimalComment, AppSettings } from '../types/animal';

interface AppContextValue {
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

const STORAGE_KEY = 'animal_names_generator_web_v2';
const SAVED_STORAGE_KEY = 'savedAnimals';

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [likedIds, setLikedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.likedIds)) return parsed.likedIds;
      }
    } catch {
      // ignore
    }
    return ['lion', 'dolphin'];
  });

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const rawSaved = localStorage.getItem(SAVED_STORAGE_KEY);
      if (rawSaved) {
        const parsed = JSON.parse(rawSaved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [commentsByAnimal, setCommentsByAnimal] = useState<Record<string, AnimalComment[]>>(() => {
    const initial: Record<string, AnimalComment[]> = {};
    ANIMALS.forEach((a) => {
      initial[a.id] = a.initialComments;
    });
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.commentsByAnimal) return { ...initial, ...parsed.commentsByAnimal };
      }
    } catch {
      // ignore
    }
    return initial;
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.settings) {
          return {
            ...DEFAULT_SETTINGS,
            ...parsed.settings,
            parentalControls: {
              ...DEFAULT_SETTINGS.parentalControls,
              ...(parsed.settings.parentalControls || {}),
            },
            screenTime: {
              ...DEFAULT_SETTINGS.screenTime,
              ...(parsed.settings.screenTime || {}),
            },
          };
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // ignore
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ likedIds, commentsByAnimal, settings })
      );
    } catch {
      // ignore
    }
  }, [likedIds, commentsByAnimal, settings]);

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
