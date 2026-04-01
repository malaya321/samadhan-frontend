export type ExpoExtraConfig = {
  apiBaseUrl?: string;
  androidApiBaseUrl?: string;
  iosApiBaseUrl?: string;
  windowsApiBaseUrl?: string;
};

export const appConfig = {
  extra: {
    // apiBaseUrl: 'https://wknhqnjp-44396.inc1.devtunnels.ms/api/v1',
    // apiBaseUrl: 'https://5ls8xq48-44396.inc1.devtunnels.ms/api/v1',
    apiBaseUrl: 'https://api.pratikara.co.in/api/v1',
    androidApiBaseUrl: 'https://api.pratikara.co.in/api/v1',
    iosApiBaseUrl: 'https://api.pratikara.co.in/api/v1',
    windowsApiBaseUrl: 'https://api.pratikara.co.in/api/v1',
  } as ExpoExtraConfig,
} as const;
