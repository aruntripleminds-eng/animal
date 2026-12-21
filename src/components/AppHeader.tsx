import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { PawLogo } from './Decorations';
import { useApp } from '../context/AppContext';
import { speakText } from '../utils/audio';

interface AppHeaderProps {
  announceText?: string;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  announceText = 'Animal Names Generator',
}) => {
  const { settings, updateSettings } = useApp();

  const handleToggleSound = () => {
    const nextMuted = !settings.globalMuted;
    updateSettings({ globalMuted: nextMuted });
    if (!nextMuted && settings.namePronunciation) {
      speakText(announceText, settings.language);
    }
  };

  return (
    <header className="relative z-10 flex items-center justify-between px-4 pt-2.5 pb-1.5">
      <div className="flex items-center gap-2.5">
        <PawLogo size={40} />
        <div className="leading-[1.08] font-display font-bold text-[17px] text-[#0B1941]">
          <div>Animal Names</div>
          <div>Generator</div>
        </div>
      </div>

      <button
        type="button"
        onClick={handleToggleSound}
        aria-label={settings.globalMuted ? 'Unmute app audio' : 'Mute app audio'}
        className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
          settings.globalMuted ? 'bg-[#E5DEC9]' : 'bg-[#FFC82C]'
        }`}
      >
        {settings.globalMuted ? (
          <VolumeX className="w-5 h-5 text-[#0B1941]" strokeWidth={2.5} />
        ) : (
          <Volume2 className="w-5 h-5 text-[#0B1941]" strokeWidth={2.5} />
        )}
      </button>
    </header>
  );
};
