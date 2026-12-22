import { useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, Compass, Landmark, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SectionHeading, LoadingSkeleton } from '@/components/common/States';
import { ContactSection } from '@/components/common/ContactSection';
import {
  ArtifactCard,
  ArticleCard,
  ExhibitionCard,
  JournalIssueCard,
  TourPackageCard,
} from '@/components/common/DomainCards';
import { useSeo } from '@/hooks/useSeo';
import { adminService } from '@/services/adminService';
import { museumService } from '@/modules/museum/services/museumService';
import { journalService } from '@/modules/journal/services/journalService';
import { tourismService } from '@/modules/tourism/services/tourismService';
import { getLocalizedField, resolveMediaUrl } from '@/lib/utils';

export function HomePage() {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const location = useLocation();
  const { t } = useTranslation(['common', 'museum', 'journal', 'tourism']);

  useEffect(() => {
    if (location.hash === '#aloqa') {
      const el = document.getElementById('aloqa');
      if (el) {
        requestAnimationFrame(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      }
    }
  }, [location.hash]);

  const { data: settingsData } = useQuery({
    queryKey: ['public-settings'],
    queryFn: adminService.getPublicSettings,
  });
  const { data: pagesData } = useQuery({
    queryKey: ['museum-pages'],
    queryFn: () => museumService.getMuseumPages(),
  });
  const { data: artifactsData, isLoading: loadingArtifacts } = useQuery({
    queryKey: ['featured-artifacts'],
    queryFn: () => museumService.getArtifacts({ featured: true, limit: 3 }),
  });
  const { data: exhibitionsData } = useQuery({
    queryKey: ['home-exhibitions'],
    queryFn: () => museumService.getExhibitions(),
  });
  const { data: journalData } = useQuery({
    queryKey: ['journal-info'],
    queryFn: journalService.getJournalInfo,
  });
  const { data: toursData } = useQuery({
    queryKey: ['featured-tours'],
    queryFn: () => tourismService.getTourPackages({ featured: true }),
  });
  const { data: galleryData } = useQuery({
    queryKey: ['home-gallery'],
    queryFn: () => museumService.getGallery(),
  });

  const blocks = settingsData?.settings?.homepage_blocks ?? {
    showHero: true,
    showAbout: true,
    showLazgi: true,
    showAvesto: true,
    showFeaturedArtifacts: true,
    showExhibitions: true,
    showLatestJournal: true,
    showFeaturedTours: true,
    showGallery: true,
  };
  const hero = settingsData?.settings?.hero;
  const heroTitle =
    getLocalizedField(hero as Record<string, unknown>, 'title', lang) || t('common:brand');
  const heroSubtitle = getLocalizedField(hero as Record<string, unknown>, 'subtitle', lang);

  useSeo({
    title: heroTitle,
    description: heroSubtitle || t('common:footer.aboutText'),
    image: resolveMediaUrl(hero?.cover_image || '/images/hero-museum.jpg'),
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Museum',
      name: 'LAZGI & AVESTO MUSEUM',
      description: heroSubtitle,
    },
  });

  const aboutPage = pagesData?.items.find((p) => p.slug === 'about-museum');
  const lazgiPage = pagesData?.items.find((p) => p.slug === 'lazgi');
  const avestoPage = pagesData?.items.find((p) => p.slug === 'avesto');

  const p = (path: string) => `/${lang}${path}`;

  return (
    <div>
      {/* 1. HERO SECTION */}
      {blocks.showHero !== false && (
        <section className="relative overflow-hidden bg-emeraldHeritage-900 text-sand-50">
          <div className="absolute inset-0">
            <img
              src={resolveMediaUrl(hero?.cover_image || '/images/hero-museum.jpg')}
              alt={heroTitle}
              className="h-full w-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-emeraldHeritage-900/95 via-emeraldHeritage-900/80 to-emeraldHeritage-900/45" />
          </div>

          <div className="container relative py-20 sm:py-28 lg:py-36">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-goldAccent-400/40 bg-emeraldHeritage-800/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-goldAccent-300 backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" />
                Cultural Heritage · Research · Tourism
              </div>
              <h1 className="font-serif text-4xl font-bold leading-tight tracking-tight text-sand-50 sm:text-6xl">
                {heroTitle}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-sand-100/90 sm:text-lg">
                {heroSubtitle}
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Button variant="gold" size="lg" asChild>
                  <Link to={p('/museum')}>
                    <Landmark className="h-4 w-4" />
                    {t('common:actions.exploreMuseum')}
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="border-goldAccent-300/60 text-sand-50 hover:bg-emeraldHeritage-800"
                  asChild
                >
                  <Link to={p('/tourism/booking')}>
                    <Compass className="h-4 w-4" />
                    {t('common:actions.bookTour')}
                  </Link>
                </Button>
              </div>
            </div>
          </div>
          <div className="heritage-divider" />
        </section>
      )}

      {/* 2. ABOUT MUSEUM */}
      {blocks.showAbout !== false && (
        <section className="container py-16 sm:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <SectionHeading
                eyebrow={t('museum:sectionTitle')}
                title={
                  getLocalizedField(aboutPage as unknown as Record<string, unknown>, 'title', lang) ||
                  t('museum:aboutTitle')
                }
                subtitle={
                  getLocalizedField(aboutPage as unknown as Record<string, unknown>, 'content', lang)
                }
              />
              <div className="flex flex-wrap gap-3">
                <Button asChild>
                  <Link to={p('/museum')}>
                    {t('common:actions.viewDetails')} <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link to={p('/museum/virtual-tour')}>{t('museum:virtualTourTitle')}</Link>
                </Button>
              </div>
            </div>
            <div className="relative overflow-hidden rounded-2xl border border-goldAccent-400/30 shadow-heritage">
              <img
                src={resolveMediaUrl(aboutPage?.cover_image || '/images/hero-museum.jpg')}
                alt={t('museum:aboutTitle')}
                loading="lazy"
                className="h-80 w-full object-cover sm:h-96"
              />
            </div>
          </div>
        </section>
      )}

      {/* 3 & 4. LAZGI & AVESTO HERITAGE SHOWCASE */}
      {(blocks.showLazgi !== false || blocks.showAvesto !== false) && (
        <section className="bg-sand-100/75 py-16 sm:py-20">
          <div className="container grid gap-8 lg:grid-cols-2">
            {blocks.showLazgi !== false && (
              <div className="overflow-hidden rounded-2xl border border-sand-300 bg-white shadow-card">
                <img
                  src={resolveMediaUrl(lazgiPage?.cover_image || '/images/lazgi-heritage.jpg')}
                  alt={t('museum:lazgiTitle')}
                  loading="lazy"
                  className="h-64 w-full object-cover"
                />
                <div className="p-7">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-goldAccent-700">
                    Lazgi
                  </p>
                  <h3 className="mt-1 font-serif text-3xl font-bold text-emeraldHeritage-800">
                    {getLocalizedField(lazgiPage as unknown as Record<string, unknown>, 'title', lang) ||
                      t('museum:lazgiTitle')}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted line-clamp-4">
                    {getLocalizedField(lazgiPage as unknown as Record<string, unknown>, 'content', lang)}
                  </p>
                  <Button variant="outline" className="mt-5" asChild>
                    <Link to={p('/museum/lazgi')}>
                      {t('common:actions.viewDetails')} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            )}

            {blocks.showAvesto !== false && (
              <div className="overflow-hidden rounded-2xl border border-sand-300 bg-white shadow-card">
                <img
                  src={resolveMediaUrl(avestoPage?.cover_image || '/images/avesto-heritage.jpg')}
                  alt={t('museum:avestoTitle')}
                  loading="lazy"
                  className="h-64 w-full object-cover"
                />
                <div className="p-7">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-goldAccent-700">
                    Avesto
                  </p>
                  <h3 className="mt-1 font-serif text-3xl font-bold text-emeraldHeritage-800">
                    {getLocalizedField(avestoPage as unknown as Record<string, unknown>, 'title', lang) ||
                      t('museum:avestoTitle')}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted line-clamp-4">
                    {getLocalizedField(avestoPage as unknown as Record<string, unknown>, 'content', lang)}
                  </p>
                  <Button variant="outline" className="mt-5" asChild>
                    <Link to={p('/museum/avesto')}>
                      {t('common:actions.viewDetails')} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 5. FEATURED ARTIFACTS */}
      {blocks.showFeaturedArtifacts !== false && (
        <section className="container py-16 sm:py-20">
          <SectionHeading
            eyebrow={t('museum:sectionTitle')}
            title={t('museum:artifactsTitle')}
            subtitle={t('museum:artifactsSubtitle')}
            action={
              <Button variant="outline" asChild>
                <Link to={p('/museum/artifacts')}>
                  {t('common:actions.viewAll')} <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            }
          />
          {loadingArtifacts ? (
            <LoadingSkeleton count={3} />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {artifactsData?.items.map((a) => (
                <ArtifactCard key={a.id} artifact={a} lang={lang} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* 6. EXHIBITIONS */}
      {blocks.showExhibitions !== false && (exhibitionsData?.items.length ?? 0) > 0 && (
        <section className="bg-sand-100/60 py-16">
          <div className="container">
            <SectionHeading
              eyebrow={t('museum:sectionTitle')}
              title={t('museum:exhibitionsTitle')}
              action={
                <Button variant="outline" asChild>
                  <Link to={p('/museum/exhibitions')}>
                    {t('common:actions.viewAll')} <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              }
            />
            <div className="space-y-6">
              {exhibitionsData?.items.slice(0, 2).map((ex) => (
                <ExhibitionCard key={ex.id} exhibition={ex} lang={lang} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. ELECTRONIC SCIENTIFIC JOURNAL */}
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

      {/* 8. RECOMMENDED TOUR PACKAGES */}
      {blocks.showFeaturedTours !== false && (
        <section className="heritage-pattern py-16 text-sand-50 sm:py-20">
          <div className="container">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-goldAccent-300">
                  {t('tourism:title')}
                </p>
                <h2 className="mt-1 font-serif text-3xl font-bold text-sand-50 sm:text-4xl">
                  {t('tourism:packagesTitle')}
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-sand-200/85">
                  {t('tourism:subtitle')}
                </p>
              </div>
              <Button variant="gold" asChild>
                <Link to={p('/tourism/packages')}>
                  {t('common:actions.viewAll')} <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {toursData?.items.slice(0, 3).map((pkg) => (
                <TourPackageCard key={pkg.id} pkg={pkg} lang={lang} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 9. GALLERY PREVIEW */}
      {blocks.showGallery !== false && (
        <section className="container py-16">
          <SectionHeading
            eyebrow={t('museum:sectionTitle')}
            title={t('museum:galleryTitle')}
            action={
              <Button variant="outline" asChild>
                <Link to={p('/museum/gallery')}>
                  {t('common:actions.viewAll')} <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            }
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {(galleryData?.items.length
              ? galleryData.items.slice(0, 4).map((g) => ({
                  id: g.id,
                  src: resolveMediaUrl(g.url),
                  alt: g.alt_text || g.file_name,
                }))
              : [
                  { id: '1', src: '/images/hero-museum.jpg', alt: 'Museum Interior' },
                  { id: '2', src: '/images/lazgi-heritage.jpg', alt: 'Lazgi Heritage' },
                  { id: '3', src: '/images/avesto-heritage.jpg', alt: 'Avesto Heritage' },
                  { id: '4', src: '/images/khorezm-tourism.jpg', alt: 'Khorezm Architecture' },
                ]
            ).map((img) => (
              <Link
                key={img.id}
                to={p('/museum/gallery')}
                className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-sand-300"
              >
                <img
                  src={img.src}
                  alt={img.alt}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 10. CONTACT & INQUIRY SECTION */}
      <ContactSection contact={settingsData?.settings?.contact} />
    </div>
  );
}
