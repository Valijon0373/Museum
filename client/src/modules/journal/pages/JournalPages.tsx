import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Mail,
  MapPin,
  Phone,
  Quote,
  Search,
  Send,
  Users,
} from 'lucide-react';
import { journalService } from '@/modules/journal/services/journalService';
import { adminService } from '@/services/adminService';
import {
  Breadcrumbs,
  DemoBadge,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  Pagination,
  SectionHeading,
} from '@/components/common/States';
import { ArticleCard, JournalIssueCard } from '@/components/common/DomainCards';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, SelectNative, Textarea } from '@/components/ui/input';
import { useSeo } from '@/hooks/useSeo';
import { formatLocalizedDate, getLocalizedField, resolveMediaUrl } from '@/lib/utils';

function JournalSubNav({ lang }: { lang: string }) {
  const { t } = useTranslation('journal');
  const links = [
    { to: `/${lang}/journal`, label: t('nav.overview') },
    { to: `/${lang}/journal/about`, label: t('nav.about') },
    { to: `/${lang}/journal/editorial-board`, label: t('nav.editorialBoard') },
    { to: `/${lang}/journal/issues`, label: t('nav.issues') },
    { to: `/${lang}/journal/articles`, label: t('nav.articles') },
    { to: `/${lang}/journal/publishing-ethics`, label: t('nav.ethics') },
    { to: `/${lang}/journal/contact`, label: t('nav.contact') },
    { to: `/${lang}/journal/submit`, label: t('nav.submit'), highlight: true },
  ];
  return (
    <div className="mb-8 flex flex-wrap gap-2">
      {links.map((l) => (
        <Button key={l.to} variant={l.highlight ? 'gold' : 'outline'} size="sm" asChild>
          <Link to={l.to}>{l.label}</Link>
        </Button>
      ))}
    </div>
  );
}

