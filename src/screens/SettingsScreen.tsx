import React, { useState } from 'react';
import {
  ChevronRight,
  Clock,
  FileText,
  Globe,
  HelpCircle,
  PawPrint,
  Shield,
  Volume2,
} from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { CornerClouds, SunburstRays } from '../components/Decorations';
import { SettingsDetailModal } from '../components/Modals';
import { LANGUAGE_LABELS } from '../data/animalsData';
import { useApp } from '../context/AppContext';

interface SettingsScreenProps {
  onReplayWelcome: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  onReplayWelcome,
}) => {
  const { settings, updateSettings } = useApp();
  const [activePanel, setActivePanel] = useState<
    'language' | 'parental' | 'screentime' | 'help' | 'privacy' | null
  >(null);

  return (
    <div className="relative flex-1 bg-[#FFFDF5] flex flex-col overflow-hidden">
      <CornerClouds />
      <AppHeader announceText="Settings. Make learning fun!" />

      <div className="relative z-10 flex-1 overflow-y-auto px-3.5 pb-4 no-scrollbar">
        <div className="flex items-center justify-center gap-2 mb-2.5">
          <SunburstRays side="left" size={22} />
          <h1 className="font-display text-[28px] font-bold text-[#0B1941]">
            Settings
          </h1>
          <SunburstRays side="right" size={22} />
        </div>

        {/* Make learning fun banner */}
        <div className="rounded-[22px] overflow-hidden bg-gradient-to-r from-[#FFE9AE] to-[#FFF4CE] h-[106px] flex items-center pl-4 mb-3.5 shadow-xs">
          <div className="flex-1">
            <div className="font-display text-[19px] font-bold text-[#0B1941]">
              Make learning fun!
            </div>
            <div className="text-xs font-bold text-[#3D4B6E] mt-0.5">
              Choose how you explore.
            </div>
          </div>
          <img
            src="/src/assets/images/animal_red_panda_1797580870731.jpg"
            alt="Red Panda"
            referrerPolicy="no-referrer"
            className="w-[140px] h-full object-cover"
          />
        </div>

        {/* Sound & learning */}
        <div className="flex items-center justify-center gap-2 mb-2">
          <SunburstRays side="left" size={18} />
          <h2 className="font-display text-[19px] font-bold text-[#0B1941]">
            Sound & learning
          </h2>
          <SunburstRays side="right" size={18} />
        </div>

        <div className="bg-white rounded-[22px] px-3.5 divide-y divide-[#F1EAE0] border border-[#F3ECE0] mb-3.5">
          <div className="flex items-center gap-3 py-2.5">
            <div className="w-9 h-9 rounded-full bg-[#FFD629] flex items-center justify-center shrink-0">
              <Volume2 className="w-5 h-5 text-[#0B1941]" strokeWidth={2.4} />
            </div>
            <span className="flex-1 text-[15px] font-extrabold text-[#0B1941]">
              Name pronunciation
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.namePronunciation}
              onClick={() =>
                updateSettings({ namePronunciation: !settings.namePronunciation })
              }
              className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
                settings.namePronunciation ? 'bg-[#FF6B00]' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.namePronunciation ? 'translate-x-5' : ''
                }`}
              />
            </button>
          </div>

          <div className="flex items-center gap-3 py-2.5">
            <div className="w-9 h-9 rounded-full bg-[#BEF264] flex items-center justify-center shrink-0">
              <PawPrint className="w-5 h-5 text-[#0B1941]" strokeWidth={2.4} />
            </div>
            <span className="flex-1 text-[15px] font-extrabold text-[#0B1941]">
              Animal sounds
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.animalSounds}
              onClick={() =>
                updateSettings({ animalSounds: !settings.animalSounds })
              }
              className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
                settings.animalSounds ? 'bg-[#FF6B00]' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.animalSounds ? 'translate-x-5' : ''
                }`}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActivePanel('language')}
            className="w-full flex items-center gap-3 py-2.5 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-[#93E2FA] flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5 text-[#0B1941]" strokeWidth={2.2} />
            </div>
            <span className="flex-1 text-[15px] font-extrabold text-[#0B1941]">
              Language
            </span>
            <span className="text-sm font-bold text-[#0B1941]">
              {LANGUAGE_LABELS[settings.language].name}
            </span>
            <ChevronRight className="w-5 h-5 text-[#0B1941]" />
          </button>
        </div>

        {/* For parents */}
        <div className="flex items-center justify-center gap-2 mb-2">
          <SunburstRays side="left" size={18} />
          <h2 className="font-display text-[19px] font-bold text-[#0B1941]">
            For parents
          </h2>
          <SunburstRays side="right" size={18} />
        </div>

        <div className="bg-[#EFE7FF] rounded-[22px] px-3.5 divide-y divide-[#DFD2FA] mb-3.5">
          <button
            type="button"
            onClick={() => setActivePanel('parental')}
            className="w-full flex items-center gap-3 py-2.5 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-[#CEBAFF] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-[#0B1941]" strokeWidth={2.3} />
            </div>
            <div className="flex-1">
              <div className="text-[15px] font-extrabold text-[#0B1941]">
                Parental controls
              </div>
              <div className="text-xs font-semibold text-slate-600">
                Manage comments and sharing
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-[#0B1941]" />
          </button>

          <button
            type="button"
            onClick={() => setActivePanel('screentime')}
            className="w-full flex items-center gap-3 py-2.5 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-[#CEBAFF] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-[#0B1941]" strokeWidth={2.3} />
            </div>
            <div className="flex-1">
              <div className="text-[15px] font-extrabold text-[#0B1941]">
                Screen time
              </div>
              <div className="text-xs font-semibold text-slate-600">
                Manage daily limits
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-[#0B1941]" />
          </button>
        </div>

        {/* Help & information */}
        <div className="flex items-center justify-center gap-2 mb-2">
          <SunburstRays side="left" size={18} />
          <h2 className="font-display text-[19px] font-bold text-[#0B1941]">
            Help & information
          </h2>
          <SunburstRays side="right" size={18} />
        </div>

        <div className="bg-[#E1FBE4] rounded-[22px] px-3.5 divide-y divide-[#C8F2CD]">
          <button
            type="button"
            onClick={() => setActivePanel('help')}
            className="w-full flex items-center gap-3 py-2.5 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-[#A7F3A8] flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5 text-[#0B1941]" strokeWidth={2.3} />
            </div>
            <span className="flex-1 text-[15px] font-extrabold text-[#0B1941]">
              Help & support
            </span>
            <ChevronRight className="w-5 h-5 text-[#0B1941]" />
          </button>

          <button
            type="button"
            onClick={() => setActivePanel('privacy')}
            className="w-full flex items-center gap-3 py-2.5 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-[#A7F3A8] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-[#0B1941]" strokeWidth={2.3} />
            </div>
            <span className="flex-1 text-[15px] font-extrabold text-[#0B1941]">
              Privacy policy
            </span>
            <ChevronRight className="w-5 h-5 text-[#0B1941]" />
          </button>
        </div>
      </div>

      <SettingsDetailModal
        activePanel={activePanel}
        onClose={() => setActivePanel(null)}
        onReplayWelcome={onReplayWelcome}
      />
    </div>
  );
};
