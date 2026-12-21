import React, { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ChevronRight,
  Clock,
  FileText,
  Globe,
  HelpCircle,
  PawPrint,
  Shield,
  Volume2,
} from 'lucide-react-native';
import { AppHeader } from '../components/AppHeader';
import { CornerClouds, SunburstRays } from '../components/Decorations';
import { SettingsDetailModal } from '../components/Modals';
import { ANIMAL_PHOTOS, LANGUAGE_LABELS } from '../data/animalsData';
import { useApp } from '../context/AppContext';
import { RootStackParamList } from '../types/animal';

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { settings, updateSettings } = useApp();
  const [activePanel, setActivePanel] = useState<
    'language' | 'parental' | 'screentime' | 'help' | 'privacy' | null
  >(null);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <CornerClouds />
      <AppHeader announceText="Settings. Make learning fun!" />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.titleRow}>
          <SunburstRays side="left" size={24} />
          <Text style={styles.title}>Settings</Text>
          <SunburstRays side="right" size={24} />
        </View>

        {/* Make learning fun banner */}
        <LinearGradient
          colors={['#FFE9AE', '#FFF4CE']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.bannerCard}
        >
          <View style={styles.bannerTextWrap}>
            <Text style={styles.bannerTitle}>Make learning fun!</Text>
            <Text style={styles.bannerSub}>Choose how you explore.</Text>
          </View>
          <Image source={ANIMAL_PHOTOS.redPanda} style={styles.bannerImg} resizeMode="cover" />
        </LinearGradient>

        {/* Sound & learning */}
        <View style={styles.sectionHeader}>
          <SunburstRays side="left" size={20} />
          <Text style={styles.sectionTitle}>Sound & learning</Text>
          <SunburstRays side="right" size={20} />
        </View>

        <View style={styles.whiteCard}>
          <View style={styles.row}>
            <View style={[styles.iconCircle, { backgroundColor: '#FFD629' }]}>
              <Volume2 size={20} color="#0B1941" strokeWidth={2.4} />
            </View>
            <Text style={styles.rowLabel}>Name pronunciation</Text>
            <Switch
              value={settings.namePronunciation}
              onValueChange={(val: boolean) => updateSettings({ namePronunciation: val })}
              trackColor={{ true: '#FF6B00', false: '#CBD5E1' }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={[styles.iconCircle, { backgroundColor: '#BEF264' }]}>
              <PawPrint size={20} color="#0B1941" strokeWidth={2.4} />
            </View>
            <Text style={styles.rowLabel}>Animal sounds</Text>
            <Switch
              value={settings.animalSounds}
              onValueChange={(val: boolean) => updateSettings({ animalSounds: val })}
              trackColor={{ true: '#FF6B00', false: '#CBD5E1' }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.divider} />

          <TouchableOpacity onPress={() => setActivePanel('language')} style={styles.row}>
            <View style={[styles.iconCircle, { backgroundColor: '#93E2FA' }]}>
              <Globe size={20} color="#0B1941" strokeWidth={2.2} />
            </View>
            <Text style={styles.rowLabel}>Language</Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowValue}>{LANGUAGE_LABELS[settings.language].name}</Text>
              <ChevronRight size={20} color="#0B1941" />
            </View>
          </TouchableOpacity>
        </View>

        {/* For parents */}
        <View style={styles.sectionHeader}>
          <SunburstRays side="left" size={20} />
          <Text style={styles.sectionTitle}>For parents</Text>
          <SunburstRays side="right" size={20} />
        </View>

        <View style={styles.lavenderCard}>
          <TouchableOpacity onPress={() => setActivePanel('parental')} style={styles.row}>
            <View style={[styles.iconCircle, { backgroundColor: '#CEBAFF' }]}>
              <Shield size={20} color="#0B1941" strokeWidth={2.3} />
            </View>
            <View style={styles.rowTextStack}>
              <Text style={styles.rowLabel}>Parental controls</Text>
              <Text style={styles.rowSub}>Manage comments and sharing</Text>
            </View>
            <ChevronRight size={20} color="#0B1941" />
          </TouchableOpacity>

          <View style={styles.lavenderDivider} />

          <TouchableOpacity onPress={() => setActivePanel('screentime')} style={styles.row}>
            <View style={[styles.iconCircle, { backgroundColor: '#CEBAFF' }]}>
              <Clock size={20} color="#0B1941" strokeWidth={2.3} />
            </View>
            <View style={styles.rowTextStack}>
              <Text style={styles.rowLabel}>Screen time</Text>
              <Text style={styles.rowSub}>Manage daily limits</Text>
            </View>
            <ChevronRight size={20} color="#0B1941" />
          </TouchableOpacity>
        </View>

        {/* Help & information */}
        <View style={styles.sectionHeader}>
          <SunburstRays side="left" size={20} />
          <Text style={styles.sectionTitle}>Help & information</Text>
          <SunburstRays side="right" size={20} />
        </View>

        <View style={styles.mintCard}>
          <TouchableOpacity onPress={() => setActivePanel('help')} style={styles.row}>
            <View style={[styles.iconCircle, { backgroundColor: '#A7F3A8' }]}>
              <HelpCircle size={20} color="#0B1941" strokeWidth={2.3} />
            </View>
            <Text style={styles.rowLabel}>Help & support</Text>
            <ChevronRight size={20} color="#0B1941" />
          </TouchableOpacity>

          <View style={styles.mintDivider} />

          <TouchableOpacity onPress={() => setActivePanel('privacy')} style={styles.row}>
            <View style={[styles.iconCircle, { backgroundColor: '#A7F3A8' }]}>
              <FileText size={20} color="#0B1941" strokeWidth={2.3} />
            </View>
            <Text style={styles.rowLabel}>Privacy policy</Text>
            <ChevronRight size={20} color="#0B1941" />
          </TouchableOpacity>
        </View>
      </ScrollView>

      <SettingsDetailModal
        activePanel={activePanel}
        onClose={() => setActivePanel(null)}
        onReplayWelcome={() => navigation.replace('Welcome')}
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    color: '#0B1941',
  },
  bannerCard: {
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    height: 112,
    paddingLeft: 16,
    marginBottom: 14,
  },
  bannerTextWrap: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0B1941',
  },
  bannerSub: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3D4B6E',
    marginTop: 2,
  },
  bannerImg: {
    width: 145,
    height: 112,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 8,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0B1941',
  },
  whiteCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F3ECE0',
  },
  lavenderCard: {
    backgroundColor: '#EFE7FF',
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginBottom: 12,
  },
  mintCard: {
    backgroundColor: '#E1FBE4',
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: '#0B1941',
  },
  rowTextStack: {
    flex: 1,
  },
  rowSub: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rowValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0B1941',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1EAE0',
  },
  lavenderDivider: {
    height: 1,
    backgroundColor: '#DFD2FA',
  },
  mintDivider: {
    height: 1,
    backgroundColor: '#C8F2CD',
  },
});
