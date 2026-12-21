import React from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight, PawPrint, Shuffle, Volume2 } from 'lucide-react-native';
import { AppHeader } from '../components/AppHeader';
import { CornerClouds, SunburstRays } from '../components/Decorations';
import { AnimalArtwork } from '../components/AnimalArtwork';
import { ANIMALS, ANIMAL_PHOTOS } from '../data/animalsData';
import { useApp } from '../context/AppContext';
import { triggerAnimalAudioNative } from '../utils/audio';
import { RootStackParamList } from '../types/animal';

export const DiscoverScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { settings } = useApp();

  const elephant = ANIMALS.find((a) => a.id === 'elephant')!;
  const penguin = ANIMALS.find((a) => a.id === 'penguin')!;
  const chameleon = ANIMALS.find((a) => a.id === 'chameleon')!;

  const handleSurpriseMe = () => {
    const random = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
    navigation.navigate('AnimalDiscovery', {
      categoryId: random.categoryId,
      initialAnimalId: random.id,
    });
  };

  const handlePlayElephant = () => {
<<<<<<< HEAD
    triggerAnimalAudioNative(elephant.id, elephant.translations[settings.language], {
=======
    triggerAnimalAudioNative(elephant.translations[settings.language], elephant.soundType, {
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
      globalMuted: settings.globalMuted,
      namePronunciation: settings.namePronunciation,
      animalSounds: settings.animalSounds,
      language: settings.language,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <CornerClouds />
      <AppHeader announceText="Discover animals. Meet a new animal today!" />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.headerTextWrap}>
          <View style={styles.titleRow}>
            <SunburstRays side="left" size={24} />
            <Text style={styles.title}>Discover animals</Text>
            <SunburstRays side="right" size={24} />
          </View>
          <Text style={styles.subtitle}>Meet a new animal today!</Text>
        </View>

        {/* Surprise Me Red Panda Banner */}
        <LinearGradient
          colors={['#BEF5E1', '#D9FBE8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.surpriseCard}
        >
          <View style={styles.surpriseLeft}>
            <Text style={styles.surpriseTitle}>Surprise me!</Text>
            <TouchableOpacity
              onPress={handleSurpriseMe}
              activeOpacity={0.85}
              style={styles.surpriseBtn}
            >
              <Shuffle size={18} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={styles.surpriseBtnText}>Discover a{'\n'}random animal</Text>
            </TouchableOpacity>
          </View>
          <Image source={ANIMAL_PHOTOS.redPanda} style={styles.redPandaImg} resizeMode="cover" />
        </LinearGradient>

        {/* Animal of the Day */}
        <View style={styles.sectionHeader}>
          <SunburstRays side="left" size={20} />
          <Text style={styles.sectionTitle}>Animal of the day</Text>
          <SunburstRays side="right" size={20} />
        </View>

        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() =>
            navigation.navigate('AnimalDiscovery', {
              categoryId: elephant.categoryId,
              initialAnimalId: elephant.id,
            })
          }
          style={styles.dailyCard}
        >
          <Image source={ANIMAL_PHOTOS.elephant} style={styles.dailyImg} resizeMode="cover" />
          <View style={styles.dailyFooter}>
            <View style={styles.dailyLeft}>
              <Text style={styles.dailyName}>{elephant.translations[settings.language]}</Text>
              <TouchableOpacity onPress={handlePlayElephant} style={styles.smallSpeaker}>
                <Volume2 size={18} color="#0B1941" strokeWidth={2.4} />
              </TouchableOpacity>
            </View>
            <View style={styles.dailyDivider} />
            <View style={styles.dailyRight}>
              <PawPrint size={16} color="#0B1941" />
              <Text style={styles.dailyCategory}>Wild Animals</Text>
              <ChevronRight size={18} color="#0B1941" />
            </View>
          </View>
        </TouchableOpacity>

        {/* You might like */}
        <View style={styles.sectionHeader}>
          <SunburstRays side="left" size={20} />
          <Text style={styles.sectionTitle}>You might like</Text>
          <SunburstRays side="right" size={20} />
        </View>

        <View style={styles.likeRow}>
          {[penguin, chameleon].map((animal) => (
            <TouchableOpacity
              key={animal.id}
              activeOpacity={0.86}
              onPress={() =>
                navigation.navigate('AnimalDiscovery', {
                  categoryId: animal.categoryId,
                  initialAnimalId: animal.id,
                })
              }
              style={styles.miniCard}
            >
              <AnimalArtwork animal={animal} variant="portrait" height={116} />
              <View
                style={[
                  styles.miniLabelBar,
                  { backgroundColor: animal.id === 'penguin' ? '#CBEBFD' : '#CBEFB8' },
                ]}
              >
                <Text style={styles.miniLabel}>{animal.translations[settings.language]}</Text>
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
    fontSize: 28,
    fontWeight: '900',
    color: '#0B1941',
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3D4B6E',
  },
  surpriseCard: {
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    height: 132,
    paddingLeft: 16,
    marginBottom: 16,
  },
  surpriseLeft: {
    flex: 1,
    gap: 10,
  },
  surpriseTitle: {
    fontSize: 23,
    fontWeight: '900',
    color: '#0B1941',
  },
  surpriseBtn: {
    backgroundColor: '#FF6B00',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
  },
  surpriseBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 16,
  },
  redPandaImg: {
    width: 148,
    height: 132,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 21,
    fontWeight: '900',
    color: '#0B1941',
  },
  dailyCard: {
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#FFF3C4',
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#0B1941',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
  },
  dailyImg: {
    width: '100%',
    height: 185,
  },
  dailyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFF0BA',
  },
  dailyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dailyName: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0B1941',
  },
  smallSpeaker: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFC82C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dailyDivider: {
    width: 1.5,
    height: 22,
    backgroundColor: '#E8C55B',
  },
  dailyRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dailyCategory: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0B1941',
  },
  likeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  miniCard: {
    flex: 1,
    borderRadius: 22,
    overflow: 'hidden',
  },
  miniLabelBar: {
    paddingVertical: 9,
    alignItems: 'center',
  },
  miniLabel: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0B1941',
  },
});
