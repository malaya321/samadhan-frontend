# SAMADHAN Mobile App
### Constituency Grievance Redressal Platform — Government of Odisha · FARD Dept

React Native CLI app (Android + iOS)

---

## Tech Stack
| Layer | Library |
|---|---|
| Framework | React Native 0.73.6 (CLI) |
| State | Redux Toolkit + React Redux |
| Server State | TanStack Query v5 |
| Navigation | React Navigation v7 (Stack + Bottom Tabs) |
| Forms | Formik + Yup |
| Auth | OTP → JWT via AsyncStorage |
| Push | Firebase Cloud Messaging |
| Media | react-native-image-picker + image-resizer |
| Docs | react-native-document-picker |
| Maps | react-native-maps + geolocation |
| QR | react-native-vision-camera |
| Voice | @react-native-voice/voice |
| i18n | i18next + react-i18next (EN + Odia) |
| Styling | StyleSheet API |
| TypeScript | Standard mode |

---

## Project Structure
```
src/
├── api/              # axios instance + endpoints
├── hooks/            # useGet / usePost / useUpdate / useDelete
├── store/            # Redux slices (auth, theme, notifications)
├── screens/
│   ├── auth/         # Welcome, Phone, OTP
│   ├── home/         # Home Dashboard
│   ├── complaints/   # List, Detail, New, Track
│   ├── services/     # Citizen Services
│   ├── profile/      # Profile + Settings
│   └── notifications/
├── navigation/       # Root, Auth, MainTab navigators
├── components/
│   ├── common/       # Button, Input, Card, Badge, Loader
│   ├── complaint/    # ComplaintCard, StatusBadge, TimelineItem
│   └── media/        # PhotoPicker
├── forms/schemas/    # Yup validation schemas
├── i18n/             # en.json + or.json (Odia)
├── theme/            # colors, spacing, typography
├── types/            # TypeScript interfaces
└── utils/            # storage, fcm, location
```

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. iOS setup
```bash
cd ios && pod install && cd ..
```

### 3. Environment
```bash
cp .env.example .env
# Edit EXPO_PUBLIC_API_BASE_URL, FCM_SENDER_ID, GOOGLE_MAPS_API_KEY
```

### 4. Firebase
- Android: `google-services.json` → `android/app/`
- iOS: `GoogleService-Info.plist` → Xcode project root

### 5. Run
```bash
# Android
npm run android

# iOS
npm run ios
```

---

## Screens & Features

| Screen | Features |
|---|---|
| Welcome | App branding, language toggle, guest track |
| Phone | Formik + Yup validation, 10-digit mobile |
| OTP | 6-box input, 60s countdown, resend |
| Home | Stats widget, quick actions, recent complaints, FCM badge |
| Complaint List | Filter by status, search, FAB |
| Complaint Detail | Status badge, timeline, photos, withdraw/reopen |
| New Complaint | Category/issue picker, GPS capture, photo picker, offline-aware |
| Track | Public complaint lookup by number |
| Services | Service catalogue, fee, processing time |
| Notifications | Unread badge, mark all read |
| Profile | Info, dark mode toggle, font scale, language switch, logout |

---

## Complaint Workflow (matches SAMADHAN spec)
```
New → Waiting | InProgress
InProgress → Escalated | Resolved | Waiting
Waiting → Rejected
Any → Withdrawn (citizen action)
Resolved → Reopened (citizen, max 3x)
```

---

## API Integration
- Base URL: configured via `.env` (`EXPO_PUBLIC_API_BASE_URL`)
- All requests attach JWT Bearer token automatically
- 401 responses auto-logout and clear storage
- TanStack Query handles caching (5min stale time), retries (x2)

---

## Accessibility
- Font scale: 0.8× – 2.0× (all text uses `fontScale` multiplier)
- Dark mode: Redux-managed, instant switch
- Language: English ↔ Odia via i18next
