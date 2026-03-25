import React, { createContext, useContext, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { en } from './en';
import { or } from './or';

export type Language = 'en' | 'or';
export type Translations = typeof en;

const translations: Record<Language, Translations> = { en, or: or as Translations };

interface I18nContextType {
  lang: Language;
  t: Translations;
  setLang: (lang: Language) => Promise<void>;
}

const I18nContext = createContext<I18nContextType>({
  lang: 'en',
  t: en,
  setLang: async () => {},
});

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>('en');

  const setLang = async (newLang: Language) => {
    setLangState(newLang);
    await AsyncStorage.setItem('app_language', newLang);
  };

  React.useEffect(() => {
    AsyncStorage.getItem('app_language').then((saved) => {
      if (saved === 'en' || saved === 'or') {
        setLangState(saved);
      }
    });
  }, []);

  return (
    <I18nContext.Provider value={{ lang, t: translations[lang], setLang }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => useContext(I18nContext);
export { en, or };
export default I18nProvider;
