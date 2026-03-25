import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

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

const darkTheme: Theme = {
  primary: '#FFB15C',
  secondary: '#4CAF50',
  danger: '#EF5350',
  background: '#0F1115',
  surface: '#171A21',
  text: '#F5F7FA',
  textSecondary: '#AAB2BF',
  border: '#2B3240',
  card: '#171A21',
  statusBar: 'light-content' as const,
  inputBg: '#11151D',
  fontFamily: Platform.select({ ios: 'SF Pro Display', android: 'Roboto' }) || 'System',
};

const ThemeContext = createContext<{
  theme: Theme;
  isDark: boolean;
  toggleDark: () => void;
}>({
  theme: lightTheme,
  isDark: false,
  toggleDark: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('darkMode').then((value) => {
      if (value !== null) {
        setIsDark(value === 'true');
      } else {
        setIsDark(systemScheme === 'dark');
      }
    });
  }, [systemScheme]);

  const toggleDark = async () => {
    const next = !isDark;
    await AsyncStorage.setItem('darkMode', String(next));
    setIsDark(next);
  };

  return (
    <ThemeContext.Provider
      value={{ theme: isDark ? darkTheme : lightTheme, isDark, toggleDark }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
