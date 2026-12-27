import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './en.json';
import te from './te.json';

export const LANGUAGE_STORAGE_KEY = 'sri_nilaya_language';

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      te: { translation: te },
      en: { translation: en },
    },
    lng: 'te',
    fallbackLng: 'te',
    interpolation: {
      escapeValue: false,
    },
  });
}

export default i18n;
