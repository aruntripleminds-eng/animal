import React from 'react';
import { Bookmark, Compass, LayoutGrid, Settings } from 'lucide-react';

export type TabKey = 'categories' | 'discover' | 'saved' | 'settings';

interface BottomTabBarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
}

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    {
      key: 'categories',
      label: 'Categories',
      icon: <LayoutGrid className="w-[21px] h-[21px]" strokeWidth={2.2} />,
    },
    {
      key: 'discover',
      label: 'Discover',
      icon: <Compass className="w-[21px] h-[21px]" strokeWidth={2.2} />,
    },
    {
      key: 'saved',
      label: 'Saved',
      icon: <Bookmark className="w-[21px] h-[21px]" strokeWidth={2.2} />,
    },
    {
      key: 'settings',
      label: 'Settings',
      icon: <Settings className="w-[21px] h-[21px]" strokeWidth={2.2} />,
    },
  ];

  return (
    <nav
      aria-label="Primary"
      className="bg-white border-t border-slate-200 px-2.5 py-1.5 flex items-center justify-around shrink-0"
    >
      {tabs.map((tab) => {
        const active = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onSelectTab(tab.key)}
            className={`flex-1 flex flex-col items-center justify-center py-1.5 rounded-full transition-colors cursor-pointer ${
              active
                ? 'bg-[#FF6B00] text-white'
                : 'text-[#0B1941] hover:bg-amber-50'
            }`}
          >
            {tab.icon}
            <span className="text-[11px] font-extrabold leading-tight mt-0.5">
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
