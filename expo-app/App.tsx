import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { Audio, Video, ResizeMode } from 'expo-av';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from './src/context/AppContext';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: false }).catch(() => {});
    const timer = setTimeout(() => setShowSplash(false), 3200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" backgroundColor="#FFFDF5" />
        {showSplash ? (
          <View style={styles.splash}>
            <Video
              source={require('./assets/videos/splash_welcome.mp4')}
              style={StyleSheet.absoluteFill}
              resizeMode={ResizeMode.COVER}
              shouldPlay
              isLooping={false}
              isMuted={false}
              useNativeControls={false}
            />
        </View>
        ) : <AppNavigator />}
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ splash: { flex: 1, backgroundColor: '#FFFDF5' } });
