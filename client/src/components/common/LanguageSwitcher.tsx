import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { SUPPORTED_LANGS, SupportedLang } from '@/lib/utils';

const LANG_OPTIONS: Record<SupportedLang, { code: string; label: string }> = {
  uz: { code: 'UZ', label: 'O‘zbekcha' },
  ru: { code: 'RU', label: 'Русский' },
  en: { code: 'EN', label: 'English' },
};

export function LanguageSwitcher({ dark = false }: { dark?: boolean }) {
  const { i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const currentLang = (SUPPORTED_LANGS.includes(i18n.language as SupportedLang)
    ? i18n.language
    : 'uz') as SupportedLang;

  const switchLang = (nextLang: SupportedLang) => {
    if (nextLang === currentLang) return;
    void i18n.changeLanguage(nextLang);
    localStorage.setItem('lazgi_lang', nextLang);

    // If on a public language-prefixed URL, preserve current sub-route
    if (/^\/(uz|ru|en)(\/|$)/.test(location.pathname)) {
      const nextPath = location.pathname.replace(/^\/(uz|ru|en)/, `/${nextLang}`);
      navigate(`${nextPath}${location.search}`, { replace: true });
    }
  };

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Language switcher"
          className={`group inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-goldAccent-400 ${
            dark
              ? 'border-goldAccent-400/30 bg-emeraldHeritage-800/80 text-sand-100 hover:border-goldAccent-400/60 hover:bg-emeraldHeritage-700'
              : 'border-sand-300 bg-sand-100/80 text-ink hover:border-goldAccent-500/60 hover:bg-sand-100'
          }`}
        >
          <Globe className="h-3.5 w-3.5 text-goldAccent-500" />
          <span>{LANG_OPTIONS[currentLang].code}</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-70 transition-transform duration-150 group-data-[state=open]:rotate-180" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className={`z-50 min-w-[152px] overflow-hidden rounded-lg border p-1 shadow-heritage ${
            dark
              ? 'border-goldAccent-400/30 bg-emeraldHeritage-900 text-sand-100'
              : 'border-sand-300 bg-sand-50 text-ink'
          }`}
        >
          {SUPPORTED_LANGS.map((lang) => {
            const isActive = currentLang === lang;
            return (
              <DropdownMenu.Item
                key={lang}
                onSelect={() => switchLang(lang)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-md px-2.5 py-2 text-xs outline-none transition-colors ${
                  isActive
                    ? dark
                      ? 'bg-emeraldHeritage-700/80 font-semibold text-goldAccent-300'
                      : 'bg-sand-200/70 font-semibold text-emeraldHeritage-800'
                    : dark
                    ? 'text-sand-100 focus:bg-emeraldHeritage-700/60 focus:text-white data-[highlighted]:bg-emeraldHeritage-700/60 data-[highlighted]:text-white'
                    : 'text-ink-muted focus:bg-sand-100 focus:text-emeraldHeritage-800 data-[highlighted]:bg-sand-100 data-[highlighted]:text-emeraldHeritage-800'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="w-5 font-bold tracking-wide">{LANG_OPTIONS[lang].code}</span>
                  <span>{LANG_OPTIONS[lang].label}</span>
                </span>
                {isActive && <Check className="h-3.5 w-3.5 text-goldAccent-400" />}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
