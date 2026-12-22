import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Compass, Eye, Search, X } from 'lucide-react';
import { museumService } from '@/modules/museum/services/museumService';
import { journalService } from '@/modules/journal/services/journalService';
import {
  Breadcrumbs,
  DemoBadge,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  Pagination,
  SectionHeading,
} from '@/components/common/States';
import { ArtifactCard, ArticleCard, ExhibitionCard } from '@/components/common/DomainCards';
import { Button } from '@/components/ui/button';
import { Input, SelectNative } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { useSeo } from '@/hooks/useSeo';
import { getLocalizedField, resolveMediaUrl } from '@/lib/utils';

// Shared CMS Page Viewer for /museum, /museum/lazgi, /museum/avesto
export function MuseumStaticPage({
  slug,
  fallbackTitleKey,
  showRelatedArtifacts = false,
  showRelatedArticles = false,
}: {
  slug: 'about-museum' | 'management' | 'lazgi' | 'avesto';
  fallbackTitleKey: string;
  showRelatedArtifacts?: boolean;
  showRelatedArticles?: boolean;
}) {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const { t } = useTranslation(['museum', 'common']);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['museum-page', slug],
    queryFn: () => museumService.getMuseumPageBySlug(slug),
  });

  const { data: artifactsData } = useQuery({
    queryKey: ['artifacts-by-section', slug],
    queryFn: () =>
      museumService.getArtifacts({
        category: slug === 'lazgi' ? 'lazgi-heritage' : slug === 'avesto' ? 'avesto-heritage' : undefined,
        limit: 3,
      }),
    enabled: showRelatedArtifacts,
  });

  const { data: articlesData } = useQuery({
    queryKey: ['articles-for-lazgi'],
    queryFn: () => journalService.getArticles({ limit: 3 }),
    enabled: showRelatedArticles,
  });

  const page = data?.item;
  const title =
    getLocalizedField(page as unknown as Record<string, unknown>, 'title', lang) ||
    t(`museum:${fallbackTitleKey}`);
  const content = getLocalizedField(page as unknown as Record<string, unknown>, 'content', lang);

  useSeo({ title, description: content.slice(0, 160), image: resolveMediaUrl(page?.cover_image) });

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('common:nav.museum'), to: `/${lang}/museum` },
          ...(slug !== 'about-museum' ? [{ label: title }] : []),
        ]}
      />

      {/* Quick Museum Sub-navigation */}
      <div className="mb-8 flex flex-wrap gap-2">
        {[
          { to: `/${lang}/museum`, label: t('museum:aboutTitle') },
          { to: `/${lang}/museum/management`, label: t('museum:managementTitle') },
          { to: `/${lang}/museum/lazgi`, label: t('museum:lazgiTitle') },
          { to: `/${lang}/museum/avesto`, label: t('museum:avestoTitle') },
          { to: `/${lang}/museum/artifacts`, label: t('museum:artifactsTitle') },
          { to: `/${lang}/museum/exhibitions`, label: t('museum:exhibitionsTitle') },
          { to: `/${lang}/museum/gallery`, label: t('museum:galleryTitle') },
          { to: `/${lang}/museum/virtual-tour`, label: t('museum:virtualTourTitle') },
        ].map((link) => (
          <Button key={link.to} variant="outline" size="sm" asChild>
            <Link to={link.to}>{link.label}</Link>
          </Button>
        ))}
      </div>

      {isLoading ? (
        <LoadingSkeleton count={1} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <article className="overflow-hidden rounded-2xl border border-sand-300 bg-white shadow-card">
          {page?.cover_image && (
            <div className="relative h-72 sm:h-96">
              <img
                src={resolveMediaUrl(page.cover_image)}
                alt={title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-emeraldHeritage-900/75 via-transparent" />
              <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-serif text-3xl font-bold text-sand-50 sm:text-5xl">{title}</h1>
                <DemoBadge show={page.is_demo} />
              </div>
            </div>
          )}
          <div className="prose prose-stone max-w-none p-6 sm:p-10">
            <div className="whitespace-pre-line text-base leading-8 text-ink-muted">{content}</div>
          </div>
        </article>
      )}

      {showRelatedArtifacts && (artifactsData?.items.length ?? 0) > 0 && (
        <section className="mt-14">
          <SectionHeading title={t('museum:detail.relatedArtifacts')} />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {artifactsData?.items.map((a) => (
              <ArtifactCard key={a.id} artifact={a} lang={lang} />
            ))}
          </div>
        </section>
      )}

      {showRelatedArticles && (articlesData?.items.length ?? 0) > 0 && (
        <section className="mt-14">
          <SectionHeading title={t('common:nav.journal')} />
          <div className="grid gap-4 md:grid-cols-3">
            {articlesData?.items.map((art) => (
              <ArticleCard key={art.id} article={art} lang={lang} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// /museum/artifacts
export function ArtifactsListPage() {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const { t } = useTranslation(['museum', 'common']);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [period, setPeriod] = useState('');
  const [page, setPage] = useState(1);

  useSeo({ title: t('museum:artifactsTitle'), description: t('museum:artifactsSubtitle') });

  const { data: catData } = useQuery({
    queryKey: ['museum-categories'],
    queryFn: museumService.getCategories,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['artifacts', { search, category, period, page }],
    queryFn: () =>
      museumService.getArtifacts({
        search: search || undefined,
        category: category !== 'all' ? category : undefined,
        period: period || undefined,
        page,
        limit: 9,
      }),
  });

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('common:nav.museum'), to: `/${lang}/museum` },
          { label: t('museum:artifactsTitle') },
        ]}
      />
      <SectionHeading
        eyebrow={t('museum:sectionTitle')}
        title={t('museum:artifactsTitle')}
        subtitle={t('museum:artifactsSubtitle')}
      />

      {/* Filter Panel */}
      <Card className="mb-8 p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-subtle" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t('museum:filters.searchPlaceholder')}
              className="pl-9"
            />
          </div>
          <SelectNative
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">{t('museum:filters.allCategories')}</option>
            {catData?.items.map((c) => (
              <option key={c.id} value={c.slug}>
                {getLocalizedField(c as unknown as Record<string, unknown>, 'name', lang)}
              </option>
            ))}
          </SelectNative>
          <Input
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              setPage(1);
            }}
            placeholder={t('museum:filters.periodPlaceholder')}
          />
        </div>
      </Card>

      {isLoading ? (
        <LoadingSkeleton count={6} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        <EmptyState />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((a) => (
              <ArtifactCard key={a.id} artifact={a} lang={lang} />
            ))}
          </div>
          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}

// /museum/artifacts/:slug
export function ArtifactDetailPage() {
  const { lang = 'uz', slug = '' } = useParams<{ lang: string; slug: string }>();
  const { t } = useTranslation(['museum', 'common']);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['artifact-detail', slug],
    queryFn: () => museumService.getArtifactBySlug(slug),
    enabled: Boolean(slug),
  });

  const artifact = data?.item;
  const title = getLocalizedField(artifact as unknown as Record<string, unknown>, 'title', lang);
  const desc = getLocalizedField(artifact as unknown as Record<string, unknown>, 'description', lang);
  const category = getLocalizedField(
    artifact as unknown as Record<string, unknown>,
    'category_name',
    lang
  );

  useSeo({
    title: title || t('museum:artifactsTitle'),
    description: desc.slice(0, 160),
    image: resolveMediaUrl(artifact?.cover_image),
  });

  if (isLoading) {
    return (
      <div className="container py-12">
        <LoadingSkeleton count={1} />
      </div>
    );
  }
  if (isError || !artifact) {
    return (
      <div className="container py-12">
        <ErrorState onRetry={() => void refetch()} />
      </div>
    );
  }

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('museum:artifactsTitle'), to: `/${lang}/museum/artifacts` },
          { label: title },
        ]}
      />

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-sand-300 bg-white shadow-card">
            <img
              src={resolveMediaUrl(artifact.cover_image)}
              alt={title}
              className="max-h-[520px] w-full object-cover"
            />
          </div>

          {data.media.length > 0 && (
            <div className="mt-4 grid grid-cols-3 gap-3">
              {data.media.map((m) => (
                <a
                  key={m.id}
                  href={resolveMediaUrl(m.media_url)}
                  target="_blank"
                  rel="noreferrer"
                  className="overflow-hidden rounded-lg border border-sand-300"
                >
                  <img
                    src={resolveMediaUrl(m.media_url)}
                    alt={getLocalizedField(m as unknown as Record<string, unknown>, 'alt', lang) || title}
                    loading="lazy"
                    className="h-28 w-full object-cover"
                  />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="mb-3 flex flex-wrap gap-2">
            {category && (
              <span className="rounded-full bg-emeraldHeritage-700 px-3 py-1 text-xs font-medium text-goldAccent-300">
                {category}
              </span>
            )}
            <DemoBadge show={artifact.is_demo} />
          </div>
          <h1 className="font-serif text-3xl font-bold text-emeraldHeritage-800 sm:text-4xl">
            {title}
          </h1>

          <Card className="my-6">
            <CardContent className="grid grid-cols-2 gap-4 p-5 text-sm">
              <div>
                <p className="text-xs text-ink-subtle">{t('museum:detail.period')}</p>
                <p className="font-semibold text-ink">{artifact.historical_period || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-ink-subtle">{t('museum:detail.origin')}</p>
                <p className="font-semibold text-ink">{artifact.origin || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-ink-subtle">{t('museum:detail.material')}</p>
                <p className="font-semibold text-ink">{artifact.material || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-ink-subtle">{t('museum:detail.category')}</p>
                <p className="font-semibold text-ink">{category || '—'}</p>
              </div>
            </CardContent>
          </Card>

          <div className="whitespace-pre-line text-base leading-relaxed text-ink-muted">{desc}</div>
        </div>
      </div>

      {data.related.length > 0 && (
        <section className="mt-16">
          <SectionHeading title={t('museum:detail.relatedArtifacts')} />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.related.map((r) => (
              <ArtifactCard key={r.id} artifact={r} lang={lang} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// /museum/exhibitions
export function ExhibitionsPage() {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const { t } = useTranslation(['museum', 'common']);
  const [state, setState] = useState('all');

  useSeo({ title: t('museum:exhibitionsTitle') });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['exhibitions', state],
    queryFn: () => museumService.getExhibitions({ state: state !== 'all' ? state : undefined }),
  });

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('common:nav.museum'), to: `/${lang}/museum` },
          { label: t('museum:exhibitionsTitle') },
        ]}
      />
      <SectionHeading
        eyebrow={t('museum:sectionTitle')}
        title={t('museum:exhibitionsTitle')}
        action={
          <SelectNative
            value={state}
            onChange={(e) => setState(e.target.value)}
            className="w-48"
          >
            <option value="all">{t('museum:filters.allStates')}</option>
            <option value="ongoing">{t('museum:filters.ongoing')}</option>
            <option value="planned">{t('museum:filters.planned')}</option>
            <option value="completed">{t('museum:filters.completed')}</option>
          </SelectNative>
        }
      />
      {isLoading ? (
        <LoadingSkeleton count={2} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        <EmptyState />
      ) : (
        <div className="space-y-6">
          {data.items.map((ex) => (
            <ExhibitionCard key={ex.id} exhibition={ex} lang={lang} />
          ))}
        </div>
      )}
    </div>
  );
}

// /museum/gallery
export function GalleryPage() {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const { t } = useTranslation(['museum', 'common']);
  const [lightboxImg, setLightboxImg] = useState<{ src: string; alt: string } | null>(null);

  useSeo({ title: t('museum:galleryTitle') });

  const { data, isLoading } = useQuery({
    queryKey: ['museum-gallery'],
    queryFn: () => museumService.getGallery(),
  });

  const galleryItems = data?.items.length
    ? data.items.map((g) => ({
        id: g.id,
        src: resolveMediaUrl(g.url),
        alt: g.alt_text || g.file_name,
        type: g.file_type,
      }))
    : [
        { id: 'd1', src: '/images/hero-museum.jpg', alt: 'Museum Atrium (Sample)', type: 'image' },
        { id: 'd2', src: '/images/lazgi-heritage.jpg', alt: 'Lazgi Exhibition (Sample)', type: 'image' },
        { id: 'd3', src: '/images/avesto-heritage.jpg', alt: 'Avesto Exhibition (Sample)', type: 'image' },
        { id: 'd4', src: '/images/khorezm-tourism.jpg', alt: 'Khorezm Heritage (Sample)', type: 'image' },
      ];

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('common:nav.museum'), to: `/${lang}/museum` },
          { label: t('museum:galleryTitle') },
        ]}
      />
      <SectionHeading eyebrow={t('museum:sectionTitle')} title={t('museum:galleryTitle')} />

      {isLoading ? (
        <LoadingSkeleton count={4} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {galleryItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxImg({ src: item.src, alt: item.alt })}
              className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-sand-300 bg-sand-200 text-left"
            >
              {item.type === 'video' ? (
                <video src={item.src} controls className="h-full w-full object-cover" />
              ) : (
                <>
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/60 via-transparent p-4 opacity-0 transition-opacity group-hover:opacity-100">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                      <Eye className="h-4 w-4" /> {item.alt}
                    </span>
                  </div>
                </>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxImg && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxImg(null)}
        >
          <button
            type="button"
            aria-label="Close"
            onClick={() => setLightboxImg(null)}
            className="absolute right-5 top-5 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={lightboxImg.src}
            alt={lightboxImg.alt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[90vw] rounded-lg object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}

// /museum/virtual-tour
export function VirtualTourPage() {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const { t } = useTranslation(['museum', 'common']);

  useSeo({ title: t('museum:virtualTourTitle') });

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('common:nav.museum'), to: `/${lang}/museum` },
          { label: t('museum:virtualTourTitle') },
        ]}
      />
      <SectionHeading eyebrow={t('museum:sectionTitle')} title={t('museum:virtualTourTitle')} />

      <Card className="overflow-hidden">
        <div className="relative h-72 bg-emeraldHeritage-900 sm:h-96">
          <img
            src="/images/hero-museum.jpg"
            alt={t('museum:virtualTourTitle')}
            className="h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-sand-50">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-goldAccent-400/50 bg-emeraldHeritage-800/80 text-goldAccent-300">
              <Compass className="h-8 w-8" />
            </div>
            <h2 className="font-serif text-3xl font-bold">{t('museum:virtualTourTitle')}</h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-sand-200 sm:text-base">
              {t('museum:virtualTourNotice')}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button variant="gold" asChild>
                <Link to={`/${lang}/museum/artifacts`}>{t('museum:artifactsTitle')}</Link>
              </Button>
              <Button variant="outline" className="border-goldAccent-300/60 text-sand-50" asChild>
                <Link to={`/${lang}/museum/gallery`}>{t('museum:galleryTitle')}</Link>
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
