import React, { useEffect, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader } from '../components/AppHeader';
import { CornerClouds, SunburstRays } from '../components/Decorations';
import { CATEGORIES, ANIMALS } from '../data/animalsData';
import { CategoryInfo, RootStackParamList } from '../types/animal';
import { AnimalArtwork } from '../components/AnimalArtwork';
import { appApi } from '../services/api';

export const CategoriesScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [categories, setCategories] = useState<CategoryInfo[]>(CATEGORIES);

  useEffect(() => {
    let active = true;
    appApi.categories().then((response: any) => {
      const rows = Array.isArray(response) ? response : response?.categories;
      if (!active || !Array.isArray(rows) || !rows.length) return;
      setCategories(rows.map((cat: any) => {
        const local = CATEGORIES.find((item) => item.id === cat.slug);
        return { ...local, id: cat.slug || String(cat.id), name: cat.name || local?.name || '', shortName: cat.name || local?.shortName || '', subtitle: cat.description || local?.subtitle || '', cardBg: cat.color || local?.cardBg || '#FFF0D5', labelBg: cat.color || local?.labelBg || '#FFF0D5', accentColor: cat.color || local?.accentColor || '#3EC27F' } as CategoryInfo;
      }));
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const openCategory = (cat: CategoryInfo) => {
    navigation.navigate('AnimalDiscovery', { categoryId: cat.id });
  };

  const renderIllustration = (cat: CategoryInfo, height: number) => {
    if (cat.photoAsset) {
      return <Image source={cat.photoAsset} style={{ width: '100%', height }} resizeMode="cover" />;
    }
    const sample = ANIMALS.find((a) => a.categoryId === cat.id);
    if (!sample) return null;
    return <AnimalArtwork animal={sample} variant="portrait" height={height} />;
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <CornerClouds />
      <AppHeader announceText="Explore animals. Choose a category." />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Title Row */}
        <View style={styles.titleWrap}>
          <View style={styles.titleRow}>
            <SunburstRays side="left" size={24} />
            <Text style={styles.title}>Explore animals</Text>
            <SunburstRays side="right" size={24} />
          </View>
          <Text style={styles.subtitle}>Choose a category</Text>
        </View>

        {/* Every published category from the live admin API */}
        <View style={styles.grid}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              activeOpacity={0.86}
              onPress={() => openCategory(cat)}
              style={[styles.card, { backgroundColor: cat.cardBg }]}
            >
              <View style={styles.cardImageWrap}>{renderIllustration(cat, 118)}</View>
              <View style={[styles.labelBar, { backgroundColor: cat.labelBg }]}>
                <Text style={styles.cardLabel}>{cat.name}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

      </ScrollView>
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
  titleWrap: {
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 14,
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
    fontSize: 16,
    fontWeight: '700',
    color: '#3D4B6E',
    marginTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  card: {
    width: '48.4%',
    borderRadius: 22,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#0B1941',
    shadowOpacity: 0.07,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
  },
  cardImageWrap: {
    height: 118,
    overflow: 'hidden',
  },
  labelBar: {
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  cardLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0B1941',
  },
  wideCard: {
    marginTop: 12,
    borderRadius: 22,
    height: 108,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#0B1941',
    shadowOpacity: 0.07,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
  },
  wideArt: {
    width: '56%',
    height: '100%',
    overflow: 'hidden',
  },
  wideLabelWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 14,
  },
  wideLabel: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0B1941',
  },
});