// /journal
export function JournalHomePage() {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const { t } = useTranslation(['journal', 'common']);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['journal-info'],
    queryFn: journalService.getJournalInfo,
  });

  const journal = data?.journal;
  const title =
    getLocalizedField(journal as unknown as Record<string, unknown>, 'title', lang) ||
    t('journal:title');
  const desc = getLocalizedField(journal as unknown as Record<string, unknown>, 'description', lang);

  useSeo({ title, description: desc || t('journal:subtitle') });

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('journal:title') },
        ]}
      />
      <JournalSubNav lang={lang} />

      {isLoading ? (
        <LoadingSkeleton count={2} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <>
          <Card className="mb-10 overflow-hidden bg-emeraldHeritage-900 text-sand-50">
            <CardContent className="p-8 sm:p-10">
              <div className="flex flex-wrap items-start justify-between gap-6">
                <div className="max-w-3xl">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-goldAccent-300">
                    {t('journal:title')}
                  </p>
                  <h1 className="mt-2 font-serif text-3xl font-bold sm:text-5xl">{title}</h1>
                  <p className="mt-4 text-sm leading-relaxed text-sand-200 sm:text-base">{desc}</p>
                  <div className="mt-6 flex flex-wrap gap-6 text-xs text-goldAccent-200">
                    <span>
                      <strong>{t('journal:meta.issn')}:</strong>{' '}
                      {journal?.issn || t('common:states.notConfigured')}
                    </span>
                    <span>
                      <strong>{t('journal:meta.frequency')}:</strong>{' '}
                      {journal?.frequency || t('common:states.notConfigured')}
                    </span>
                  </div>
                </div>
                <Button variant="gold" size="lg" asChild>
                  <Link to={`/${lang}/journal/submit`}>
                    <Send className="h-4 w-4" />
                    {t('journal:nav.submit')}
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-10 lg:grid-cols-3">
            <div>
              <h2 className="mb-4 font-serif text-2xl font-bold text-emeraldHeritage-800">
                {t('journal:meta.currentIssue')}
              </h2>
              {data?.currentIssue ? (
                <JournalIssueCard issue={data.currentIssue} lang={lang} />
              ) : (
                <EmptyState />
              )}
            </div>
            <div className="lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-serif text-2xl font-bold text-emeraldHeritage-800">
                  {t('journal:meta.latestArticles')}
                </h2>
                <Link
                  to={`/${lang}/journal/articles`}
                  className="text-sm font-semibold text-emeraldHeritage-700 hover:underline"
                >
                  {t('common:actions.viewAll')}
                </Link>
              </div>
              {data?.latestArticles.length ? (
                <div className="space-y-4">
                  {data.latestArticles.map((a) => (
                    <ArticleCard key={a.id} article={a} lang={lang} />
                  ))}
                </div>
              ) : (
                <EmptyState />
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// /journal/about, /journal/publishing-ethics, /journal/editorial-board, /journal/contact
export function JournalInfoSubPage({
  section,
}: {
  section: 'about' | 'ethics' | 'editorial-board' | 'contact';
}) {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const { t } = useTranslation(['journal', 'common']);

  const { data, isLoading } = useQuery({
    queryKey: ['journal-info'],
    queryFn: journalService.getJournalInfo,
    enabled: section !== 'contact',
  });

  const { data: settingsData, isLoading: settingsLoading } = useQuery({
    queryKey: ['public-settings'],
    queryFn: adminService.getPublicSettings,
    enabled: section === 'contact',
  });

  const journal = data?.journal;
  const contact = settingsData?.settings?.contact;
  const contactAddress = getLocalizedField(contact as Record<string, unknown>, 'address', lang);
  const contactHours = getLocalizedField(contact as Record<string, unknown>, 'working_hours', lang);

  const pageTitle =
    section === 'about'
      ? t('journal:nav.about')
      : section === 'ethics'
      ? t('journal:nav.ethics')
      : section === 'contact'
      ? t('journal:nav.contact')
      : t('journal:nav.editorialBoard');

  useSeo({ title: pageTitle });

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('journal:title'), to: `/${lang}/journal` },
          { label: pageTitle },
        ]}
      />
      <JournalSubNav lang={lang} />
      <SectionHeading eyebrow={t('journal:title')} title={pageTitle} />

      {(section === 'contact' ? settingsLoading : isLoading) ? (
        <LoadingSkeleton count={1} />
      ) : section === 'contact' ? (
        <Card className="p-8">
          <ul className="space-y-5 text-base text-ink-muted">
            <li className="flex items-start gap-3">
              <MapPin className="mt-1 h-5 w-5 shrink-0 text-goldAccent-600" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  {t('common:footer.addressLabel')}
                </p>
                <p className="mt-0.5 text-ink">
                  {contactAddress || t('common:states.notConfigured')}
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Clock className="mt-1 h-5 w-5 shrink-0 text-goldAccent-600" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  {t('common:footer.hoursLabel')}
                </p>
                <p className="mt-0.5 text-ink">
                  {contactHours || t('common:states.notConfigured')}
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Phone className="mt-1 h-5 w-5 shrink-0 text-goldAccent-600" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  {t('common:footer.phoneLabel')}
                </p>
                <p className="mt-0.5 text-ink">
                  {contact?.phone || t('common:states.notConfigured')}
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Mail className="mt-1 h-5 w-5 shrink-0 text-goldAccent-600" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  {t('common:footer.emailLabel')}
                </p>
                <p className="mt-0.5 text-ink">
                  {contact?.email || t('common:states.notConfigured')}
                </p>
              </div>
            </li>
          </ul>
        </Card>
      ) : section === 'editorial-board' ? (
        journal?.editorial_board?.length ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {journal.editorial_board.map((m, idx) => (
              <Card key={idx} className="p-6">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-sand-100 text-emeraldHeritage-700">
                  <Users className="h-5 w-5" />
                </div>
                <h3 className="font-serif text-xl font-bold text-emeraldHeritage-800">{m.name}</h3>
                <p className="text-sm font-medium text-goldAccent-700">
                  {getLocalizedField(m as unknown as Record<string, unknown>, 'role', lang)}
                </p>
                <p className="mt-1 text-xs text-ink-muted">{m.affiliation}</p>
                {m.orcid && <p className="mt-2 text-xs text-ink-subtle">ORCID: {m.orcid}</p>}
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            title={t('journal:nav.editorialBoard')}
            description={t('common:states.notConfigured')}
          />
        )
      ) : (
        <Card className="p-8">
          <div className="space-y-6 whitespace-pre-line text-base leading-8 text-ink-muted">
            {section === 'about' ? (
              <>
                <p>
                  {getLocalizedField(journal as unknown as Record<string, unknown>, 'description', lang)}
                </p>
                <div>
                  <h3 className="mb-2 font-serif text-2xl font-bold text-emeraldHeritage-800">
                    Aims &amp; Scope
                  </h3>
                  <p>
                    {getLocalizedField(journal as unknown as Record<string, unknown>, 'aims_scope', lang)}
                  </p>
                </div>
                <div>
                  <h3 className="mb-2 font-serif text-2xl font-bold text-emeraldHeritage-800">
                    Author Guidelines
                  </h3>
                  <p>
                    {getLocalizedField(
                      journal as unknown as Record<string, unknown>,
                      'author_guidelines',
                      lang
                    )}
                  </p>
                </div>
              </>
            ) : (
              <p>
                {getLocalizedField(journal as unknown as Record<string, unknown>, 'ethics', lang)}
              </p>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

// /journal/issues
export function JournalIssuesPage() {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const { t } = useTranslation(['journal', 'common']);
  const [search, setSearch] = useState('');
  const [year, setYear] = useState('');

  useSeo({ title: t('journal:nav.issues') });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['journal-issues', { search, year }],
    queryFn: () =>
      journalService.getIssues({
        search: search || undefined,
        year: year ? Number(year) : undefined,
      }),
  });

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('journal:title'), to: `/${lang}/journal` },
          { label: t('journal:nav.issues') },
        ]}
      />
      <JournalSubNav lang={lang} />
      <SectionHeading eyebrow={t('journal:title')} title={t('journal:nav.issues')} />

      <Card className="mb-8 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-subtle" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('common:actions.search')}
              className="pl-9"
            />
          </div>
          <Input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder="YYYY"
          />
        </div>
      </Card>

      {isLoading ? (
        <LoadingSkeleton count={3} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        <EmptyState />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((iss) => (
            <JournalIssueCard key={iss.id} issue={iss} lang={lang} />
          ))}
        </div>
      )}
    </div>
  );
}

