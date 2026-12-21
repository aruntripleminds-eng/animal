import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ResizeMode, Video } from 'expo-av';
import { RootStackParamList } from '../types/animal';

type Props = NativeStackScreenProps<RootStackParamList, 'Welcome'>;

const SPLASH_DURATION_MS = 3000;
const SPLASH_VIDEO = require('../../assets/videos/splash_welcome.mp4');

export const WelcomeScreen: React.FC<Props> = ({ navigation }) => {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const navigatedRef = useRef(false);

  const enterApp = () => {
    if (navigatedRef.current) return;
    navigatedRef.current = true;
    navigation.replace('MainTabs');
  };

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }).start();
    }, SPLASH_DURATION_MS - 280);

    const finishTimer = setTimeout(() => {
      enterApp();
    }, SPLASH_DURATION_MS);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(finishTimer);
    };
  }, [fadeAnim]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <Animated.View style={[styles.flex, { opacity: fadeAnim }]}>
        <TouchableOpacity activeOpacity={0.98} onPress={enterApp} style={styles.container}>
          <Video
            source={SPLASH_VIDEO}
            style={styles.video}
            resizeMode={ResizeMode.COVER}
            shouldPlay
            isLooping={false}
            isMuted={false}
            volume={1.0}
          />
          <View style={styles.skipPill} pointerEvents="none">
            <Text style={styles.skipText}>Tap to skip</Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFDF5',
  },
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#FFFDF5',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  skipPill: {
    position: 'absolute',
    bottom: 18,
    alignSelf: 'center',
    backgroundColor: 'rgba(255, 253, 245, 0.85)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 14,
  },
  skipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3D4B6E',
  },
});
