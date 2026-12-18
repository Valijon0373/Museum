import { useState } from 'react';
import { Link, NavLink, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, X, BookOpen, ShieldCheck } from 'lucide-react';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { SUPPORTED_LANGS, SupportedLang } from '@/lib/utils';

export function SiteHeader() {
  const { t } = useTranslation(['common', 'journal']);
  const { lang } = useParams<{ lang: string }>();
  const currentLang = (SUPPORTED_LANGS.includes(lang as SupportedLang) ? lang : 'uz') as SupportedLang;
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated } = useAuth();

  const p = (path: string) => `/${currentLang}${path}`;

  const navItems = [
    { label: t('common:nav.home'), to: p(''), end: true },
    { label: t('common:nav.journal'), to: p('/journal'), end: true },
    { label: t('journal:nav.issues'), to: p('/journal/issues') },
    { label: t('journal:nav.articles'), to: p('/journal/articles') },
    { label: t('journal:nav.editorialBoard'), to: p('/journal/editorial-board') },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-goldAccent-400/20 bg-emeraldHeritage-800/95 text-sand-50 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between gap-4 sm:h-20">
        <Link to={p('')} className="flex items-center gap-3 focus:outline-none">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-goldAccent-400/50 bg-emeraldHeritage-700 text-goldAccent-400">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block font-serif text-lg font-bold tracking-wider text-sand-50 sm:text-xl">
              LAZGI &amp; AVESTO
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-[0.24em] text-goldAccent-300">
              ELECTRONIC SCIENTIFIC JOURNAL
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-emeraldHeritage-700 text-goldAccent-300'
                    : 'text-sand-100/90 hover:bg-emeraldHeritage-700/60 hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="hidden items-center gap-3 lg:flex">
          <LanguageSwitcher dark />
          <Button variant="gold" size="sm" asChild>
            <Link to={p('/journal/submit')}>{t('journal:nav.submit')}</Link>
          </Button>
          <Link
            to={isAuthenticated ? '/admin/dashboard' : '/admin/login'}
            title={t('common:nav.adminPanel')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-goldAccent-400/30 text-goldAccent-300 transition hover:bg-emeraldHeritage-700"
          >
            <ShieldCheck className="h-4 w-4" />
          </Link>
        </div>

        {/* Mobile menu button */}
        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher dark />
          <button
            type="button"
            aria-label="Toggle Menu"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-goldAccent-400/30 text-sand-100"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-goldAccent-400/20 bg-emeraldHeritage-900 px-4 pb-6 pt-4 lg:hidden">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-md px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-emeraldHeritage-700 text-goldAccent-300' : 'text-sand-100'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t border-emeraldHeritage-700 pt-3">
              <Button variant="gold" asChild onClick={() => setMobileOpen(false)}>
                <Link to={p('/journal/submit')}>{t('journal:nav.submit')}</Link>
              </Button>
              <Button
                variant="outline"
                className="border-goldAccent-400/30 text-sand-100"
                asChild
                onClick={() => setMobileOpen(false)}
              >
                <Link to={isAuthenticated ? '/admin/dashboard' : '/admin/login'}>
                  {t('common:nav.adminPanel')}
                </Link>
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
