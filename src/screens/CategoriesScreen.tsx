import React from 'react';
import { AppHeader } from '../components/AppHeader';
import { CornerClouds, SunburstRays } from '../components/Decorations';
import { AnimalArtwork } from '../components/AnimalArtwork';
import { ANIMALS, CATEGORIES } from '../data/animalsData';
import { CategoryId, CategoryInfo } from '../types/animal';

interface CategoriesScreenProps {
  onSelectCategory: (categoryId: CategoryId) => void;
}

export const CategoriesScreen: React.FC<CategoriesScreenProps> = ({
  onSelectCategory,
}) => {
  const gridCategories = CATEGORIES.slice(0, 6);
  const fullWidthCategory = CATEGORIES[6];

  const renderCardMedia = (cat: CategoryInfo) => {
    if (cat.photoUrl) {
      return (
        <img
          src={cat.photoUrl}
          alt={cat.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      );
    }
    const sample = ANIMALS.find((a) => a.categoryId === cat.id);
    return sample ? <AnimalArtwork animal={sample} variant="portrait" /> : null;
  };

  return (
    <div className="relative flex-1 bg-[#FFFDF5] flex flex-col overflow-hidden">
      <CornerClouds />
      <AppHeader announceText="Explore animals. Choose a category." />

      <div className="relative z-10 flex-1 overflow-y-auto px-3.5 pb-4 no-scrollbar">
        {/* Title Row */}
        <div className="text-center mt-0.5 mb-3">
          <div className="flex items-center justify-center gap-2">
            <SunburstRays side="left" size={22} />
            <h1 className="font-display text-[28px] font-bold text-[#0B1941] leading-tight">
              Explore animals
            </h1>
            <SunburstRays side="right" size={22} />
          </div>
          <p className="text-[15px] font-bold text-[#3D4B6E]">Choose a category</p>
        </div>

        {/* 2-Column Grid for 6 Categories */}
        <div className="grid grid-cols-2 gap-3">
          {gridCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              style={{ backgroundColor: cat.cardBg }}
              className="rounded-[22px] overflow-hidden shadow-sm hover:scale-[1.015] active:scale-[0.98] transition-transform text-center cursor-pointer"
            >
              <div className="h-[112px] w-full overflow-hidden">
                {renderCardMedia(cat)}
              </div>
              <div
                style={{ backgroundColor: cat.labelBg }}
                className="py-2 px-2 font-display font-bold text-[15px] text-[#0B1941]"
              >
                {cat.name}
              </div>
            </button>
          ))}
        </div>

        {/* Full-Width Reptiles Banner */}
        {fullWidthCategory && (
          <button
            type="button"
            onClick={() => onSelectCategory(fullWidthCategory.id)}
            style={{ backgroundColor: fullWidthCategory.cardBg }}
            className="mt-3 w-full h-[104px] rounded-[22px] overflow-hidden shadow-sm flex items-center hover:scale-[1.01] active:scale-[0.98] transition-transform cursor-pointer"
          >
            <div className="w-[56%] h-full overflow-hidden">
              {renderCardMedia(fullWidthCategory)}
            </div>
            <div className="flex-1 flex items-center justify-center pr-3">
              <span className="font-display font-bold text-[22px] text-[#0B1941]">
                {fullWidthCategory.name}
              </span>
            </div>
          </button>
        )}
      </div>
    </div>
  );
};
