import { useEffect } from 'react';
import { Navigate, Outlet, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { SUPPORTED_LANGS, SupportedLang } from '@/lib/utils';

export function PublicLayout() {
  const { lang } = useParams<{ lang: string }>();
  const { i18n } = useTranslation();

  const isValidLang = lang && SUPPORTED_LANGS.includes(lang as SupportedLang);

  useEffect(() => {
    if (isValidLang && i18n.language !== lang) {
      void i18n.changeLanguage(lang);
      localStorage.setItem('lazgi_lang', lang);
      document.documentElement.lang = lang;
    }
  }, [lang, isValidLang, i18n]);

  if (!isValidLang) {
    return <Navigate to="/uz" replace />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-sand-50 text-ink">
      <SiteHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
