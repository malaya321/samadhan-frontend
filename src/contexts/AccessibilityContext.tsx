import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AccessibilityContext = createContext<{
  fontScale: number;
  highContrast: boolean;
  setFontScale: (scale: number) => void;
  toggleHighContrast: () => void;
  fs: (base: number) => number;
}>({
  fontScale: 1,
  highContrast: false,
  setFontScale: () => {},
  toggleHighContrast: () => {},
  fs: (size) => size,
});

export const AccessibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [fontScale, setFontScaleState] = useState(1);
  const [highContrast, setHighContrast] = useState(false);

  useEffect(() => {
    AsyncStorage.multiGet(['fontScale', 'highContrast']).then((pairs) => {
      const scale = pairs.find(([key]) => key == 'fontScale')?.[1];
      const contrast = pairs.find(([key]) => key == 'highContrast')?.[1];

      if (scale) {
        const parsed = Number.parseFloat(scale);
        if (!Number.isNaN(parsed)) {
          setFontScaleState(parsed);
        }
      }

      if (contrast) {
        setHighContrast(contrast === 'true');
      }
    });
  }, []);

  const setFontScale = async (scale: number) => {
    const clamped = Math.min(2, Math.max(0.8, scale));
    await AsyncStorage.setItem('fontScale', String(clamped));
    setFontScaleState(clamped);
  };

  const toggleHighContrast = async () => {
    const next = !highContrast;
    await AsyncStorage.setItem('highContrast', String(next));
    setHighContrast(next);
  };

  const fs = (base: number) => Math.round(base * fontScale);

  return (
    <AccessibilityContext.Provider
      value={{ fontScale, highContrast, setFontScale, toggleHighContrast, fs }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
};

export const useA11y = () => useContext(AccessibilityContext);
