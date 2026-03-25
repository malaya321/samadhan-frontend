// ============================================================
// App.tsx — Root entry point
// Wraps all providers: Theme · Accessibility · i18n · Navigation
// ============================================================
import React, { useEffect } from 'react';
import { Text, StatusBar, LogBox } from 'react-native';
import { SafeAreaProvider }  from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ThemeProvider, useTheme } from './src/contexts/ThemeContext';
import { AccessibilityProvider }   from './src/contexts/AccessibilityContext';
import I18nProvider                from './src/i18n';
import { AppNavigator }            from './src/navigation/AppNavigator';
import { initOfflineDb }           from './src/services/OfflineQueue';

LogBox.ignoreLogs(['Non-serializable values', 'VirtualizedLists']);

function AppContent() {
  const { theme, isDark } = useTheme();
  useEffect(() => { initOfflineDb().catch(console.warn); }, []);
  useEffect(() => {
    const defaultProps = Text.defaultProps ?? {};
    const existingStyle = defaultProps.style;
    const styleArray = Array.isArray(existingStyle)
      ? existingStyle
      : existingStyle
      ? [existingStyle]
      : [];

    const filteredStyles = styleArray.filter(
      (style) => !(style && typeof style === 'object' && (style as any).fontFamily),
    );

    Text.defaultProps = {
      ...defaultProps,
      style: [{ fontFamily: theme.fontFamily }, ...filteredStyles],
    };
  }, [theme.fontFamily]);
  useEffect(() => { Ionicons.loadFont().catch(() => {}); }, []);
  return (
    <>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.primary}/>
      <AppNavigator/>
    </>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AccessibilityProvider>
            <I18nProvider>
              <AppContent/>
            </I18nProvider>
          </AccessibilityProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
