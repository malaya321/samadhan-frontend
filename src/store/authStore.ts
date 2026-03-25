// ============================================================
// src/store/authStore.ts
// Zustand auth store — tokens + citizen profile
// Persisted to AsyncStorage
// ============================================================
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CitizenProfile {
  id:             string;
  fullName:       string;
  mobile:         string;
  email?:         string;
  voterId?:       string;
  wardId:         number;
  wardName:       string;
  localityId?:    number;
  localityName?:  string;
  totalComplaints:number;
  preferredLang:  'en' | 'or';
  fontScale:      number;
  darkMode:       boolean;
  biometricEnabled: boolean;
}

interface AuthState {
  accessToken:  string | null;
  refreshToken: string | null;
  profile:      CitizenProfile | null;
  isLoggedIn:   boolean;

  setTokens:    (access: string, refresh: string) => Promise<void>;
  setProfile:   (profile: CitizenProfile) => Promise<void>;
  updateProfile:(partial: Partial<CitizenProfile>) => void;
  clearAuth:    () => Promise<void>;
  logout:       () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken:  null,
      refreshToken: null,
      profile:      null,
      isLoggedIn:   false,

      setTokens: async (access, refresh) => {
        await AsyncStorage.setItem('accessToken',  access);
        await AsyncStorage.setItem('refreshToken', refresh);
        set({ accessToken: access, refreshToken: refresh, isLoggedIn: true });
      },

      setProfile: async (profile) => {
        await AsyncStorage.setItem('profile', JSON.stringify(profile));
        set({ profile, isLoggedIn: true });
      },

      updateProfile: (partial) =>
        set((state) => ({
          profile: state.profile ? { ...state.profile, ...partial } : null,
        })),

      clearAuth: async () => {
        await AsyncStorage.multiRemove(['accessToken', 'refreshToken', 'profile']);
        set({ accessToken: null, refreshToken: null, profile: null, isLoggedIn: false });
      },

      logout: async () => {
        await AsyncStorage.multiRemove(['accessToken', 'refreshToken', 'profile']);
        set({ accessToken: null, refreshToken: null, profile: null, isLoggedIn: false });
      },
    }),
    {
      name:    'samadhan-auth',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        accessToken:  state.accessToken,
        refreshToken: state.refreshToken,
        profile:      state.profile,
        isLoggedIn:   state.isLoggedIn,
      }),
    },
  ),
);
