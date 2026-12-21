import React, { useMemo, useState } from 'react';
import { Bookmark, Filter } from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { CornerClouds, SunburstRays } from '../components/Decorations';
import { AnimalArtwork } from '../components/AnimalArtwork';
import { SearchFilterModal } from '../components/Modals';
import { ANIMALS, CATEGORIES } from '../data/animalsData';
import { useApp } from '../context/AppContext';
import { CategoryId } from '../types/animal';

interface SavedScreenProps {
  onOpenAnimal: (categoryId: CategoryId, animalId: string) => void;
}

export const SavedScreen: React.FC<SavedScreenProps> = ({ onOpenAnimal }) => {
  const { savedIds, toggleSave, settings } = useApp();
  const [selectedFilter, setSelectedFilter] = useState<'all' | CategoryId>('all');
  const [searchOpen, setSearchOpen] = useState(false);

  const savedAnimals = useMemo(() => {
    const list = ANIMALS.filter((a) => savedIds.includes(a.id));
    if (selectedFilter === 'all') return list;
    return list.filter((a) => a.categoryId === selectedFilter);
  }, [savedIds, selectedFilter]);

  const filterChips: { id: 'all' | CategoryId; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'wild', label: 'Wild' },
    { id: 'pets', label: 'Pets' },
    { id: 'birds', label: 'Birds' },
    { id: 'farm', label: 'Farm' },
    { id: 'aquatic', label: 'Aquatic' },
    { id: 'insects', label: 'Insects' },
    { id: 'reptiles', label: 'Reptiles' },
  ];

  return (
    <div className="relative flex-1 bg-[#FFFDF5] flex flex-col overflow-hidden">
      <CornerClouds />
      <AppHeader announceText="Saved animals. Your favourite animals in one place." />

      <div className="relative z-10 flex-1 overflow-y-auto px-3.5 pb-4 no-scrollbar">
        <div className="text-center mb-3">
          <div className="flex items-center justify-center gap-2">
            <SunburstRays side="left" size={22} />
            <h1 className="font-display text-[28px] font-bold text-[#0B1941]">
              Saved animals
            </h1>
            <SunburstRays side="right" size={22} />
          </div>
          <p className="text-[14px] font-bold text-[#3D4B6E]">
            Your favourite animals in one place
          </p>
          <div className="inline-block mt-1.5 bg-[#FFE89E] px-4 py-1 rounded-full text-xs font-extrabold text-[#0B1941] tabular-nums">
            {savedIds.length} saved
          </div>
        </div>

        {/* Filter Chips + Funnel Search Button */}
        <div className="flex items-center mb-3.5">
          <div className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar pr-2">
            {filterChips.map((chip) => {
              const active = selectedFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setSelectedFilter(chip.id)}
                  className={`px-4 py-1.5 rounded-full text-sm font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#FF6B00] text-white'
                      : 'bg-[#FFEFAA] text-[#0B1941]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
          <div className="w-px h-6 bg-[#F1D47B] mx-2 shrink-0" />
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search and filter all animals"
            className="w-9 h-9 rounded-full bg-[#FFEFAA] flex items-center justify-center shrink-0 cursor-pointer hover:brightness-95"
          >
            <Filter className="w-4 h-4 text-[#0B1941]" strokeWidth={2.5} />
          </button>
        </div>

        {/* 2-Column Saved Grid */}
        {savedAnimals.length === 0 ? (
          <div className="bg-[#FFF8E6] rounded-3xl p-7 text-center mt-4 border border-[#F5E7BC]">
            <div className="w-12 h-12 rounded-full bg-[#FFE89E] flex items-center justify-center mx-auto mb-2.5">
              <Bookmark className="w-6 h-6 text-[#0B1941]" strokeWidth={2.3} />
            </div>
            <div className="font-display text-lg font-bold text-[#0B1941]">
              {savedIds.length === 0
                ? 'No saved animals yet'
                : 'No saved animals in this category'}
            </div>
            <p className="text-xs font-semibold text-[#3D4B6E] mt-1 max-w-[240px] mx-auto">
              {savedIds.length === 0
                ? 'Tap the Save bookmark button on any animal card to keep your favorites here.'
                : 'Try selecting All or bookmark an animal from this category.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {savedAnimals.map((animal) => {
              const cat = CATEGORIES.find((c) => c.id === animal.categoryId);
              return (
                <div
                  key={animal.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenAnimal(animal.categoryId, animal.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onOpenAnimal(animal.categoryId, animal.id);
                  }}
                  className="rounded-[22px] overflow-hidden bg-white shadow-sm cursor-pointer hover:scale-[1.015] transition-transform"
                >
                  <div className="relative h-[128px] w-full">
                    <AnimalArtwork animal={animal} variant="portrait" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSave(animal.id);
                      }}
                      aria-label={`Remove ${animal.name} from saved`}
                      className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#FFC82C] flex items-center justify-center shadow-xs cursor-pointer"
                    >
                      <Bookmark
                        className="w-4 h-4 text-[#0B1941]"
                        fill="#0B1941"
                      />
                    </button>
                  </div>
                  <div
                    style={{ backgroundColor: cat?.labelBg || '#FFE89E' }}
                    className="py-2 text-center font-display text-[17px] font-bold text-[#0B1941]"
                  >
                    {animal.translations[settings.language]}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <SearchFilterModal
        open={searchOpen}
        onSelectAnimal={(animal) => onOpenAnimal(animal.categoryId, animal.id)}
        onClose={() => setSearchOpen(false)}
      />
    </div>
  );
};
