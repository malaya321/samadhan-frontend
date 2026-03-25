# SAMADHAN Mobile App — React Native CLI Setup Guide

## Prerequisites

| Tool          | Version     | Install command |
|---------------|-------------|-----------------|
| Node.js       | ≥ 18        | https://nodejs.org |
| npm           | ≥ 9         | Bundled with Node |
| React Native  | 0.74.3      | Installed by package.json |
| Java (JDK)    | 17          | https://adoptium.net |
| Android Studio| Latest      | https://developer.android.com/studio |
| Xcode         | ≥ 15 (iOS) | Mac App Store |
| CocoaPods     | Latest (iOS)| `sudo gem install cocoapods` |
| Ruby          | 3.x (iOS)  | `brew install ruby` |

---

## 1. Install Dependencies

```bash
cd SamadhanApp
npm install
```

### iOS only
```bash
cd ios && pod install && cd ..
```

---

## 2. Environment Configuration

```bash
cp .env.example .env
# Edit .env and set:
#   EXPO_PUBLIC_API_BASE_URL=https://YOUR_SERVER/api/v1
#   GOOGLE_MAPS_API_KEY=your_key_here
```

---

## 3. Firebase Setup

### Android
1. Create project at https://console.firebase.google.com
2. Download `google-services.json`
3. Place at `android/app/google-services.json`

### iOS
1. Download `GoogleService-Info.plist`
2. Place at `ios/SamadhanApp/GoogleService-Info.plist`

---

## 4. Google Maps API Key

### Android
In `android/app/src/main/AndroidManifest.xml`, find and replace:
```xml
<meta-data android:name="com.google.android.geo.API_KEY"
           android:value="YOUR_GOOGLE_MAPS_KEY_HERE"/>
```

### iOS
In `ios/SamadhanApp/AppDelegate.mm`:
```objc
[GMSServices provideAPIKey:@"YOUR_GOOGLE_MAPS_KEY_HERE"];
```

---

## 5. Android Manifest Permissions

Add to `android/app/src/main/AndroidManifest.xml`:
```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.INTERNET" />
<uses-feature android:name="android.hardware.camera" android:required="false" />
```

---

## 6. iOS Info.plist Permissions

Add to `ios/SamadhanApp/Info.plist`:
```xml
<key>NSCameraUsageDescription</key>
<string>SAMADHAN uses your camera to capture complaint photos and scan QR codes.</string>
<key>NSMicrophoneUsageDescription</key>
<string>SAMADHAN uses microphone for voice-to-text complaint input.</string>
<key>NSLocationWhenInUseUsageDescription</key>
<string>SAMADHAN captures your location to register complaint coordinates.</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>SAMADHAN accesses photos to attach to complaints.</string>
```

---

## 7. Run the App

### Start Metro Bundler (required first)
```bash
npm start
# or
npx react-native start
```

### Android
```bash
npm run android
# or
npx react-native run-android
```

### iOS
```bash
npm run ios
# or
npx react-native run-ios
```

### Android with specific device
```bash
npx react-native run-android --deviceId DEVICE_ID
```

---

## 8. Physical Device Testing

For a physical Android device, update `.env`:
```
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.100:5000/api/v1   # Your LAN IP
```

---

## Project Structure

