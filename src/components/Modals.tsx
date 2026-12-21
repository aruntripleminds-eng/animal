import React, { useState } from 'react';
import { Check, Copy, Lock, Search, Share2, X } from 'lucide-react';
import { AnimalItem, AppLanguage, CategoryId } from '../types/animal';
import { ANIMALS, CATEGORIES, LANGUAGE_LABELS } from '../data/animalsData';
import { useApp } from '../context/AppContext';

export const CommentsModal: React.FC<{
  animal: AnimalItem | null;
  onClose: () => void;
}> = ({ animal, onClose }) => {
  const { commentsByAnimal, addComment, settings } = useApp();
  const [author, setAuthor] = useState('');
  const [text, setText] = useState('');

  if (!animal) return null;
  const comments = commentsByAnimal[animal.id] || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (addComment(animal.id, author, text)) {
      setText('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1941]/45 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-[390px] bg-[#FFFDF5] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-lg font-bold text-[#0B1941]">
            Comments on {animal.translations[settings.language]} ({comments.length})
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F3EFE4] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#0B1941]" />
          </button>
        </div>

        {!settings.parentalControls.allowComments ? (
          <div className="py-8 text-center space-y-2">
            <Lock className="w-7 h-7 text-violet-600 mx-auto" />
            <div className="font-bold text-[#0B1941]">Comments turned off</div>
            <p className="text-xs text-[#3D4B6E]">
              A parent disabled commenting in Settings → Parental controls.
            </p>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 mb-3">
              {comments.length === 0 ? (
                <p className="text-center text-sm text-slate-500 py-6">
                  No comments yet. Be the first explorer to leave a note!
                </p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className="bg-white rounded-2xl p-3 border border-[#F1E9D4]"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-extrabold text-[#0B1941]">
                        {c.author}
                      </span>
                      <span className="text-[11px] text-slate-400">{c.createdAt}</span>
                    </div>
                    <p className="text-sm text-[#3D4B6E]">{c.text}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-2">
              <input
                type="text"
                placeholder="Your name (optional)"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full bg-white border border-[#E5DEC9] rounded-xl px-3 py-2 text-sm text-[#0B1941] focus:outline-none focus:border-[#FF6B00]"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder={`Write something fun about ${animal.name}...`}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="flex-1 bg-white border border-[#E5DEC9] rounded-xl px-3 py-2 text-sm text-[#0B1941] focus:outline-none focus:border-[#FF6B00]"
                />
                <button
                  type="submit"
                  className="bg-[#FF6B00] text-white font-extrabold text-sm px-4 rounded-xl cursor-pointer hover:bg-[#e56000]"
                >
                  Post
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export const ShareModal: React.FC<{
  animal: AnimalItem | null;
  onClose: () => void;
}> = ({ animal, onClose }) => {
  const { settings } = useApp();
  const [copied, setCopied] = useState(false);

  if (!animal) return null;
  const translatedName = animal.translations[settings.language];
  const shareText = `${translatedName} (${animal.categoryLabel}) — ${animal.tagline}. Habitat: ${animal.habitat}. Fun fact: ${animal.funFacts[0]}`;

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Meet ${translatedName}!`,
          text: shareText,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1941]/45 flex items-center justify-center p-4">
      <div className="w-full max-w-[360px] bg-[#FFFDF5] rounded-3xl p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-lg font-bold text-[#0B1941]">
            Share {translatedName}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F3EFE4] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#0B1941]" />
          </button>
        </div>

        {!settings.parentalControls.allowSharing ? (
          <div className="py-6 text-center space-y-2">
            <Lock className="w-7 h-7 text-violet-600 mx-auto" />
            <div className="font-bold text-[#0B1941]">Sharing turned off</div>
            <p className="text-xs text-[#3D4B6E]">
              Sharing is managed by a parent in Settings → Parental controls.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="bg-[#FFF5D6] rounded-2xl p-4">
              <div className="font-display text-xl font-bold text-[#0B1941]">
                {translatedName}
              </div>
              <div className="text-xs font-semibold text-[#3D4B6E] mt-0.5">
                {animal.tagline}
              </div>
              <p className="text-xs font-semibold text-[#0B1941] mt-2">
                {animal.funFacts[0]}
              </p>
            </div>
            <button
              type="button"
              onClick={handleShare}
              className="w-full bg-[#FF6B00] text-white font-extrabold text-sm py-3 rounded-2xl flex items-center justify-center gap-2 cursor-pointer hover:bg-[#e56000]"
            >
              {copied ? <Copy className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              {copied ? 'Copied Animal Card!' : 'Share Animal Card'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const CategoryPickerModal: React.FC<{
  open: boolean;
  selectedId: CategoryId;
  onSelect: (id: CategoryId) => void;
  onClose: () => void;
}> = ({ open, selectedId, onSelect, onClose }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-[#0B1941]/45 flex items-center justify-center p-4">
      <div className="w-full max-w-[360px] bg-[#FFFDF5] rounded-3xl p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-lg font-bold text-[#0B1941]">
            Switch Category
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F3EFE4] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#0B1941]" />
          </button>
        </div>
        <div className="space-y-2">
          {CATEGORIES.map((cat) => {
            const active = cat.id === selectedId;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  onSelect(cat.id);
                  onClose();
                }}
                style={{ backgroundColor: active ? cat.cardBg : '#FFF8E6' }}
                className="w-full flex items-center justify-between px-4 py-2.5 rounded-2xl text-left font-bold text-[#0B1941] cursor-pointer hover:brightness-95"
              >
                <span>{cat.name}</span>
                {active && <Check className="w-4 h-4 text-[#0B1941]" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const SearchFilterModal: React.FC<{
  open: boolean;
  onSelectAnimal: (animal: AnimalItem) => void;
  onClose: () => void;
}> = ({ open, onSelectAnimal, onClose }) => {
  const { settings } = useApp();
  const [query, setQuery] = useState('');
  const [dietFilter, setDietFilter] = useState('All');

  if (!open) return null;

  const diets = ['All', 'Herbivore', 'Carnivore', 'Omnivore', 'Insectivore'];

  const results = ANIMALS.filter((a) => {
    const matchesDiet = dietFilter === 'All' || a.diet === dietFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      a.name.toLowerCase().includes(q) ||
      a.translations[settings.language].toLowerCase().includes(q) ||
      a.habitat.toLowerCase().includes(q) ||
      a.categoryLabel.toLowerCase().includes(q);
    return matchesDiet && matchesQuery;
  });

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1941]/45 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-[390px] bg-[#FFFDF5] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl max-h-[82vh] flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-lg font-bold text-[#0B1941]">
            Search & Filter Animals
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F3EFE4] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#0B1941]" />
          </button>
        </div>

        <div className="flex items-center gap-2 bg-white border border-[#E5DEC9] rounded-2xl px-3 py-2 mb-3">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search name, habitat, or category..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 text-sm text-[#0B1941] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-2 shrink-0">
          {diets.map((diet) => (
            <button
              key={diet}
              type="button"
              onClick={() => setDietFilter(diet)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                dietFilter === diet
                  ? 'bg-[#FF6B00] text-white'
                  : 'bg-[#FFEFAA] text-[#0B1941]'
              }`}
            >
              {diet}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#F1E9D4]">
          {results.length === 0 ? (
            <p className="text-center text-sm text-slate-500 py-8">
              No matching animals found. Try another search!
            </p>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectAnimal(item);
                  onClose();
                }}
                className="w-full flex items-center gap-3 py-2 text-left cursor-pointer hover:bg-amber-50/50 px-1 rounded-xl"
              >
                <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#F3EFE4] shrink-0">
                  {item.photoUrl && (
                    <img
                      src={item.photoUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-extrabold text-sm text-[#0B1941] truncate">
                    {item.translations[settings.language]}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {item.categoryLabel} · {item.habitat} · {item.diet}
                  </div>
                </div>
                <span className="text-xs font-extrabold text-[#FF6B00] shrink-0">Open</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const SettingsDetailModal: React.FC<{
  activePanel: 'language' | 'parental' | 'screentime' | 'help' | 'privacy' | null;
  onClose: () => void;
  onReplayWelcome: () => void;
}> = ({ activePanel, onClose, onReplayWelcome }) => {
  const {
    settings,
    updateSettings,
    updateParentalControls,
    updateScreenTimeLimit,
    resetUsedScreenTime,
  } = useApp();

  if (!activePanel) return null;

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}m ${rem}s`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1941]/45 flex items-center justify-center p-4">
      <div className="w-full max-w-[360px] bg-[#FFFDF5] rounded-3xl p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-lg font-bold text-[#0B1941]">
            {activePanel === 'language' && 'Choose Language'}
            {activePanel === 'parental' && 'Parental Controls'}
            {activePanel === 'screentime' && 'Daily Screen Time'}
            {activePanel === 'help' && 'Help & Support'}
            {activePanel === 'privacy' && 'Privacy Policy'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F3EFE4] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#0B1941]" />
          </button>
        </div>

        {activePanel === 'language' && (
          <div className="space-y-2">
            {(Object.keys(LANGUAGE_LABELS) as AppLanguage[]).map((lang) => {
              const info = LANGUAGE_LABELS[lang];
              const selected = settings.language === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    updateSettings({ language: lang });
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-2xl font-bold text-sm text-[#0B1941] cursor-pointer ${
                    selected ? 'bg-[#FFE89E]' : 'bg-[#FFF8E6]'
                  }`}
                >
                  <span>
                    {info.name} ({info.native})
                  </span>
                  {selected && <Check className="w-4 h-4" />}
                </button>
              );
            })}
          </div>
        )}

        {activePanel === 'parental' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-extrabold text-sm text-[#0B1941]">Allow Comments</div>
                <div className="text-xs text-[#3D4B6E]">
                  Let explorers write notes on animals
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateParentalControls({
                    allowComments: !settings.parentalControls.allowComments,
                  })
                }
                className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
                  settings.parentalControls.allowComments ? 'bg-[#FF6B00]' : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    settings.parentalControls.allowComments ? 'translate-x-5' : ''
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-extrabold text-sm text-[#0B1941]">Allow Sharing</div>
                <div className="text-xs text-[#3D4B6E]">
                  Enable share cards with family
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateParentalControls({
                    allowSharing: !settings.parentalControls.allowSharing,
                  })
                }
                className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
                  settings.parentalControls.allowSharing ? 'bg-[#FF6B00]' : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    settings.parentalControls.allowSharing ? 'translate-x-5' : ''
                  }`}
                />
              </button>
            </div>
          </div>
        )}

        {activePanel === 'screentime' && (
          <div className="space-y-3">
            <div className="bg-[#FFF5D6] rounded-2xl p-3.5">
              <div className="text-xs font-semibold text-[#3D4B6E]">
                Today’s exploration time
              </div>
              <div className="font-display text-2xl font-bold text-[#0B1941] tabular-nums">
                {formatDuration(settings.screenTime.usedSecondsToday)}
              </div>
            </div>
            <div className="text-sm font-extrabold text-[#0B1941]">Daily Limit</div>
            <div className="flex flex-wrap gap-2">
              {[0, 15, 30, 45, 60].map((mins) => {
                const active = settings.screenTime.dailyLimitMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => updateScreenTimeLimit(mins)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold cursor-pointer ${
                      active ? 'bg-[#FF6B00] text-white' : 'bg-[#FFEFAA] text-[#0B1941]'
                    }`}
                  >
                    {mins === 0 ? 'Unlimited' : `${mins} min`}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={resetUsedScreenTime}
              className="w-full py-2.5 rounded-2xl bg-[#F3EFE4] font-bold text-xs text-[#0B1941] cursor-pointer"
            >
              Reset Today’s Timer
            </button>
          </div>
        )}

        {activePanel === 'help' && (
          <div className="space-y-2.5 text-sm text-[#3D4B6E]">
            <p>• Tap any category on Categories to open a continuous vertical animal feed.</p>
            <p>• Tap or swipe left/right on an animal photo to inspect all 3 gallery cards.</p>
            <p>• Tap the yellow speaker button next to any animal name to hear its sound and pronunciation.</p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onReplayWelcome();
              }}
              className="w-full mt-2 bg-[#FF6B00] text-white font-extrabold text-sm py-3 rounded-2xl cursor-pointer"
            >
              Replay Welcome Screen
            </button>
          </div>
        )}

        {activePanel === 'privacy' && (
          <div className="space-y-2.5 text-sm text-[#3D4B6E]">
            <p>
              Animal Names Generator stores likes, saved favorites, comments, and learning preferences locally on your device.
            </p>
            <p>
              No personal data, location, or microphone recordings are collected or shared externally.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
