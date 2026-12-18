import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import uzCommon from './locales/uz/common.json';
import uzJournal from './locales/uz/journal.json';
import uzAdmin from './locales/uz/admin.json';

import ruCommon from './locales/ru/common.json';
import ruJournal from './locales/ru/journal.json';
import ruAdmin from './locales/ru/admin.json';

import enCommon from './locales/en/common.json';
import enJournal from './locales/en/journal.json';
import enAdmin from './locales/en/admin.json';

const savedLang = typeof window !== 'undefined' ? localStorage.getItem('lazgi_lang') : null;

i18n.use(initReactI18next).init({
  resources: {
    uz: { common: uzCommon, journal: uzJournal, admin: uzAdmin },
    ru: { common: ruCommon, journal: ruJournal, admin: ruAdmin },
    en: { common: enCommon, journal: enJournal, admin: enAdmin },
  },
  lng: savedLang && ['uz', 'ru', 'en'].includes(savedLang) ? savedLang : 'uz',
  fallbackLng: 'uz',
  defaultNS: 'common',
  ns: ['common', 'journal', 'admin'],
  interpolation: { escapeValue: false },
});

export default i18n;
