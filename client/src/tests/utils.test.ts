import { describe, expect, it } from 'vitest';
import { formatCurrency, getLocalizedField, resolveMediaUrl } from '../lib/utils';

describe('Frontend Localization & Formatting Utilities', () => {
  it('returns localized field with automatic Uzbek fallback when target translation is empty', () => {
    const record = {
      title_uz: 'Lazgi merosi',
      title_ru: 'Наследие Лазги',
      title_en: '',
    };
    expect(getLocalizedField(record, 'title', 'uz')).toBe('Lazgi merosi');
    expect(getLocalizedField(record, 'title', 'ru')).toBe('Наследие Лазги');
    expect(getLocalizedField(record, 'title', 'en')).toBe('Lazgi merosi');
  });

  it('formats zero price cleanly as localized on-request label', () => {
    expect(formatCurrency(0, 'UZS', 'uz')).toBe('So‘rov bo‘yicha');
    expect(formatCurrency(0, 'UZS', 'ru')).toBe('По запросу');
    expect(formatCurrency(0, 'UZS', 'en')).toBe('On request');
  });

  it('resolves local, relative, and remote media URLs safely', () => {
    expect(resolveMediaUrl('/images/avesto-heritage.jpg')).toBe('/images/avesto-heritage.jpg');
    expect(resolveMediaUrl('site-media/item.jpg')).toBe('/uploads/site-media/item.jpg');
    expect(resolveMediaUrl('https://cdn.example.com/a.jpg')).toBe('https://cdn.example.com/a.jpg');
  });
});
