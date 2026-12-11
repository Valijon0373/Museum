import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Globe } from 'lucide-react';
import { SUPPORTED_LANGS, SupportedLang } from '@/lib/utils';

const LABELS: Record<SupportedLang, string> = {
  uz: 'UZ',
  ru: 'RU',
  en: 'EN',
};

export function LanguageSwitcher({ dark = false }: { dark?: boolean }) {
  const { i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const currentLang = (SUPPORTED_LANGS.includes(i18n.language as SupportedLang)
    ? i18n.language
    : 'uz') as SupportedLang;

  const switchLang = (nextLang: SupportedLang) => {
    void i18n.changeLanguage(nextLang);
    localStorage.setItem('lazgi_lang', nextLang);

    // If on a public language-prefixed URL, preserve current sub-route
    if (/^\/(uz|ru|en)(\/|$)/.test(location.pathname)) {
      const nextPath = location.pathname.replace(/^\/(uz|ru|en)/, `/${nextLang}`);
      navigate(`${nextPath}${location.search}`, { replace: true });
    }
  };

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs ${
        dark
          ? 'border-goldAccent-400/30 bg-emeraldHeritage-800/80 text-sand-100'
          : 'border-sand-300 bg-sand-100/80 text-ink'
      }`}
      role="group"
      aria-label="Language switcher"
    >
      <Globe className="h-3.5 w-3.5 text-goldAccent-600" />
      {SUPPORTED_LANGS.map((lang) => (
        <button
          key={lang}
          type="button"
          onClick={() => switchLang(lang)}
          className={`rounded-full px-2 py-0.5 font-semibold transition-colors ${
            currentLang === lang
              ? 'bg-goldAccent-500 text-emeraldHeritage-900'
              : dark
              ? 'text-sand-200 hover:text-white'
              : 'text-ink-muted hover:text-emeraldHeritage-800'
          }`}
        >
          {LABELS[lang]}
        </button>
      ))}
    </div>
  );
}
