// ============================================================
// src/services/api.ts
// Axios client with JWT Bearer + auto-refresh interceptor
// ============================================================
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Platform } from 'react-native';
import { attachAxiosDevLogger } from './devApiLogger';

const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
const envBaseUrl = env?.EXPO_PUBLIC_API_BASE_URL || env?.API_BASE_URL;

type ExpoExtraConfig = {
  apiBaseUrl?: string;
  androidApiBaseUrl?: string;
  iosApiBaseUrl?: string;
  windowsApiBaseUrl?: string;
};

import { appConfig } from '../config/appConfig';

const expoExtra = appConfig.extra as ExpoExtraConfig;
const platformFallback = Platform.select({
  android: expoExtra.androidApiBaseUrl || 'http://10.0.2.2:5000/api/v1',
  ios: expoExtra.iosApiBaseUrl || 'http://localhost:5000/api/v1',
  default: expoExtra.windowsApiBaseUrl || 'http://localhost:5000/api/v1',
});

const BASE_URL =
  envBaseUrl ||
  expoExtra.apiBaseUrl ||
  platformFallback ||
  'http://localhost:5000/api/v1';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

const refreshClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await AsyncStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      if (__DEV__) {
        const preview = token.length > 24 ? `${token.slice(0, 12)}…${token.slice(-6)}` : token;
        // eslint-disable-next-line no-console
        console.log(`[AUTH] accessToken ${preview}`);
      }
    }
    return config;
  },
  (err) => Promise.reject(err),
);

let isRefreshing = false;
let pendingQueue: Array<{
  resolve: (v: string) => void;
  reject: (e: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  pendingQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token!)));
  pendingQueue = [];
};

apiClient.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const orig = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status !== 401 || orig._retry) return Promise.reject(error);

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({ resolve, reject });
      }).then((token) => {
        orig.headers.Authorization = `Bearer ${token}`;
        return apiClient(orig);
      });
    }

    orig._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = await AsyncStorage.getItem('refreshToken');
      if (!refreshToken) throw new Error('No refresh token');

      const { data } = await refreshClient.post('/auth/refresh', { refreshToken });
      const newToken = data.accessToken;

      await AsyncStorage.setItem('accessToken', newToken);
      await AsyncStorage.setItem('refreshToken', data.refreshToken);

      apiClient.defaults.headers.common.Authorization = `Bearer ${newToken}`;
      processQueue(null, newToken);

      orig.headers.Authorization = `Bearer ${newToken}`;
      return apiClient(orig);
    } catch (e) {
      processQueue(e, null);
      await AsyncStorage.multiRemove(['accessToken', 'refreshToken', 'profile']);
      return Promise.reject(e);
    } finally {
      isRefreshing = false;
    }
  },
);

attachAxiosDevLogger(apiClient, 'API');
attachAxiosDevLogger(refreshClient, 'API_REFRESH');

export default apiClient;