```
SamadhanApp/
├── App.tsx                       # Root entry + providers
├── src/
│   ├── api/
│   │   ├── client.ts             # Axios + JWT + auto-refresh
│   │   └── endpoints.ts          # All API endpoints
│   ├── hooks/
│   │   ├── useGet.ts             # TanStack GET wrapper
│   │   ├── usePost.ts            # TanStack POST wrapper
│   │   ├── useUpdate.ts          # TanStack PUT/PATCH wrapper
│   │   └── useDelete.ts          # TanStack DELETE wrapper
│   ├── store/
│   │   ├── index.ts              # Redux store
│   │   └── slices/
│   │       ├── authSlice.ts      # JWT auth state
│   │       ├── themeSlice.ts     # Dark mode + language
│   │       ├── notificationsSlice.ts
│   │       ├── accessibilitySlice.ts  # Font scale 0.8–2.0
│   │       └── offlineQueueSlice.ts   # Offline complaint queue
│   ├── navigation/
│   │   ├── AppNavigator.tsx      # Root navigator (auth/main)
│   │   ├── AuthNavigator.tsx     # Auth stack
│   │   └── MainNavigator.tsx     # Bottom tabs + stacks
│   ├── screens/
│   │   ├── auth/
│   │   │   ├── SplashScreen.tsx
│   │   │   ├── LanguageSelectScreen.tsx
│   │   │   ├── OtpLoginScreen.tsx
│   │   │   └── RegisterScreen.tsx
│   │   └── main/
│   │       ├── HomeScreen.tsx
│   │       ├── SubmitComplaintScreen.tsx
│   │       ├── MyCasesScreen.tsx
│   │       ├── ComplaintDetailScreen.tsx
│   │       ├── ServicesScreen.tsx
│   │       ├── ServiceApplyScreen.tsx
│   │       ├── NotificationsScreen.tsx
│   │       ├── ProfileScreen.tsx
│   │       └── QRScanScreen.tsx
│   ├── components/
│   │   ├── common/
│   │   │   ├── AppButton.tsx
│   │   │   ├── AppInput.tsx
│   │   │   ├── AppHeader.tsx
│   │   │   ├── FormField.tsx      # Formik-wired input
│   │   │   ├── OtpInput.tsx       # 6-box OTP
│   │   │   ├── StatusBadge.tsx
│   │   │   ├── LoadingOverlay.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   ├── SkeletonLoader.tsx
│   │   │   └── ConfirmDialog.tsx
│   │   ├── complaint/
│   │   │   ├── ComplaintCard.tsx
│   │   │   ├── PhotoPicker.tsx    # Camera + gallery + compress
│   │   │   ├── MapPicker.tsx      # GPS + Google Maps
│   │   │   └── VoiceInput.tsx     # Speech-to-text
│   │   ├── services/
│   │   │   └── ServiceCard.tsx
│   │   └── layout/
│   │       ├── NotificationBell.tsx
│   │       └── LanguageToggle.tsx
│   ├── forms/schemas/
│   │   ├── otpLoginSchema.ts
│   │   ├── registerSchema.ts
│   │   ├── complaintSchema.ts
│   │   └── serviceApplySchema.ts
│   ├── i18n/
│   │   ├── index.ts
│   │   └── locales/
│   │       ├── en.json            # English (400+ keys)
│   │       └── or.json            # Odia / Oriya
│   ├── theme/
│   │   ├── colors.ts              # Light + Dark palettes
│   │   ├── typography.ts
│   │   ├── spacing.ts
│   │   └── index.ts               # useTheme() hook
│   ├── types/
│   │   ├── models.ts              # All domain models
│   │   ├── api.ts                 # API response types
│   │   └── navigation.ts          # Typed param lists
│   └── utils/
│       ├── storage.ts             # AsyncStorage helpers
│       ├── permissions.ts         # Android runtime permissions
│       ├── formatters.ts          # Date/status/currency
│       └── fcm.ts                 # Firebase Cloud Messaging
├── package.json
├── tsconfig.json
├── babel.config.js
├── metro.config.js
└── .env.example
```

---

## Screens & Features

| Screen                    | Features |
|---------------------------|----------|
| Splash                    | Animated logo, auto-navigate |
| Language Select           | EN / Odia picker, stored in AsyncStorage |
| OTP Login                 | Mobile → OTP → JWT, 60s countdown, auto-resend |
| Register                  | Yup validation, ward/locality picker, gender, disability |
| Home / Dashboard          | Stats, quick actions, recent complaints, pull-to-refresh |
| Submit Complaint          | Category emoji picker, issue types, voice-to-text, GPS+map, photo picker+compression, priority, anonymous |
| My Cases                  | Status filter chips, search, pagination |
| Complaint Detail          | Status history timeline, photos, resolution notes, rating, withdraw/reopen |
| Services                  | 2-column grid, category filter, apply flow |
| Notifications             | FCM-driven, read/unread, mark-all-read, navigate to complaint |
| Profile                   | Dark mode toggle, font scale 0.8–2.0, language switch, logout |
| QR Scanner                | Vision Camera, Samadhan QR format, vibration feedback |

---

## API Connection

Default API URL for emulators:
- **Android Emulator:** `http://10.0.2.2:5000/api/v1`
- **iOS Simulator:** `http://localhost:5000/api/v1`
- **Physical device:** `http://YOUR_LAN_IP:5000/api/v1`

The JWT access token is auto-refreshed on 401. Device FCM tokens are registered after login.

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Metro bundler port conflict | `npx react-native start --port 8082` |
| Android build fail | `cd android && ./gradlew clean` |
| iOS pod install fail | `cd ios && pod deintegrate && pod install` |
| Camera black screen | Check permissions in device Settings |
| API connection refused | Verify `EXPO_PUBLIC_API_BASE_URL` and server is running |
| OTP not received | Check MSG91 DLT config on server |