// /journal/issues/:slug
export function JournalIssueDetailPage() {
  const { lang = 'uz', slug = '' } = useParams<{ lang: string; slug: string }>();
  const { t } = useTranslation(['journal', 'common']);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['journal-issue', slug],
    queryFn: () => journalService.getIssueBySlug(slug),
    enabled: Boolean(slug),
  });

  const issue = data?.item;
  const title = getLocalizedField(issue as unknown as Record<string, unknown>, 'title', lang);
  const desc = getLocalizedField(issue as unknown as Record<string, unknown>, 'description', lang);

  useSeo({ title: title || t('journal:nav.issues'), description: desc });

  if (isLoading) return <div className="container py-12"><LoadingSkeleton count={2} /></div>;
  if (isError || !issue) return <div className="container py-12"><ErrorState onRetry={() => void refetch()} /></div>;

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('journal:nav.issues'), to: `/${lang}/journal/issues` },
          { label: title },
        ]}
      />
      <Card className="mb-10 p-6 sm:p-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="overflow-hidden rounded-xl border border-sand-300 bg-sand-200">
            <img
              src={resolveMediaUrl(issue.cover_image)}
              alt={title}
              className="h-64 w-full object-cover"
            />
          </div>
          <div className="md:col-span-3">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded bg-emeraldHeritage-700 px-3 py-0.5 text-xs font-semibold text-goldAccent-300">
                {t('journal:meta.volume')} {issue.volume}, {t('journal:meta.issue')}{' '}
                {issue.issue_number} ({issue.publication_year})
              </span>
              <DemoBadge show={issue.is_demo} />
            </div>
            <h1 className="font-serif text-3xl font-bold text-emeraldHeritage-800 sm:text-4xl">
              {title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">{desc}</p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <span className="text-xs text-ink-subtle">
                {t('journal:meta.publishedDate')}: {formatLocalizedDate(issue.publication_date, lang)}
              </span>
              {issue.pdf_url && (
                <Button variant="gold" size="sm" asChild>
                  <a href={resolveMediaUrl(issue.pdf_url)} target="_blank" rel="noreferrer">
                    <Download className="h-4 w-4" />
                    {t('journal:meta.fullIssuePdf')}
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>

      <h2 className="mb-5 font-serif text-2xl font-bold text-emeraldHeritage-800">
        {t('journal:nav.articles')} ({data.articles.length})
      </h2>
      {data.articles.length ? (
        <div className="space-y-4">
          {data.articles.map((art) => (
            <ArticleCard key={art.id} article={art} lang={lang} />
          ))}
        </div>
      ) : (
        <EmptyState />
      )}
    </div>
  );
}

// /journal/articles
export function JournalArticlesPage() {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const { t } = useTranslation(['journal', 'common']);
  const [search, setSearch] = useState('');
  const [articleLang, setArticleLang] = useState('');
  const [page, setPage] = useState(1);

  useSeo({ title: t('journal:nav.articles') });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['journal-articles', { search, articleLang, page }],
    queryFn: () =>
      journalService.getArticles({
        search: search || undefined,
        language: articleLang || undefined,
        page,
        limit: 10,
      }),
  });

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('journal:title'), to: `/${lang}/journal` },
          { label: t('journal:nav.articles') },
        ]}
      />
      <JournalSubNav lang={lang} />
      <SectionHeading eyebrow={t('journal:title')} title={t('journal:nav.articles')} />

      <Card className="mb-8 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-subtle" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t('common:actions.search')}
              className="pl-9"
            />
          </div>
          <SelectNative
            value={articleLang}
            onChange={(e) => {
              setArticleLang(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All languages</option>
            <option value="uz">O‘zbekcha (UZ)</option>
            <option value="ru">Русский (RU)</option>
            <option value="en">English (EN)</option>
          </SelectNative>
        </div>
      </Card>

      {isLoading ? (
        <LoadingSkeleton count={3} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        <EmptyState />
      ) : (
        <>
          <div className="space-y-4">
            {data.items.map((a) => (
              <ArticleCard key={a.id} article={a} lang={lang} />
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

// /journal/articles/:slug
export function ArticleDetailPage() {
  const { lang = 'uz', slug = '' } = useParams<{ lang: string; slug: string }>();
  const { t } = useTranslation(['journal', 'common']);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['article-detail', slug],
    queryFn: () => journalService.getArticleBySlug(slug),
    enabled: Boolean(slug),
  });

  const article = data?.item;
  const title = getLocalizedField(article as unknown as Record<string, unknown>, 'title', lang);
  const abstract = getLocalizedField(article as unknown as Record<string, unknown>, 'abstract', lang);
  const keywords = getLocalizedField(article as unknown as Record<string, unknown>, 'keywords', lang);

  useSeo({
    title: title || t('journal:nav.articles'),
    description: abstract.slice(0, 160),
    type: 'article',
    jsonLd: article
      ? {
          '@context': 'https://schema.org',
          '@type': 'ScholarlyArticle',
          headline: title,
          abstract,
          inLanguage: article.language,
          datePublished: article.publication_date,
          author: article.authors?.map((a) => ({
            '@type': 'Person',
            name: a.full_name,
            affiliation: a.affiliation,
          })),
          identifier: article.doi || undefined,
        }
      : undefined,
  });

  if (isLoading) return <div className="container py-12"><LoadingSkeleton count={1} /></div>;
  if (isError || !article) return <div className="container py-12"><ErrorState onRetry={() => void refetch()} /></div>;

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('journal:nav.articles'), to: `/${lang}/journal/articles` },
          { label: title },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-12">
        <article className="rounded-2xl border border-sand-300 bg-white p-6 shadow-card sm:p-10 lg:col-span-8">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded bg-emeraldHeritage-700 px-2.5 py-0.5 font-semibold uppercase text-goldAccent-300">
              {article.language}
            </span>
            {article.volume && (
              <Link
                to={`/${lang}/journal/issues/${article.issue_slug}`}
                className="font-medium text-emeraldHeritage-700 hover:underline"
              >
                {t('journal:meta.volume')} {article.volume}, {t('journal:meta.issue')}{' '}
                {article.issue_number} ({article.publication_year})
              </Link>
            )}
            <DemoBadge show={article.is_demo} />
          </div>

          <h1 className="font-serif text-3xl font-bold leading-snug text-emeraldHeritage-800 sm:text-4xl">
            {title}
          </h1>

          {/* Authors */}
          {article.authors?.length > 0 && (
            <div className="mt-5 space-y-1 border-y border-sand-200 py-4">
              {article.authors.map((au, i) => (
                <div key={i} className="text-sm">
                  <span className="font-semibold text-ink">{au.full_name}</span>
                  {au.affiliation && <span className="text-ink-muted"> — {au.affiliation}</span>}
                  {au.orcid && <span className="ml-2 text-xs text-emeraldHeritage-700">ORCID: {au.orcid}</span>}
                </div>
              ))}
            </div>
          )}

          {/* Abstract */}
          <section className="mt-6">
            <h2 className="font-serif text-xl font-bold text-emeraldHeritage-800">
              {t('journal:meta.abstract')}
            </h2>
            <p className="mt-2 text-sm leading-7 text-ink-muted">{abstract}</p>
          </section>

          {/* Keywords */}
          {keywords && (
            <section className="mt-6">
              <h2 className="font-serif text-lg font-bold text-emeraldHeritage-800">
                {t('journal:meta.keywords')}
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {keywords.split(',').map((k, idx) => (
                  <span
                    key={idx}
                    className="rounded-full border border-sand-300 bg-sand-50 px-3 py-1 text-xs text-ink-muted"
                  >
                    {k.trim()}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Full Text */}
          {article.full_text && (
            <section className="mt-8 border-t border-sand-200 pt-6">
              <h2 className="mb-3 font-serif text-xl font-bold text-emeraldHeritage-800">
                {t('journal:meta.fullText')}
              </h2>
              <div className="whitespace-pre-line text-base leading-8 text-ink-muted">
                {article.full_text}
              </div>
            </section>
          )}
        </article>

        {/* Scholarly Metadata Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          <Card className="p-6">
            <h3 className="mb-4 flex items-center gap-2 font-serif text-xl font-bold text-emeraldHeritage-800">
              <BookOpen className="h-5 w-5 text-goldAccent-600" />
              Metadata
            </h3>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-ink-subtle">{t('journal:meta.publishedDate')}</dt>
                <dd className="font-medium">{formatLocalizedDate(article.publication_date, lang)}</dd>
              </div>
              {article.start_page && (
                <div>
                  <dt className="text-xs text-ink-subtle">{t('journal:meta.pages')}</dt>
                  <dd className="font-medium">
                    {article.start_page}–{article.end_page || article.start_page}
                  </dd>
                </div>
              )}
              {article.doi && (
                <div>
                  <dt className="text-xs text-ink-subtle">{t('journal:meta.doi')}</dt>
                  <dd className="break-all font-medium text-emeraldHeritage-700">{article.doi}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-ink-subtle">{t('journal:meta.language')}</dt>
                <dd className="font-medium uppercase">{article.language}</dd>
              </div>
            </dl>
            {article.pdf_url && (
              <Button variant="gold" className="mt-6 w-full" asChild>
                <a href={resolveMediaUrl(article.pdf_url)} target="_blank" rel="noreferrer">
                  <FileText className="h-4 w-4" />
                  {t('common:actions.downloadPdf')}
                </a>
              </Button>
            )}
          </Card>

          {article.citation_text && (
            <Card className="p-6">
              <h3 className="mb-2 flex items-center gap-2 font-serif text-lg font-bold text-emeraldHeritage-800">
                <Quote className="h-4 w-4 text-goldAccent-600" />
                {t('journal:meta.citation')}
              </h3>
              <p className="rounded bg-sand-50 p-3 text-xs leading-relaxed text-ink-muted">
                {article.citation_text}
              </p>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}

// /journal/submit
const submitSchema = z.object({
  title: z.string().min(5, 'Minimum 5 characters').max(400),
  corresponding_author_name: z.string().min(2, 'Author name is required'),
  co_authors: z.string().optional(),
  affiliation: z.string().min(2, 'Affiliation is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().optional(),
  language: z.enum(['uz', 'ru', 'en']),
  scientific_field: z.string().min(2, 'Research area is required'),
  abstract: z.string().min(30, 'Abstract must be at least 30 characters'),
  keywords: z.string().min(3, 'Keywords are required'),
  additional_note: z.string().optional(),
  ethics_accepted: z.literal(true, {
    errorMap: () => ({ message: 'You must accept publishing ethics' }),
  }),
});

type SubmitFormValues = z.infer<typeof submitSchema>;

export function SubmitArticlePage() {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const { t } = useTranslation(['journal', 'common']);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  useSeo({ title: t('journal:submitForm.title') });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SubmitFormValues>({
    resolver: zodResolver(submitSchema),
    defaultValues: { language: lang as 'uz' | 'ru' | 'en' },
  });

  const onSubmit = async (values: SubmitFormValues) => {
    if (!file) {
      setFileError('Please attach your manuscript file (PDF, DOC, or DOCX)');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setFileError('File size must be under 20 MB');
      return;
    }
    setFileError(null);

    try {
      const fd = new FormData();
      Object.entries(values).forEach(([k, v]) => {
        if (v !== undefined && v !== null) fd.append(k, String(v));
      });
      fd.append('file', file);

      const res = await journalService.submitArticle(fd);
      setSubmittedCode(res.submissionCode);
      toast.success(t('journal:submitForm.successTitle'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Submission failed');
    }
  };

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('journal:title'), to: `/${lang}/journal` },
          { label: t('journal:submitForm.title') },
        ]}
      />
      <JournalSubNav lang={lang} />
      <SectionHeading
        eyebrow={t('journal:title')}
        title={t('journal:submitForm.title')}
        subtitle={t('journal:submitForm.subtitle')}
      />

      {submittedCode ? (
        <Card className="mx-auto max-w-2xl border-emerald-200 bg-emerald-50/50 p-8 text-center">
          <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-emerald-700" />
          <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">
            {t('journal:submitForm.successTitle')}
          </h2>
          <p className="mt-3 text-sm text-ink-muted">{t('journal:submitForm.successDesc')}</p>
          <div className="my-6 inline-block rounded-xl border border-goldAccent-400 bg-white px-6 py-4">
            <p className="text-xs uppercase tracking-wider text-ink-subtle">
              {t('journal:submitForm.submissionCode')}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-emeraldHeritage-800">
              {submittedCode}
            </p>
          </div>
          <div>
            <Button asChild>
              <Link to={`/${lang}/journal`}>{t('journal:nav.overview')}</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="mx-auto max-w-3xl p-6 sm:p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t('journal:submitForm.articleTitle')} *
              </label>
              <Input {...register('title')} />
              {errors.title && <p className="mt-1 text-xs text-red-700">{errors.title.message}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {t('journal:submitForm.authorName')} *
                </label>
                <Input {...register('corresponding_author_name')} />
                {errors.corresponding_author_name && (
                  <p className="mt-1 text-xs text-red-700">
                    {errors.corresponding_author_name.message}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {t('journal:submitForm.coAuthors')}
                </label>
                <Input {...register('co_authors')} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {t('journal:submitForm.affiliation')} *
                </label>
                <Input {...register('affiliation')} />
                {errors.affiliation && (
                  <p className="mt-1 text-xs text-red-700">{errors.affiliation.message}</p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {t('journal:submitForm.scientificField')} *
                </label>
                <Input {...register('scientific_field')} />
                {errors.scientific_field && (
                  <p className="mt-1 text-xs text-red-700">{errors.scientific_field.message}</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {t('journal:submitForm.email')} *
                </label>
                <Input type="email" {...register('email')} />
                {errors.email && <p className="mt-1 text-xs text-red-700">{errors.email.message}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {t('journal:submitForm.phone')}
                </label>
                <Input {...register('phone')} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {t('journal:submitForm.language')} *
                </label>
                <SelectNative {...register('language')}>
                  <option value="uz">O‘zbekcha</option>
                  <option value="ru">Русский</option>
                  <option value="en">English</option>
                </SelectNative>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t('journal:submitForm.abstract')} *
              </label>
              <Textarea rows={4} {...register('abstract')} />
              {errors.abstract && (
                <p className="mt-1 text-xs text-red-700">{errors.abstract.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t('journal:submitForm.keywords')} *
              </label>
              <Input {...register('keywords')} />
              {errors.keywords && (
                <p className="mt-1 text-xs text-red-700">{errors.keywords.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t('journal:submitForm.file')} *
              </label>
              <input
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null);
                  setFileError(null);
                }}
                className="block w-full rounded-md border border-sand-300 bg-sand-50 p-2 text-sm file:mr-4 file:rounded file:border-0 file:bg-emeraldHeritage-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sand-50"
              />
              {fileError && <p className="mt-1 text-xs text-red-700">{fileError}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t('journal:submitForm.additionalNote')}
              </label>
              <Textarea rows={2} {...register('additional_note')} />
            </div>

            <label className="flex items-start gap-2.5 text-sm text-ink-muted">
              <input
                type="checkbox"
                {...register('ethics_accepted')}
                className="mt-1 h-4 w-4 rounded border-sand-300 text-emeraldHeritage-700"
              />
              <span>{t('journal:submitForm.ethicsConsent')}</span>
            </label>
            {errors.ethics_accepted && (
              <p className="text-xs text-red-700">{errors.ethics_accepted.message}</p>
            )}

            <Button type="submit" variant="gold" size="lg" disabled={isSubmitting} className="w-full">
              {isSubmitting ? t('common:states.loading') : t('common:actions.submit')}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
