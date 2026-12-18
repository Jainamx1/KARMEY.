'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Locale } from '@/lib/domain/types';
import { DICTIONARIES, type Dictionary } from './dictionaries';

interface I18nContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  t: Dictionary;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'hi',
  setLocale: () => {},
  t: DICTIONARIES.hi,
});

const STORAGE_KEY = 'karmey_locale';

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('hi');

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY) as Locale | null;
        if (saved && (saved === 'hi' || saved === 'mr' || saved === 'en')) {
          setLocaleState(saved);
        }
      } catch {
        // Ignore storage errors in restricted contexts
      }
    });
  }, []);

  const setLocale = (loc: Locale) => {
    setLocaleState(loc);
    try {
      window.localStorage.setItem(STORAGE_KEY, loc);
    } catch {
      // Ignore
    }
  };

  return (
    <I18nContext.Provider value={{ locale, setLocale, t: DICTIONARIES[locale] }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
