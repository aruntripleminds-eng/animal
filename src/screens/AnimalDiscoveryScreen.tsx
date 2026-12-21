import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  Drumstick,
  Heart,
  MapPin,
  MessageCircle,
  PawPrint,
  Share2,
  Volume2,
} from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { AnimalArtwork } from '../components/AnimalArtwork';
import { SunburstRays } from '../components/Decorations';
import { CategoryPickerModal, CommentsModal, ShareModal } from '../components/Modals';
import { ANIMALS, CATEGORIES } from '../data/animalsData';
import { useApp } from '../context/AppContext';
import { triggerAnimalAudio } from '../utils/audio';
import { AnimalItem, CategoryId } from '../types/animal';

interface AnimalDiscoveryScreenProps {
  categoryId: CategoryId;
  initialAnimalId?: string;
  onBack: () => void;
  onChangeCategory: (categoryId: CategoryId) => void;
}

const AnimalSlideCard: React.FC<{
  animal: AnimalItem;
  isLast: boolean;
  onOpenComments: (animal: AnimalItem) => void;
  onOpenShare: (animal: AnimalItem) => void;
}> = ({ animal, isLast, onOpenComments, onOpenShare }) => {
  const { likedIds, savedIds, toggleLike, toggleSave, settings } = useApp();
  const slides = animal.gallery;
  const loopedSlides = useMemo(() => [...slides, slides[0]], [slides]);
  const [slidePos, setSlidePos] = useState(0);
  const [disableTransition, setDisableTransition] = useState(false);
  const [interactionTick, setInteractionTick] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const isLiked = likedIds.includes(animal.id);
  const isSaved = savedIds.includes(animal.id);
  const displayName = animal.translations[settings.language];
  const logicalIndex = slidePos % slides.length;

  useEffect(() => {
    setDisableTransition(true);
    setSlidePos(0);
    const raf = requestAnimationFrame(() => setDisableTransition(false));
    return () => cancelAnimationFrame(raf);
  }, [animal.id]);

  useEffect(() => {
    const timer = setInterval(() => {
      setDisableTransition(false);
      setSlidePos((prev) => (prev >= slides.length ? 1 : prev + 1));
    }, 3000);
    return () => clearInterval(timer);
  }, [slides.length, interactionTick]);

  const handleTransitionEnd = () => {
    if (slidePos >= slides.length) {
      setDisableTransition(true);
      setSlidePos(0);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setDisableTransition(false));
      });
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current == null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 35) return;
    setDisableTransition(false);
    setInteractionTick((t) => t + 1);
    if (dx < 0) {
      setSlidePos((prev) => (prev >= slides.length ? 1 : prev + 1));
    } else {
      setSlidePos((prev) => (prev <= 0 ? slides.length - 1 : prev - 1));
    }
  };

  const handlePlaySound = () => {
    triggerAnimalAudio(animal.id, displayName, {
      globalMuted: settings.globalMuted,
      namePronunciation: settings.namePronunciation,
      animalSounds: settings.animalSounds,
      language: settings.language,
    });
  };

  return (
    <section className="snap-start shrink-0 w-full h-full flex flex-col px-3.5 pt-1 pb-2.5">
      {/* Main Responsive Photo Gallery Card */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative flex-1 min-h-[210px] w-full rounded-[24px] overflow-hidden bg-[#F3EFE4] shadow-sm"
      >
        {/* Smooth Infinite Horizontal Track */}
        <div
          onTransitionEnd={handleTransitionEnd}
          className={`flex w-full h-full ${
            disableTransition ? '' : 'transition-transform duration-500 ease-in-out'
          }`}
          style={{ transform: `translateX(-${slidePos * 100}%)` }}
        >
          {loopedSlides.map((slide, idx) => (
            <div key={`${slide.id}-${idx}`} className="w-full h-full shrink-0">
              <AnimalArtwork animal={animal} variant={slide.variant} />
            </div>
          ))}
        </div>

        {/* Top-left 1 / 3 badge */}
        <div className="absolute top-3 left-3 bg-[#FFFDF5]/92 px-3 py-1 rounded-full text-xs font-extrabold text-[#0B1941] shadow-xs">
          {logicalIndex + 1} / {slides.length}
        </div>

        {/* Right-side floating action stack */}
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex flex-col gap-1.5 z-10">
          <button
            type="button"
            onClick={() => toggleLike(animal.id)}
            className="w-[54px] py-1.5 rounded-2xl bg-[#FFFDF5]/92 flex flex-col items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-transform"
          >
            <Heart
              className="w-5 h-5"
              color={isLiked ? '#EF4444' : '#0B1941'}
              fill={isLiked ? '#EF4444' : 'transparent'}
              strokeWidth={2.3}
            />
            <span className="text-[10px] font-extrabold text-[#0B1941] mt-0.5 leading-tight">
              {isLiked ? 'Liked' : 'Like'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenComments(animal)}
            className="w-[54px] py-1.5 rounded-2xl bg-[#FFFDF5]/92 flex flex-col items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-transform"
          >
            <MessageCircle className="w-5 h-5 text-[#0B1941]" strokeWidth={2.3} />
            <span className="text-[10px] font-extrabold text-[#0B1941] mt-0.5 leading-tight">
              Comment
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggleSave(animal.id)}
            className="w-[54px] py-1.5 rounded-2xl bg-[#FFFDF5]/92 flex flex-col items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-transform"
          >
            <Bookmark
              className="w-5 h-5"
              color={isSaved ? '#FF6B00' : '#0B1941'}
              fill={isSaved ? '#FFC82C' : 'transparent'}
              strokeWidth={2.3}
            />
            <span className="text-[10px] font-extrabold text-[#0B1941] mt-0.5 leading-tight">
              {isSaved ? 'Saved' : 'Save'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenShare(animal)}
            className="w-[54px] py-1.5 rounded-2xl bg-[#FFFDF5]/92 flex flex-col items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-transform"
          >
            <Share2 className="w-5 h-5 text-[#0B1941]" strokeWidth={2.3} />
            <span className="text-[10px] font-extrabold text-[#0B1941] mt-0.5 leading-tight">
              Share
            </span>
          </button>
        </div>

        {/* Bottom 3 Gallery Pagination Dots */}
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setInteractionTick((t) => t + 1);
                if (slidePos >= slides.length && idx === 0) {
                  setDisableTransition(true);
                  setSlidePos(0);
                  requestAnimationFrame(() => {
                    requestAnimationFrame(() => setDisableTransition(false));
                  });
                  return;
                }
                setDisableTransition(false);
                setSlidePos(idx);
              }}
              aria-label={`Photo ${idx + 1}`}
              className={`w-2.5 h-2.5 rounded-full cursor-pointer transition-colors ${
                idx === logicalIndex ? 'bg-white' : 'bg-white/45'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Compact, Tightly Aligned Details Block */}
      <div className="shrink-0 pt-2.5 flex flex-col items-center gap-2">
        {/* Name + Speaker + Sunburst Rays */}
        <div className="text-center w-full">
          <div className="flex items-center justify-center gap-2">
            <SunburstRays side="left" size={20} />
            <h2 className="font-display text-[28px] sm:text-[31px] font-bold text-[#0B1941] leading-none">
              {displayName}
            </h2>
            <button
              type="button"
              onClick={handlePlaySound}
              aria-label={`Play ${displayName} sound`}
              className="w-9 h-9 rounded-full bg-[#FFC82C] flex items-center justify-center cursor-pointer active:scale-95 transition-transform shadow-xs shrink-0"
            >
              <Volume2 className="w-[18px] h-[18px] text-[#0B1941]" strokeWidth={2.5} />
            </button>
            <SunburstRays side="right" size={20} />
          </div>
          <p className="text-[14px] sm:text-[15px] font-bold text-[#3D4B6E] mt-1 leading-snug">
            {animal.tagline}
          </p>
        </div>

        {/* 3 Metadata Pills */}
        <div className="flex items-center justify-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 bg-[#FFE89E] px-2.5 py-1 rounded-full text-xs font-extrabold text-[#0B1941]">
            <PawPrint className="w-3.5 h-3.5 shrink-0" />
            <span>{animal.categoryLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1 bg-[#FFE89E] px-2.5 py-1 rounded-full text-xs font-extrabold text-[#0B1941]">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>{animal.habitat}</span>
          </span>
          <span className="inline-flex items-center gap-1 bg-[#FFE89E] px-2.5 py-1 rounded-full text-xs font-extrabold text-[#0B1941]">
            <Drumstick className="w-3.5 h-3.5 shrink-0" />
            <span>{animal.diet}</span>
          </span>
        </div>

        {/* Vertical Swipe Hint */}
        {!isLast && (
          <div className="flex items-center justify-center gap-1.5 text-[12px] sm:text-[13px] italic font-semibold text-[#3D4B6E]">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#0B1941]" />
            <span>Swipe up or down for animals</span>
          </div>
        )}
      </div>
    </section>
  );
};

export const AnimalDiscoveryScreen: React.FC<AnimalDiscoveryScreenProps> = ({
  categoryId,
  initialAnimalId,
  onBack,
  onChangeCategory,
}) => {
  const feedRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [commentAnimal, setCommentAnimal] = useState<AnimalItem | null>(null);
  const [shareAnimal, setShareAnimal] = useState<AnimalItem | null>(null);

  const categoryAnimals = useMemo(
    () => ANIMALS.filter((a) => a.categoryId === categoryId),
    [categoryId]
  );

  const currentCat = CATEGORIES.find((c) => c.id === categoryId);

  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    const idx = initialAnimalId
      ? Math.max(0, categoryAnimals.findIndex((a) => a.id === initialAnimalId))
      : 0;
    setActiveIndex(idx);
    el.scrollTo({ top: idx * el.clientHeight, behavior: 'auto' });
  }, [categoryId, initialAnimalId, categoryAnimals]);

  const handleScroll = () => {
    const el = feedRef.current;
    if (!el || el.clientHeight === 0) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx !== activeIndex && idx >= 0 && idx < categoryAnimals.length) {
      setActiveIndex(idx);
    }
  };

  return (
    <div className="relative flex-1 min-h-0 bg-[#FFFDF5] flex flex-col overflow-hidden">
      <AppHeader announceText={currentCat?.name} />

      {/* Centered, Balanced Sub-header Bar */}
      <div className="flex items-center gap-2 px-3.5 py-1.5 shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to categories"
          className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-amber-100/60 cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-6 h-6 text-[#0B1941]" strokeWidth={2.8} />
        </button>

        <div className="w-px h-5 bg-[#F1D47B] shrink-0" />

        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="flex-1 min-w-0 flex items-center justify-center gap-1.5 font-display text-[18px] sm:text-[19px] font-bold text-[#0B1941] cursor-pointer"
        >
          <span className="truncate">{currentCat?.name}</span>
          <ChevronDown className="w-5 h-5 shrink-0" strokeWidth={2.8} />
        </button>

        <div className="w-px h-5 bg-[#F1D47B] shrink-0" />

        <div className="bg-[#FFE89E] px-3 py-1 rounded-full text-xs font-extrabold text-[#0B1941] tabular-nums shrink-0">
          {activeIndex + 1} of {categoryAnimals.length}
        </div>
      </div>

      {/* Continuous Vertical Scrolling Discovery List */}
      <div
        ref={feedRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto snap-y snap-mandatory no-scrollbar"
      >
        {categoryAnimals.map((animal, index) => (
          <AnimalSlideCard
            key={animal.id}
            animal={animal}
            isLast={index === categoryAnimals.length - 1}
            onOpenComments={setCommentAnimal}
            onOpenShare={setShareAnimal}
          />
        ))}
      </div>

      <CategoryPickerModal
        open={pickerOpen}
        selectedId={categoryId}
        onSelect={onChangeCategory}
        onClose={() => setPickerOpen(false)}
      />
      <CommentsModal animal={commentAnimal} onClose={() => setCommentAnimal(null)} />
      <ShareModal animal={shareAnimal} onClose={() => setShareAnimal(null)} />
    </div>
  );
};
