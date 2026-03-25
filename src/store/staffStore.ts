import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface StaffProfile {
  id: number;
  loginId: string;
  displayName: string;
  role: string;
  departmentId?: number | null;
  departmentName?: string | null;
}

interface StaffState {
  accessToken: string | null;
  refreshToken: string | null;
  profile: StaffProfile | null;
  isLoggedIn: boolean;
  setSession: (accessToken: string, refreshToken: string, profile: StaffProfile) => Promise<void>;
  clearSession: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useStaffStore = create<StaffState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      profile: null,
      isLoggedIn: false,

      setSession: async (accessToken, refreshToken, profile) => {
        await AsyncStorage.multiSet([
          ['staffAccessToken', accessToken],
          ['staffRefreshToken', refreshToken],
          ['staffProfile', JSON.stringify(profile)],
        ]);

        set({
          accessToken,
          refreshToken,
          profile,
          isLoggedIn: true,
        });
      },

      clearSession: async () => {
        await AsyncStorage.multiRemove(['staffAccessToken', 'staffRefreshToken', 'staffProfile']);
        set({
          accessToken: null,
          refreshToken: null,
          profile: null,
          isLoggedIn: false,
        });
      },

      logout: async () => {
        await AsyncStorage.multiRemove(['staffAccessToken', 'staffRefreshToken', 'staffProfile']);
        set({
          accessToken: null,
          refreshToken: null,
          profile: null,
          isLoggedIn: false,
        });
      },
    }),
    {
      name: 'samadhan-staff-auth',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        profile: state.profile,
        isLoggedIn: state.isLoggedIn,
      }),
    },
  ),
);

export default useStaffStore;
