import React from 'react';
import { ChevronRight, PawPrint, Shuffle, Volume2 } from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { CornerClouds, SunburstRays } from '../components/Decorations';
import { AnimalArtwork } from '../components/AnimalArtwork';
import { ANIMALS } from '../data/animalsData';
import { useApp } from '../context/AppContext';
import { triggerAnimalAudio } from '../utils/audio';
import { CategoryId } from '../types/animal';

interface DiscoverScreenProps {
  onOpenAnimal: (categoryId: CategoryId, animalId: string) => void;
}

export const DiscoverScreen: React.FC<DiscoverScreenProps> = ({
  onOpenAnimal,
}) => {
  const { settings } = useApp();

  const elephant = ANIMALS.find((a) => a.id === 'elephant')!;
  const penguin = ANIMALS.find((a) => a.id === 'penguin')!;
  const chameleon = ANIMALS.find((a) => a.id === 'chameleon')!;

  const handleSurpriseMe = () => {
    const random = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
    onOpenAnimal(random.categoryId, random.id);
  };

  const handlePlayElephant = (e: React.MouseEvent) => {
    e.stopPropagation();
    triggerAnimalAudio(elephant.id, elephant.translations[settings.language], {
      globalMuted: settings.globalMuted,
      namePronunciation: settings.namePronunciation,
      animalSounds: settings.animalSounds,
      language: settings.language,
    });
  };

  return (
    <div className="relative flex-1 bg-[#FFFDF5] flex flex-col overflow-hidden">
      <CornerClouds />
      <AppHeader announceText="Discover animals. Meet a new animal today!" />

      <div className="relative z-10 flex-1 overflow-y-auto px-3.5 pb-4 no-scrollbar">
        <div className="text-center mb-2.5">
          <div className="flex items-center justify-center gap-2">
            <SunburstRays side="left" size={22} />
            <h1 className="font-display text-[26px] font-bold text-[#0B1941]">
              Discover animals
            </h1>
            <SunburstRays side="right" size={22} />
          </div>
          <p className="text-[15px] font-bold text-[#3D4B6E]">
            Meet a new animal today!
          </p>
        </div>

        {/* Surprise Me Banner */}
        <div className="rounded-[24px] overflow-hidden bg-gradient-to-r from-[#BEF5E1] to-[#DDFCE9] h-[126px] flex items-center pl-4 mb-3.5 shadow-xs">
          <div className="flex-1 space-y-2">
            <h2 className="font-display text-[22px] font-bold text-[#0B1941] leading-none">
              Surprise me!
            </h2>
            <button
              type="button"
              onClick={handleSurpriseMe}
              className="inline-flex items-center gap-2 bg-[#FF6B00] text-white rounded-full px-3.5 py-2 text-left text-xs font-extrabold leading-tight shadow-xs cursor-pointer active:scale-95 transition-transform"
            >
              <Shuffle className="w-4 h-4 shrink-0" strokeWidth={2.5} />
              <span>
                Discover a
                <br />
                random animal
              </span>
            </button>
          </div>
          <img
            src="/src/assets/images/animal_red_panda_1797580870731.jpg"
            alt="Red Panda"
            referrerPolicy="no-referrer"
            className="w-[144px] h-full object-cover"
          />
        </div>

        {/* Animal of the Day */}
        <div className="flex items-center justify-center gap-2 mb-2">
          <SunburstRays side="left" size={18} />
          <h3 className="font-display text-[20px] font-bold text-[#0B1941]">
            Animal of the day
          </h3>
          <SunburstRays side="right" size={18} />
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => onOpenAnimal(elephant.categoryId, elephant.id)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onOpenAnimal(elephant.categoryId, elephant.id);
          }}
          className="rounded-[24px] overflow-hidden bg-[#FFF0BA] shadow-sm mb-3.5 cursor-pointer hover:brightness-[0.99]"
        >
          <img
            src="/src/assets/images/animal_baby_elephant_1797580870509.jpg"
            alt="Baby Elephant"
            referrerPolicy="no-referrer"
            className="w-full h-[168px] object-cover"
          />
          <div className="flex items-center justify-between px-3.5 py-2 bg-[#FFF0BA]">
            <div className="flex items-center gap-2">
              <span className="font-display text-[22px] font-bold text-[#0B1941]">
                {elephant.translations[settings.language]}
              </span>
              <button
                type="button"
                onClick={handlePlayElephant}
                aria-label="Play Elephant sound"
                className="w-8 h-8 rounded-full bg-[#FFC82C] flex items-center justify-center cursor-pointer active:scale-95"
              >
                <Volume2 className="w-4 h-4 text-[#0B1941]" strokeWidth={2.5} />
              </button>
            </div>

            <div className="w-px h-5 bg-[#E8C55B]" />

            <div className="flex items-center gap-1 text-sm font-extrabold text-[#0B1941]">
              <PawPrint className="w-4 h-4" />
              <span>Wild Animals</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* You might like */}
        <div className="flex items-center justify-center gap-2 mb-2">
          <SunburstRays side="left" size={18} />
          <h3 className="font-display text-[20px] font-bold text-[#0B1941]">
            You might like
          </h3>
          <SunburstRays side="right" size={18} />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {[penguin, chameleon].map((animal) => (
            <button
              key={animal.id}
              type="button"
              onClick={() => onOpenAnimal(animal.categoryId, animal.id)}
              className="rounded-[22px] overflow-hidden shadow-xs cursor-pointer hover:scale-[1.015] active:scale-[0.98] transition-transform"
            >
              <div className="h-[108px] w-full">
                <AnimalArtwork animal={animal} variant="portrait" />
              </div>
              <div
                style={{
                  backgroundColor:
                    animal.id === 'penguin' ? '#CBEBFD' : '#CBEFB8',
                }}
                className="py-2 text-center font-display text-[17px] font-bold text-[#0B1941]"
              >
                {animal.translations[settings.language]}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
