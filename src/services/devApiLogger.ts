import type { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

const SENSITIVE_KEYS = new Set([
  'password',
  'token',
  'access_token',
  'refresh_token',
  'accesstoken',
  'refreshtoken',
  'authorization',
  'otp',
  'pin',
]);

const MAX_DEPTH = 4;
const MAX_ARRAY_LENGTH = 25;
const MAX_STRING_LENGTH = 1500;

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (!value || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

const truncateString = (value: string) => {
  if (value.length <= MAX_STRING_LENGTH) return value;
  return `${value.slice(0, MAX_STRING_LENGTH)}…`;
};

const sanitizeForLog = (value: unknown, depth = 0, seen = new WeakSet<object>()): unknown => {
  if (depth > MAX_DEPTH) return '[MaxDepth]';
  if (value == null) return value;

  if (typeof value === 'string') return truncateString(value);
  if (typeof value === 'number' || typeof value === 'boolean') return value;

  if (typeof value === 'object') {
    if (seen.has(value)) return '[Circular]';
    seen.add(value);

    if (Array.isArray(value)) {
      const slice = value.slice(0, MAX_ARRAY_LENGTH);
      return slice.map((item) => sanitizeForLog(item, depth + 1, seen));
    }

    if (value instanceof Date) return value.toISOString();

    if (isPlainObject(value)) {
      const out: Record<string, unknown> = {};
      for (const [rawKey, rawVal] of Object.entries(value)) {
        const key = rawKey.toLowerCase();
        out[rawKey] = SENSITIVE_KEYS.has(key) ? '[REDACTED]' : sanitizeForLog(rawVal, depth + 1, seen);
      }
      return out;
    }

    return `[${(value as any)?.constructor?.name ?? 'Object'}]`;
  }

  return String(value);
};

const getUrl = (config: InternalAxiosRequestConfig | undefined) => {
  if (!config) return '';
  const url = config.url || '';
  if (!config.baseURL) return url;
  return `${config.baseURL}${url}`;
};

export const attachAxiosDevLogger = (client: AxiosInstance, tag = 'API') => {
  client.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      if (__DEV__) {
        (config as any).metadata = { startTime: Date.now() };
        const method = (config.method || 'GET').toUpperCase();
        const url = getUrl(config);
        // eslint-disable-next-line no-console
        console.log(`[${tag}] -> ${method} ${url}`);
        if (typeof (config as any)?.params !== 'undefined') {
          // eslint-disable-next-line no-console
          console.log(`[${tag}] params`, sanitizeForLog((config as any).params));
        }
        if (typeof (config as any)?.data !== 'undefined') {
          // eslint-disable-next-line no-console
          console.log(`[${tag}] payload`, sanitizeForLog((config as any).data));
        }
      }
      return config;
    },
    (error) => Promise.reject(error),
  );

  client.interceptors.response.use(
    (response: AxiosResponse) => {
      if (__DEV__) {
        const cfg = response.config as any;
        const startTime: number | undefined = cfg?.metadata?.startTime;
        const ms = typeof startTime === 'number' ? Date.now() - startTime : undefined;
        const method = (cfg?.method || 'GET').toUpperCase();
        const url = getUrl(cfg);
        const time = typeof ms === 'number' ? ` (${ms}ms)` : '';
        // eslint-disable-next-line no-console
        console.log(`[${tag}] <- ${response.status} ${method} ${url}${time}`);
        // eslint-disable-next-line no-console
        console.log(`[${tag}] data`, sanitizeForLog(response.data));
      }
      return response;
    },
    (error: AxiosError) => {
      if (__DEV__) {
        const cfg = error.config as any;
        const startTime: number | undefined = cfg?.metadata?.startTime;
        const ms = typeof startTime === 'number' ? Date.now() - startTime : undefined;
        const method = (cfg?.method || 'GET').toUpperCase();
        const url = getUrl(cfg);
        const status = error.response?.status ?? 'NO_RESPONSE';
        const time = typeof ms === 'number' ? ` (${ms}ms)` : '';
        // eslint-disable-next-line no-console
        console.log(`[${tag}] !! ${status} ${method} ${url}${time}`);
        // eslint-disable-next-line no-console
        console.log(
          `[${tag}] error`,
          sanitizeForLog(error.response?.data ?? { message: error.message }),
        );
      }
      return Promise.reject(error);
    },
  );

  return client;
};
