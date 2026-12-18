import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Send, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SectionHeading } from '@/components/common/States';
import { ArticleCard, JournalIssueCard } from '@/components/common/DomainCards';
import { useSeo } from '@/hooks/useSeo';
import { adminService } from '@/services/adminService';
import { journalService } from '@/modules/journal/services/journalService';
import { getLocalizedField, resolveMediaUrl } from '@/lib/utils';

export function HomePage() {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const { t } = useTranslation(['common', 'journal']);

  const { data: settingsData } = useQuery({
    queryKey: ['public-settings'],
    queryFn: adminService.getPublicSettings,
  });
  const { data: journalData } = useQuery({
    queryKey: ['journal-info'],
    queryFn: journalService.getJournalInfo,
  });

  const blocks = settingsData?.settings?.homepage_blocks ?? {
    showHero: true,
    showLatestJournal: true,
  };
  const hero = settingsData?.settings?.hero;
  const heroTitle =
    getLocalizedField(hero as Record<string, unknown>, 'title', lang) || t('common:brand');
  const heroSubtitle = getLocalizedField(hero as Record<string, unknown>, 'subtitle', lang);

  useSeo({
    title: heroTitle,
    description: heroSubtitle || t('common:footer.aboutText'),
    image: resolveMediaUrl(hero?.cover_image || '/images/avesto-heritage.jpg'),
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Periodical',
      name: 'LAZGI & AVESTO',
      description: heroSubtitle,
    },
  });

  const p = (path: string) => `/${lang}${path}`;

  return (
    <div>
      {/* 1. HERO SECTION */}
      {blocks.showHero !== false && (
        <section className="relative overflow-hidden bg-emeraldHeritage-900 text-sand-50">
          <div className="absolute inset-0">
            <img
              src={resolveMediaUrl(hero?.cover_image || '/images/avesto-heritage.jpg')}
              alt={heroTitle}
              className="h-full w-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-emeraldHeritage-900/95 via-emeraldHeritage-900/80 to-emeraldHeritage-900/45" />
          </div>

          <div className="container relative py-20 sm:py-28 lg:py-36">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-goldAccent-400/40 bg-emeraldHeritage-800/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-goldAccent-300 backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" />
                {t('journal:title')}
              </div>
              <h1 className="font-serif text-4xl font-bold leading-tight tracking-tight text-sand-50 sm:text-6xl">
                {heroTitle}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-sand-100/90 sm:text-lg">
                {heroSubtitle}
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Button variant="gold" size="lg" asChild>
                  <Link to={p('/journal')}>
                    <BookOpen className="h-4 w-4" />
                    {t('common:actions.exploreJournal')}
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="border-goldAccent-300/60 text-sand-50 hover:bg-emeraldHeritage-800"
                  asChild
                >
                  <Link to={p('/journal/submit')}>
                    <Send className="h-4 w-4" />
                    {t('journal:nav.submit')}
                  </Link>
                </Button>
              </div>
            </div>
          </div>
          <div className="heritage-divider" />
        </section>
      )}

      {/* 2. ELECTRONIC SCIENTIFIC JOURNAL */}
      {blocks.showLatestJournal !== false && (
        <section className="container py-16 sm:py-20">
          <SectionHeading
            eyebrow={t('journal:title')}
            title={
              getLocalizedField(
                journalData?.journal as unknown as Record<string, unknown>,
                'title',
                lang
              ) || t('journal:title')
            }
            subtitle={t('journal:subtitle')}
            action={
              <div className="flex gap-2">
                <Button variant="outline" asChild>
                  <Link to={p('/journal')}>
                    <BookOpen className="h-4 w-4" />
                    {t('common:actions.viewAll')}
                  </Link>
                </Button>
                <Button variant="gold" asChild>
                  <Link to={p('/journal/submit')}>{t('journal:nav.submit')}</Link>
                </Button>
              </div>
            }
          />

          <div className="grid gap-8 lg:grid-cols-3">
            {journalData?.currentIssue && (
              <div className="lg:col-span-1">
                <JournalIssueCard issue={journalData.currentIssue} lang={lang} />
              </div>
            )}
            <div className="space-y-4 lg:col-span-2">
              {journalData?.latestArticles.slice(0, 3).map((art) => (
                <ArticleCard key={art.id} article={art} lang={lang} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
