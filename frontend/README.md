# Animal Names Generator (React Native + Expo + TypeScript)

Complete Android mobile application with interactive discovery, 3-second splash video with voice on, auto-sliding infinite animal photo galleries, category explorer, saved gallery, and parental/learning settings.

## Run Locally on Android

```bash
cd expo-app
npm install
npx expo start --android
```

## Build & Push to Your Expo Account (EAS Build)

`eas.json` is pre-configured with `development`, `preview` (installable Android APK), and `production` (Play Store AAB) profiles.

1. Install dependencies and EAS CLI:
   ```bash
   cd expo-app
   npm install
   npm install -g eas-cli
   ```
2. Log in to your Expo account and link the project:
   ```bash
   eas login
   eas init
   ```
3. Create an Android APK build on Expo's cloud servers (linked to your Expo account):
   ```bash
   eas build --platform android --profile preview
   ```
   Or build a Play Store `.aab` bundle:
   ```bash
   eas build --platform android --profile production
   ```
4. Publish an OTA update to Expo:
   ```bash
   eas update --branch preview --message "Initial release"
   ```
