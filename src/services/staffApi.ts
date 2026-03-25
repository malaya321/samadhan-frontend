import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { appConfig } from '../config/appConfig';
import { attachAxiosDevLogger } from './devApiLogger';

type ExpoExtraConfig = {
  apiBaseUrl?: string;
  androidApiBaseUrl?: string;
  iosApiBaseUrl?: string;
  windowsApiBaseUrl?: string;
};

const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
const envBaseUrl = env?.EXPO_PUBLIC_API_BASE_URL || env?.API_BASE_URL;

const expoExtra = appConfig.extra as ExpoExtraConfig;
const platformFallback = Platform.select({
  android: expoExtra.androidApiBaseUrl || 'http://10.0.2.2:5000/api/v1',
  ios: expoExtra.iosApiBaseUrl || 'http://localhost:5000/api/v1',
  default: expoExtra.windowsApiBaseUrl || 'http://localhost:5000/api/v1',
});

export const STAFF_BASE_URL =
  envBaseUrl ||
  expoExtra.apiBaseUrl ||
  platformFallback ||
  'http://localhost:5000/api/v1';

export const staffApiClient = axios.create({
  baseURL: STAFF_BASE_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

const staffRefreshClient = axios.create({
  baseURL: STAFF_BASE_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

staffApiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await AsyncStorage.getItem('staffAccessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      if (__DEV__) {
        const preview = token.length > 24 ? `${token.slice(0, 12)}…${token.slice(-6)}` : token;
        // eslint-disable-next-line no-console
        console.log(`[AUTH] staffAccessToken ${preview}`);
      }
    }
    return config;
  },
  async (err) => Promise.reject(err),
);

let isRefreshing = false;
let pendingQueue: Array<{
  resolve: (value: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  pendingQueue.forEach((item) => {
    if (error) {
      item.reject(error);
      return;
    }

    if (token) {
      item.resolve(token);
    } else {
      item.reject(new Error('Missing token'));
    }
  });
  pendingQueue = [];
};

staffApiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (!originalRequest || error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return staffApiClient(originalRequest);
      });
    }

    isRefreshing = true;
    originalRequest._retry = true;

    try {
      const refreshToken = await AsyncStorage.getItem('staffRefreshToken');
      if (!refreshToken) {
        throw new Error('No staff refresh token');
      }

      const { data } = await staffRefreshClient.post('/staff/auth/refresh', { refreshToken });
      const nextToken = data.accessToken as string;
      const nextRefreshToken = data.refreshToken as string;

      await AsyncStorage.setItem('staffAccessToken', nextToken);
      await AsyncStorage.setItem('staffRefreshToken', nextRefreshToken);

      staffApiClient.defaults.headers.common.Authorization = `Bearer ${nextToken}`;
      processQueue(null, nextToken);
      originalRequest.headers.Authorization = `Bearer ${nextToken}`;
      return staffApiClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      await AsyncStorage.multiRemove(['staffAccessToken', 'staffRefreshToken', 'staffProfile']);
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

attachAxiosDevLogger(staffApiClient, 'STAFF_API');
attachAxiosDevLogger(staffRefreshClient, 'STAFF_API_REFRESH');

export default staffApiClient;
