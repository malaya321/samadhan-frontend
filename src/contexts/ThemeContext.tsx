import React, { createContext, useContext } from 'react';
import { Platform } from 'react-native';

export interface Theme {
  primary: string;
  secondary: string;
  danger: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  card: string;
  statusBar: 'dark-content' | 'light-content';
  inputBg: string;
  fontFamily: string;
}

const lightTheme: Theme = {
  primary: '#FF9933',
  secondary: '#138808',
  danger: '#C62828',
  background: '#F6F7FB',
  surface: '#FFFFFF',
  text: '#1B2430',
  textSecondary: '#637083',
  border: '#D7DDE5',
  card: '#FFFFFF',
  statusBar: 'dark-content' as const,
  inputBg: '#F2F5F8',
  fontFamily: Platform.select({ ios: 'SF Pro Display', android: 'Roboto' }) || 'System',
};

const ThemeContext = createContext<{ theme: Theme }>({ theme: lightTheme });

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeContext.Provider value={{ theme: lightTheme }}>
    {children}
  </ThemeContext.Provider>
);

export const useTheme = () => useContext(ThemeContext);
