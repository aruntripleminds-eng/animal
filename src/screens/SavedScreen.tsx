import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Bookmark, Filter } from 'lucide-react-native';
import { AppHeader } from '../components/AppHeader';
import { CornerClouds, SunburstRays } from '../components/Decorations';
import { AnimalArtwork } from '../components/AnimalArtwork';
import { SearchFilterModal } from '../components/Modals';
import { ANIMALS, CATEGORIES } from '../data/animalsData';
import { useApp } from '../context/AppContext';
import { CategoryId, RootStackParamList } from '../types/animal';

export const SavedScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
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
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <CornerClouds />
      <AppHeader announceText="Saved animals. Your favourite animals in one place." />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.headerTextWrap}>
          <View style={styles.titleRow}>
            <SunburstRays side="left" size={24} />
            <Text style={styles.title}>Saved animals</Text>
            <SunburstRays side="right" size={24} />
          </View>
          <Text style={styles.subtitle}>Your favourite animals in one place</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{savedIds.length} saved</Text>
          </View>
        </View>

        {/* Filter Chips + Funnel Search Button */}
        <View style={styles.filterRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
            {filterChips.map((chip) => {
              const active = selectedFilter === chip.id;
              return (
                <TouchableOpacity
                  key={chip.id}
                  onPress={() => setSelectedFilter(chip.id)}
                  style={[styles.filterPill, active ? styles.filterPillActive : styles.filterPillInactive]}
                >
                  <Text style={[styles.filterText, active && styles.filterTextActive]}>
                    {chip.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <View style={styles.filterDivider} />
          <TouchableOpacity onPress={() => setSearchOpen(true)} style={styles.funnelBtn}>
            <Filter size={18} color="#0B1941" strokeWidth={2.4} />
          </TouchableOpacity>
        </View>

        {/* 2-Column Grid */}
        {savedAnimals.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Bookmark size={24} color="#0B1941" strokeWidth={2.3} />
            </View>
            <Text style={styles.emptyTitle}>
              {savedIds.length === 0
                ? 'No saved animals yet'
                : 'No saved animals in this category'}
            </Text>
            <Text style={styles.emptySub}>
              {savedIds.length === 0
                ? 'Tap the Save bookmark button on any animal card to keep your favorites here.'
                : 'Try selecting All or bookmark an animal from this category.'}
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {savedAnimals.map((animal) => {
              const cat = CATEGORIES.find((c) => c.id === animal.categoryId);
              return (
                <TouchableOpacity
                  key={animal.id}
                  activeOpacity={0.86}
                  onPress={() =>
                    navigation.navigate('AnimalDiscovery', {
                      categoryId: animal.categoryId,
                      initialAnimalId: animal.id,
                    })
                  }
                  style={styles.savedCard}
                >
                  <View style={styles.artWrap}>
                    <AnimalArtwork animal={animal} variant="portrait" height={134} />
                    <TouchableOpacity
                      onPress={() => toggleSave(animal.id)}
                      style={styles.bookmarkBadge}
                      activeOpacity={0.8}
                    >
                      <Bookmark size={17} color="#0B1941" fill="#0B1941" />
                    </TouchableOpacity>
                  </View>
                  <View style={[styles.nameBar, { backgroundColor: cat?.labelBg || '#FFE89E' }]}>
                    <Text style={styles.animalName}>{animal.translations[settings.language]}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      <SearchFilterModal
        visible={searchOpen}
        onSelectAnimal={(animal) =>
          navigation.navigate('AnimalDiscovery', {
            categoryId: animal.categoryId,
            initialAnimalId: animal.id,
          })
        }
        onClose={() => setSearchOpen(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFDF5',
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingBottom: 24,
  },
  headerTextWrap: {
    alignItems: 'center',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    color: '#0B1941',
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3D4B6E',
    marginTop: 2,
  },
  countPill: {
    marginTop: 8,
    backgroundColor: '#FFE89E',
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderRadius: 16,
  },
  countPillText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0B1941',
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  chipsScroll: {
    gap: 8,
    paddingRight: 8,
  },
  filterPill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 18,
  },
  filterPillActive: {
    backgroundColor: '#FF6B00',
  },
  filterPillInactive: {
    backgroundColor: '#FFEFAA',
  },
  filterText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0B1941',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  filterDivider: {
    width: 1.5,
    height: 24,
    backgroundColor: '#F1D47B',
    marginHorizontal: 8,
  },
  funnelBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFEFAA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  savedCard: {
    width: '48.4%',
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#0B1941',
    shadowOpacity: 0.07,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
  },
  artWrap: {
    height: 134,
    position: 'relative',
  },
  bookmarkBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFC82C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameBar: {
    paddingVertical: 9,
    alignItems: 'center',
  },
  animalName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0B1941',
  },
  emptyCard: {
    backgroundColor: '#FFF8E6',
    borderRadius: 22,
    padding: 24,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#F5E7BC',
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFE89E',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0B1941',
  },
  emptySub: {
    fontSize: 13,
    color: '#3D4B6E',
    textAlign: 'center',
    marginTop: 6,
  },
});
