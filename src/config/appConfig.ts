export type ExpoExtraConfig = {
  apiBaseUrl?: string;
  androidApiBaseUrl?: string;
  iosApiBaseUrl?: string;
  windowsApiBaseUrl?: string;
};

export const appConfig = {
  extra: {
    apiBaseUrl: 'https://5ls8xq48-44396.inc1.devtunnels.ms/api/v1',
    androidApiBaseUrl: 'http://10.0.2.2:5000/api/v1',
    iosApiBaseUrl: 'http://localhost:5000/api/v1',
    windowsApiBaseUrl: 'http://localhost:5000/api/v1',
  } as ExpoExtraConfig,
} as const;
