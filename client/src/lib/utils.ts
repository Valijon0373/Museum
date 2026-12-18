import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format } from 'date-fns';
import { enUS, ru, uz } from 'date-fns/locale';

export type SupportedLang = 'uz' | 'ru' | 'en';
export const SUPPORTED_LANGS: SupportedLang[] = ['uz', 'ru', 'en'];

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Picks localized field (`field_uz` / `field_ru` / `field_en`) with Uzbek fallback.
 */
export function getLocalizedField<T extends Record<string, unknown>>(
  obj: T | null | undefined,
  baseKey: string,
  lang: string
): string {
  if (!obj) return '';
  const safeLang = SUPPORTED_LANGS.includes(lang as SupportedLang) ? lang : 'uz';
  const primary = obj[`${baseKey}_${safeLang}`];
  if (typeof primary === 'string' && primary.trim().length > 0) {
    return primary;
  }
  const fallbackUz = obj[`${baseKey}_uz`];
  if (typeof fallbackUz === 'string' && fallbackUz.trim().length > 0) {
    return fallbackUz;
  }
  const fallbackEn = obj[`${baseKey}_en`];
  return typeof fallbackEn === 'string' ? fallbackEn : '';
}

export function getLocalizedArray<T extends Record<string, unknown>>(
  obj: T | null | undefined,
  baseKey: string,
  lang: string
): string[] {
  if (!obj) return [];
  const safeLang = SUPPORTED_LANGS.includes(lang as SupportedLang) ? lang : 'uz';
  const primary = obj[`${baseKey}_${safeLang}`];
  if (Array.isArray(primary) && primary.length > 0) return primary.map(String);
  const fallback = obj[`${baseKey}_uz`];
  return Array.isArray(fallback) ? fallback.map(String) : [];
}

export function formatLocalizedDate(dateInput: string | Date | null | undefined, lang: string): string {
  if (!dateInput) return '—';
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const localeMap = { uz, ru, en: enUS };
  const locale = localeMap[(lang as SupportedLang) in localeMap ? (lang as SupportedLang) : 'uz'];
  return format(d, 'dd MMM yyyy', { locale });
}

export function formatCurrency(amount: number | string, currency = 'UZS', lang = 'uz'): string {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '—';
  if (num === 0) {
    if (lang === 'ru') return 'По запросу';
    if (lang === 'en') return 'On request';
    return 'So‘rov bo‘yicha';
  }
  const localeStr = lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-US' : 'uz-UZ';
  try {
    return new Intl.NumberFormat(localeStr, {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'UZS' ? 0 : 2,
    }).format(num);
  } catch {
    return `${num.toLocaleString()} ${currency}`;
  }
}

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '/images/avesto-heritage.jpg';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/')) {
    return url;
  }
  return `/uploads/${url}`;
}
