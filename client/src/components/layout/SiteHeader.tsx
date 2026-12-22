import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useParams } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useTranslation } from 'react-i18next';
import { ChevronDown, LogIn, LogOut, Menu, User, X, Landmark, ShieldCheck } from 'lucide-react';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { AuthModal } from '@/components/common/AuthModal';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { SUPPORTED_LANGS, SupportedLang } from '@/lib/utils';

export function SiteHeader() {
  const { t } = useTranslation('common');
  const { lang } = useParams<{ lang: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const currentLang = (SUPPORTED_LANGS.includes(lang as SupportedLang) ? lang : 'uz') as SupportedLang;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileMuseumOpen, setMobileMuseumOpen] = useState(false);
  const [mobileJournalOpen, setMobileJournalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const hasAdminRole = Boolean(user && user.roles.length > 0);

  const p = (path: string) => `/${currentLang}${path}`;

  const museumMenuItems = [
    { label: t('nav.aboutMuseum'), to: p('/museum') },
    { label: t('nav.management'), to: p('/museum/management') },
    { label: t('nav.artifacts'), to: p('/museum/artifacts') },
    { label: t('nav.exhibitions'), to: p('/museum/exhibitions') },
  ];

  const journalMenuItems = [
    { label: t('nav.editorialBoard'), to: p('/journal/editorial-board') },
    { label: t('nav.publishedIssues'), to: p('/journal/issues') },
    { label: t('nav.submitArticle'), to: p('/journal/submit') },
    { label: t('nav.journalContact'), to: p('/journal/contact') },
  ];

  const isMuseumActive =
    location.pathname === p('/museum') || location.pathname.startsWith(p('/museum/'));

  const isJournalActive =
    location.pathname === p('/journal') || location.pathname.startsWith(p('/journal/'));

  const isSubItemActive = (to: string) =>
    to === p('/museum')
      ? location.pathname === to
      : location.pathname === to || location.pathname.startsWith(`${to}/`);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-emeraldHeritage-700 text-goldAccent-300'
        : 'text-sand-100/90 hover:bg-emeraldHeritage-700/60 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-goldAccent-400/20 bg-emeraldHeritage-800/95 text-sand-50 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between gap-4 sm:h-20">
        <Link to={p('')} className="flex items-center gap-3 focus:outline-none">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-goldAccent-400/50 bg-emeraldHeritage-700 text-goldAccent-400">
            <Landmark className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block font-serif text-lg font-bold tracking-wider text-sand-50 sm:text-xl">
              LAZGI &amp; AVESTO
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-[0.24em] text-goldAccent-300">
              MUSEUM · JOURNAL · TOURISM
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          <NavLink to={p('')} end className={navLinkClass}>
            {t('nav.home')}
          </NavLink>

          <DropdownMenu.Root modal={false}>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                className={`group inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-goldAccent-400 ${
                  isMuseumActive
                    ? 'bg-emeraldHeritage-700 text-goldAccent-300'
                    : 'text-sand-100/90 hover:bg-emeraldHeritage-700/60 hover:text-white'
                }`}
              >
                <span>{t('nav.museum')}</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-80 transition-transform duration-150 group-data-[state=open]:rotate-180" />
              </button>
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="start"
                sideOffset={8}
                className="z-50 min-w-[200px] overflow-hidden rounded-lg border border-goldAccent-400/30 bg-emeraldHeritage-900 p-1 text-sand-100 shadow-heritage"
              >
                {museumMenuItems.map((item) => {
                  const active = isSubItemActive(item.to);
                  return (
                    <DropdownMenu.Item
                      key={item.to}
                      onSelect={() => navigate(item.to)}
                      className={`flex cursor-pointer items-center rounded-md px-3 py-2 text-sm outline-none transition-colors ${
                        active
                          ? 'bg-emeraldHeritage-700/80 font-semibold text-goldAccent-300'
                          : 'text-sand-100 focus:bg-emeraldHeritage-700/60 focus:text-white data-[highlighted]:bg-emeraldHeritage-700/60 data-[highlighted]:text-white'
                      }`}
                    >
                      {item.label}
                    </DropdownMenu.Item>
                  );
                })}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          <DropdownMenu.Root modal={false}>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                className={`group inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-goldAccent-400 ${
                  isJournalActive
                    ? 'bg-emeraldHeritage-700 text-goldAccent-300'
                    : 'text-sand-100/90 hover:bg-emeraldHeritage-700/60 hover:text-white'
                }`}
              >
                <span>{t('nav.journal')}</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-80 transition-transform duration-150 group-data-[state=open]:rotate-180" />
              </button>
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="start"
                sideOffset={8}
                className="z-50 min-w-[210px] overflow-hidden rounded-lg border border-goldAccent-400/30 bg-emeraldHeritage-900 p-1 text-sand-100 shadow-heritage"
              >
                {journalMenuItems.map((item) => {
                  const active = isSubItemActive(item.to);
                  return (
                    <DropdownMenu.Item
                      key={item.to}
                      onSelect={() => navigate(item.to)}
                      className={`flex cursor-pointer items-center rounded-md px-3 py-2 text-sm outline-none transition-colors ${
                        active
                          ? 'bg-emeraldHeritage-700/80 font-semibold text-goldAccent-300'
                          : 'text-sand-100 focus:bg-emeraldHeritage-700/60 focus:text-white data-[highlighted]:bg-emeraldHeritage-700/60 data-[highlighted]:text-white'
                      }`}
                    >
                      {item.label}
                    </DropdownMenu.Item>
                  );
                })}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          <Link
            to={`${p('')}#aloqa`}
            onClick={() => {
              if (location.pathname === p('') && location.hash === '#aloqa') {
                document.getElementById('aloqa')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }}
            className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              location.pathname === p('') && location.hash === '#aloqa'
                ? 'bg-emeraldHeritage-700 text-goldAccent-300'
                : 'text-sand-100/90 hover:bg-emeraldHeritage-700/60 hover:text-white'
            }`}
          >
            {t('nav.contact')}
          </Link>

          <NavLink to={p('/tourism')} className={navLinkClass}>
            {t('nav.tourism')}
          </NavLink>
        </nav>

        {/* Right Controls */}
        <div className="hidden items-center gap-3 lg:flex">
          <LanguageSwitcher dark />
          {isAuthenticated && user ? (
            <DropdownMenu.Root modal={false}>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className="inline-flex h-9 items-center gap-2 rounded-md border border-goldAccent-400/40 bg-emeraldHeritage-700/80 px-3 text-xs font-semibold text-sand-50 transition-colors hover:border-goldAccent-400/70 hover:bg-emeraldHeritage-700"
                >
                  <User className="h-3.5 w-3.5 text-goldAccent-300" />
                  <span className="max-w-[120px] truncate">{user.fullName}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-80" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={8}
                  className="z-50 min-w-[180px] overflow-hidden rounded-lg border border-goldAccent-400/30 bg-emeraldHeritage-900 p-1 text-sand-100 shadow-heritage"
                >
                  {hasAdminRole && (
                    <DropdownMenu.Item
                      onSelect={() => navigate('/admin/dashboard')}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-xs text-sand-100 outline-none focus:bg-emeraldHeritage-700/60 focus:text-white data-[highlighted]:bg-emeraldHeritage-700/60"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-goldAccent-300" />
                      {t('nav.adminPanel')}
                    </DropdownMenu.Item>
                  )}
                  <DropdownMenu.Item
                    onSelect={() => void logout()}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-xs text-sand-100 outline-none focus:bg-emeraldHeritage-700/60 focus:text-white data-[highlighted]:bg-emeraldHeritage-700/60"
                  >
                    <LogOut className="h-3.5 w-3.5 text-goldAccent-300" />
                    {t('actions.signOut')}
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          ) : (
            <Button variant="gold" size="sm" onClick={() => setAuthModalOpen(true)}>
              <LogIn className="h-3.5 w-3.5" />
              {t('actions.signIn')}
            </Button>
          )}
          <Link
            to={isAuthenticated && hasAdminRole ? '/admin/dashboard' : '/admin/login'}
            title={t('nav.adminPanel')}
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
            <NavLink
              to={p('')}
              end
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `rounded-md px-3 py-2.5 text-sm font-medium ${
                  isActive ? 'bg-emeraldHeritage-700 text-goldAccent-300' : 'text-sand-100'
                }`
              }
            >
              {t('nav.home')}
            </NavLink>

            <div>
              <button
                type="button"
                aria-expanded={mobileMuseumOpen}
                onClick={() => setMobileMuseumOpen((v) => !v)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium ${
                  isMuseumActive ? 'bg-emeraldHeritage-700 text-goldAccent-300' : 'text-sand-100'
                }`}
              >
                <span>{t('nav.museum')}</span>
                <ChevronDown
                  className={`h-4 w-4 opacity-80 transition-transform duration-150 ${
                    mobileMuseumOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {mobileMuseumOpen && (
                <div className="ml-3 mt-1 flex flex-col gap-1 border-l border-goldAccent-400/30 pl-3">
                  {museumMenuItems.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={`rounded-md px-3 py-2 text-sm ${
                        isSubItemActive(item.to)
                          ? 'bg-emeraldHeritage-700/80 font-semibold text-goldAccent-300'
                          : 'text-sand-100/90 hover:bg-emeraldHeritage-700/50'
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div>
              <button
                type="button"
                aria-expanded={mobileJournalOpen}
                onClick={() => setMobileJournalOpen((v) => !v)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium ${
                  isJournalActive ? 'bg-emeraldHeritage-700 text-goldAccent-300' : 'text-sand-100'
                }`}
              >
                <span>{t('nav.journal')}</span>
                <ChevronDown
                  className={`h-4 w-4 opacity-80 transition-transform duration-150 ${
                    mobileJournalOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {mobileJournalOpen && (
                <div className="ml-3 mt-1 flex flex-col gap-1 border-l border-goldAccent-400/30 pl-3">
                  {journalMenuItems.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={`rounded-md px-3 py-2 text-sm ${
                        isSubItemActive(item.to)
                          ? 'bg-emeraldHeritage-700/80 font-semibold text-goldAccent-300'
                          : 'text-sand-100/90 hover:bg-emeraldHeritage-700/50'
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link
              to={`${p('')}#aloqa`}
              onClick={() => {
                setMobileOpen(false);
                if (location.pathname === p('') && location.hash === '#aloqa') {
                  document.getElementById('aloqa')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
              className={`rounded-md px-3 py-2.5 text-sm font-medium ${
                location.pathname === p('') && location.hash === '#aloqa'
                  ? 'bg-emeraldHeritage-700 text-goldAccent-300'
                  : 'text-sand-100'
              }`}
            >
              {t('nav.contact')}
            </Link>

            <NavLink
              to={p('/tourism')}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `rounded-md px-3 py-2.5 text-sm font-medium ${
                  isActive ? 'bg-emeraldHeritage-700 text-goldAccent-300' : 'text-sand-100'
                }`
              }
            >
              {t('nav.tourism')}
            </NavLink>

            <div className="mt-3 flex flex-col gap-2 border-t border-emeraldHeritage-700 pt-3">
              {isAuthenticated && user ? (
                <Button
                  variant="gold"
                  onClick={() => {
                    setMobileOpen(false);
                    void logout();
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  {t('actions.signOut')} ({user.fullName})
                </Button>
              ) : (
                <Button
                  variant="gold"
                  onClick={() => {
                    setMobileOpen(false);
                    setAuthModalOpen(true);
                  }}
                >
                  <LogIn className="h-4 w-4" />
                  {t('actions.signIn')}
                </Button>
              )}
              <Button variant="outline" className="border-goldAccent-400/30 text-sand-100" asChild onClick={() => setMobileOpen(false)}>
                <Link to={isAuthenticated && hasAdminRole ? '/admin/dashboard' : '/admin/login'}>
                  {t('nav.adminPanel')}
                </Link>
              </Button>
            </div>
          </nav>
        </div>
      )}

      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
    </header>
  );
}
