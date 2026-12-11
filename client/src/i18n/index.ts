import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import uzCommon from './locales/uz/common.json';
import uzMuseum from './locales/uz/museum.json';
import uzJournal from './locales/uz/journal.json';
import uzTourism from './locales/uz/tourism.json';
import uzAdmin from './locales/uz/admin.json';

import ruCommon from './locales/ru/common.json';
import ruMuseum from './locales/ru/museum.json';
import ruJournal from './locales/ru/journal.json';
import ruTourism from './locales/ru/tourism.json';
import ruAdmin from './locales/ru/admin.json';

import enCommon from './locales/en/common.json';
import enMuseum from './locales/en/museum.json';
import enJournal from './locales/en/journal.json';
import enTourism from './locales/en/tourism.json';
import enAdmin from './locales/en/admin.json';

const savedLang = typeof window !== 'undefined' ? localStorage.getItem('lazgi_lang') : null;

i18n.use(initReactI18next).init({
  resources: {
    uz: { common: uzCommon, museum: uzMuseum, journal: uzJournal, tourism: uzTourism, admin: uzAdmin },
    ru: { common: ruCommon, museum: ruMuseum, journal: ruJournal, tourism: ruTourism, admin: ruAdmin },
    en: { common: enCommon, museum: enMuseum, journal: enJournal, tourism: enTourism, admin: enAdmin },
  },
  lng: savedLang && ['uz', 'ru', 'en'].includes(savedLang) ? savedLang : 'uz',
  fallbackLng: 'uz',
  defaultNS: 'common',
  ns: ['common', 'museum', 'journal', 'tourism', 'admin'],
  interpolation: { escapeValue: false },
});

export default i18n;
