import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Volume2, VolumeX } from 'lucide-react-native';
import { PawLogo } from './Decorations';
import { useApp } from '../context/AppContext';
import { speakTextNative } from '../utils/audio';

interface AppHeaderProps {
  announceText?: string;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ announceText = 'Animal Names Generator' }) => {
  const { settings, updateSettings } = useApp();

  const handleToggleSound = () => {
    const nextMuted = !settings.globalMuted;
    updateSettings({ globalMuted: nextMuted });
    if (!nextMuted && settings.namePronunciation) {
      speakTextNative(announceText, settings.language);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <PawLogo size={42} />
        <View style={styles.brandTextWrap}>
          <Text style={styles.brandTitle}>Animal Names</Text>
          <Text style={styles.brandTitle}>Generator</Text>
        </View>
      </View>

      <TouchableOpacity
        accessibilityLabel={settings.globalMuted ? 'Unmute app audio' : 'Mute app audio'}
        activeOpacity={0.8}
        onPress={handleToggleSound}
        style={[styles.soundBtn, settings.globalMuted && styles.soundBtnMuted]}
      >
        {settings.globalMuted ? (
          <VolumeX size={20} color="#0B1941" strokeWidth={2.5} />
        ) : (
          <Volume2 size={20} color="#0B1941" strokeWidth={2.5} />
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandTextWrap: {
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 17,
    lineHeight: 19,
    fontWeight: '800',
    color: '#0B1941',
  },
  soundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFC82C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundBtnMuted: {
    backgroundColor: '#E5DEC9',
  },
});
