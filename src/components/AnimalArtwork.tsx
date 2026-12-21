import React from 'react';
import { AnimalItem } from '../types/animal';
import { CATEGORIES } from '../data/animalsData';

interface AnimalArtworkProps {
  animal: AnimalItem;
  variant?: 'portrait' | 'closeup' | 'habitat';
  className?: string;
}

export const AnimalArtwork: React.FC<AnimalArtworkProps> = ({
  animal,
  variant = 'portrait',
  className = '',
}) => {
  const cat = CATEGORIES.find((c) => c.id === animal.categoryId);

  if (variant === 'habitat') {
    return (
      <div
        className={`relative w-full h-full overflow-hidden flex flex-col justify-center p-5 ${className}`}
        style={{ backgroundColor: cat?.cardBg || '#FFF3D1' }}
      >
        {animal.photoUrl && (
          <img
            src={animal.photoUrl}
            alt={`${animal.name} habitat`}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-[6px] opacity-40"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, ${cat?.cardBg || '#FFF3D1'}CC 0%, ${cat?.cardBg || '#FFF3D1'}E6 100%)`,
          }}
        />
        <div className="relative z-10 flex flex-col justify-center">
          <div className="inline-block self-start bg-[#FFFDF5] px-3 py-1 rounded-full text-xs font-extrabold text-[#0B1941] mb-2 shadow-xs">
            Habitat & Fun Facts
          </div>
          <h4 className="font-display text-2xl font-bold text-[#0B1941]">{animal.habitat}</h4>
          <p className="text-xs font-bold text-[#3D4B6E] mt-0.5 mb-3">
            {animal.diet} · Lifespan {animal.lifespan}
          </p>
          <div className="bg-white/88 rounded-2xl p-3.5 space-y-2 pr-16 shadow-xs">
            {animal.funFacts.map((fact, idx) => (
              <p key={idx} className="text-xs leading-relaxed font-semibold text-[#0B1941]">
                • {fact}
              </p>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${className}`}
      style={{ backgroundColor: cat?.cardBg || '#FFF8E6' }}
    >
      {animal.photoUrl && (
        <img
          src={animal.photoUrl}
          alt={animal.name}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover transition-transform duration-300 ${
            variant === 'closeup' ? 'scale-125' : ''
          }`}
        />
      )}

      {variant === 'closeup' && (
        <div className="absolute left-3 right-16 bottom-8 bg-[#FFFDF5]/92 rounded-2xl px-3.5 py-2 shadow-sm">
          <div className="text-xs font-extrabold text-[#0B1941]">
            {animal.gallery[1]?.title}
          </div>
          <div className="text-[11px] font-semibold text-[#3D4B6E]">
            {animal.gallery[1]?.caption}
          </div>
        </div>
      )}
    </div>
  );
};
