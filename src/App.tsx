/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { BottomTabBar, TabKey } from './components/BottomTabBar';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { CategoriesScreen } from './screens/CategoriesScreen';
import { AnimalDiscoveryScreen } from './screens/AnimalDiscoveryScreen';
import { DiscoverScreen } from './screens/DiscoverScreen';
import { SavedScreen } from './screens/SavedScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { CategoryId } from './types/animal';
import { Clock } from 'lucide-react';

type RouteState =
  | { name: 'welcome' }
  | { name: 'tabs'; tab: TabKey }
  | { name: 'discovery'; categoryId: CategoryId; animalId?: string; returnTab: TabKey };

const MobileShell: React.FC = () => {
  const [route, setRoute] = useState<RouteState>({ name: 'welcome' });
  const { isScreenTimeLimitReached, resetUsedScreenTime } = useApp();

  const currentTab: TabKey =
    route.name === 'tabs'
      ? route.tab
      : route.name === 'discovery'
      ? route.returnTab
      : 'categories';

  const openCategory = (categoryId: CategoryId) => {
    setRoute({ name: 'discovery', categoryId, returnTab: 'categories' });
  };

  const openAnimal = (categoryId: CategoryId, animalId: string, fromTab: TabKey) => {
    setRoute({ name: 'discovery', categoryId, animalId, returnTab: fromTab });
  };

  return (
    <div className="min-h-screen w-full bg-[#EFE9DA] flex items-center justify-center sm:p-6">
      {/* Responsive Android Device Canvas */}
      <div className="relative w-full h-dvh sm:w-[412px] sm:h-[min(844px,92vh)] bg-[#FFFDF5] sm:rounded-[42px] sm:border-[10px] sm:border-[#1E2436] sm:shadow-2xl flex flex-col overflow-hidden">
        {route.name === 'welcome' && (
          <WelcomeScreen
            onFinish={() => setRoute({ name: 'tabs', tab: 'categories' })}
          />
        )}

        {route.name === 'tabs' && (
          <>
            {route.tab === 'categories' && (
              <CategoriesScreen onSelectCategory={openCategory} />
            )}
            {route.tab === 'discover' && (
              <DiscoverScreen
                onOpenAnimal={(catId, animalId) =>
                  openAnimal(catId, animalId, 'discover')
                }
              />
            )}
            {route.tab === 'saved' && (
              <SavedScreen
                onOpenAnimal={(catId, animalId) =>
                  openAnimal(catId, animalId, 'saved')
                }
              />
            )}
            {route.tab === 'settings' && (
              <SettingsScreen
                onReplayWelcome={() => setRoute({ name: 'welcome' })}
              />
            )}
            <BottomTabBar
              activeTab={route.tab}
              onSelectTab={(tab) => setRoute({ name: 'tabs', tab })}
            />
          </>
        )}

        {route.name === 'discovery' && (
          <>
            <AnimalDiscoveryScreen
              categoryId={route.categoryId}
              initialAnimalId={route.animalId}
              onBack={() => setRoute({ name: 'tabs', tab: route.returnTab })}
              onChangeCategory={(catId) =>
                setRoute({
                  name: 'discovery',
                  categoryId: catId,
                  returnTab: route.returnTab,
                })
              }
            />
            <BottomTabBar
              activeTab={currentTab}
              onSelectTab={(tab) => setRoute({ name: 'tabs', tab })}
            />
          </>
        )}

        {/* Screen Time Daily Limit Gate */}
        {isScreenTimeLimitReached && (
          <div className="absolute inset-0 z-50 bg-[#0B1941]/75 backdrop-blur-xs flex items-center justify-center p-6">
            <div className="bg-[#FFFDF5] rounded-3xl p-6 text-center space-y-3 shadow-xl">
              <div className="w-12 h-12 rounded-full bg-[#FFE89E] flex items-center justify-center mx-auto">
                <Clock className="w-6 h-6 text-[#0B1941]" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#0B1941]">
                Time for a break!
              </h2>
              <p className="text-sm text-[#3D4B6E]">
                You’ve reached today’s daily exploration limit set in Settings → Screen time.
              </p>
              <button
                type="button"
                onClick={resetUsedScreenTime}
                className="w-full bg-[#FF6B00] text-white font-extrabold text-sm py-3 rounded-2xl cursor-pointer"
              >
                Extend Today’s Time
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MobileShell />
    </AppProvider>
  );
}
