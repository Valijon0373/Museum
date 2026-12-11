import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Calendar, FileText, MapPin, Users } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DemoBadge, StatusBadge } from '@/components/common/States';
import {
  formatCurrency,
  formatLocalizedDate,
  getLocalizedField,
  resolveMediaUrl,
} from '@/lib/utils';
import { Artifact, Exhibition } from '@/modules/museum/services/museumService';
import { Article, JournalIssue } from '@/modules/journal/services/journalService';
import { TourPackage } from '@/modules/tourism/services/tourismService';

export function ArtifactCard({ artifact, lang }: { artifact: Artifact; lang: string }) {
  const { t } = useTranslation('common');
  const title = getLocalizedField(artifact as unknown as Record<string, unknown>, 'title', lang);
  const shortDesc = getLocalizedField(
    artifact as unknown as Record<string, unknown>,
    'short_description',
    lang
  );
  const category = getLocalizedField(
    artifact as unknown as Record<string, unknown>,
    'category_name',
    lang
  );

  return (
    <Card className="group flex flex-col overflow-hidden hover:-translate-y-1 hover:shadow-heritage">
      <div className="relative h-56 overflow-hidden bg-sand-200">
        <img
          src={resolveMediaUrl(artifact.cover_image)}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {category && (
            <span className="rounded-full bg-emeraldHeritage-900/85 px-2.5 py-0.5 text-[11px] font-medium text-goldAccent-300 backdrop-blur-sm">
              {category}
            </span>
          )}
          <DemoBadge show={artifact.is_demo} />
        </div>
      </div>
      <CardContent className="flex flex-1 flex-col p-5">
        {artifact.historical_period && (
          <span className="text-xs font-medium text-goldAccent-700">
            {artifact.historical_period}
          </span>
        )}
        <h3 className="mt-1 font-serif text-xl font-bold text-emeraldHeritage-800 line-clamp-2">
          {title}
        </h3>
        <p className="mt-2 flex-1 text-sm text-ink-muted line-clamp-3">{shortDesc}</p>
        <div className="mt-4 border-t border-sand-200 pt-3">
          <Link
            to={`/${lang}/museum/artifacts/${artifact.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emeraldHeritage-700 hover:text-goldAccent-700"
          >
            {t('actions.viewDetails')}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export function ExhibitionCard({ exhibition, lang }: { exhibition: Exhibition; lang: string }) {
  const title = getLocalizedField(exhibition as unknown as Record<string, unknown>, 'title', lang);
  const desc = getLocalizedField(
    exhibition as unknown as Record<string, unknown>,
    'description',
    lang
  );

  return (
    <Card className="overflow-hidden hover:shadow-heritage">
      <div className="grid md:grid-cols-5">
        <div className="relative h-56 bg-sand-200 md:col-span-2 md:h-auto">
          <img
            src={resolveMediaUrl(exhibition.cover_image)}
            alt={title}
            loading="lazy"
            className="h-full w-full object-cover"
          />
          <div className="absolute left-3 top-3 flex gap-1.5">
            <StatusBadge status={exhibition.exhibition_state} />
            <DemoBadge show={exhibition.is_demo} />
          </div>
        </div>
        <CardContent className="flex flex-col justify-between p-6 md:col-span-3">
          <div>
            <h3 className="font-serif text-2xl font-bold text-emeraldHeritage-800">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted line-clamp-3">{desc}</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-4 border-t border-sand-200 pt-4 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-goldAccent-600" />
              {formatLocalizedDate(exhibition.start_date, lang)} —{' '}
              {formatLocalizedDate(exhibition.end_date, lang)}
            </span>
            {exhibition.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-goldAccent-600" />
                {exhibition.location}
              </span>
            )}
          </div>
        </CardContent>
      </div>
    </Card>
  );
}

export function JournalIssueCard({ issue, lang }: { issue: JournalIssue; lang: string }) {
  const { t } = useTranslation('journal');
  const title = getLocalizedField(issue as unknown as Record<string, unknown>, 'title', lang);
  const desc = getLocalizedField(issue as unknown as Record<string, unknown>, 'description', lang);

  return (
    <Card className="flex flex-col overflow-hidden hover:shadow-heritage">
      <div className="relative h-52 bg-emeraldHeritage-900">
        <img
          src={resolveMediaUrl(issue.cover_image)}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-emeraldHeritage-900/90 via-transparent" />
        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-goldAccent-200">
          <span className="font-semibold">
            {t('meta.volume')} {issue.volume}, {t('meta.issue')} {issue.issue_number} ({issue.publication_year})
          </span>
          <DemoBadge show={issue.is_demo} />
        </div>
      </div>
      <CardContent className="flex flex-1 flex-col p-5">
        <h3 className="font-serif text-xl font-bold text-emeraldHeritage-800">{title}</h3>
        <p className="mt-2 flex-1 text-sm text-ink-muted line-clamp-3">{desc}</p>
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-sand-200 pt-3">
          <Link
            to={`/${lang}/journal/issues/${issue.slug}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-emeraldHeritage-700 hover:text-goldAccent-700"
          >
            {t('nav.articles')} ({issue.article_count ?? 0})
            <ArrowRight className="h-4 w-4" />
          </Link>
          {issue.pdf_url && (
            <a
              href={resolveMediaUrl(issue.pdf_url)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded bg-sand-100 px-2.5 py-1 text-xs font-medium text-emeraldHeritage-800 hover:bg-goldAccent-100"
            >
              <FileText className="h-3.5 w-3.5" /> PDF
            </a>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function ArticleCard({ article, lang }: { article: Article; lang: string }) {
  const { t } = useTranslation('common');
  const title = getLocalizedField(article as unknown as Record<string, unknown>, 'title', lang);
  const abstract = getLocalizedField(article as unknown as Record<string, unknown>, 'abstract', lang);

  return (
    <Card className="p-5 hover:border-goldAccent-400/60 hover:shadow-heritage">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
        <span className="rounded bg-sand-100 px-2 py-0.5 font-semibold uppercase text-emeraldHeritage-800">
          {article.language}
        </span>
        {article.volume && (
          <span>
            Vol. {article.volume}, No. {article.issue_number} ({article.publication_year})
          </span>
        )}
        {article.start_page && (
          <span>
            pp. {article.start_page}–{article.end_page || article.start_page}
          </span>
        )}
        <DemoBadge show={article.is_demo} />
      </div>
      <Link to={`/${lang}/journal/articles/${article.slug}`}>
        <h3 className="font-serif text-xl font-bold text-emeraldHeritage-800 hover:text-goldAccent-700">
          {title}
        </h3>
      </Link>
      {article.authors?.length > 0 && (
        <p className="mt-1.5 text-xs font-medium text-ink-muted">
          {article.authors.map((a) => a.full_name).join(', ')}
        </p>
      )}
      <p className="mt-2 text-sm text-ink-muted line-clamp-2">{abstract}</p>
      <div className="mt-4 flex items-center justify-between border-t border-sand-200 pt-3">
        <Link
          to={`/${lang}/journal/articles/${article.slug}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-emeraldHeritage-700 hover:text-goldAccent-700"
        >
          {t('actions.viewDetails')} <ArrowRight className="h-4 w-4" />
        </Link>
        {article.pdf_url && (
          <a
            href={resolveMediaUrl(article.pdf_url)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-goldAccent-700 hover:underline"
          >
            <FileText className="h-3.5 w-3.5" /> PDF
          </a>
        )}
      </div>
    </Card>
  );
}

export function TourPackageCard({ pkg, lang }: { pkg: TourPackage; lang: string }) {
  const { t } = useTranslation(['tourism', 'common']);
  const title = getLocalizedField(pkg as unknown as Record<string, unknown>, 'title', lang);
  const shortDesc = getLocalizedField(
    pkg as unknown as Record<string, unknown>,
    'short_description',
    lang
  );

  return (
    <Card className="group flex flex-col overflow-hidden hover:-translate-y-1 hover:shadow-heritage">
      <div className="relative h-56 overflow-hidden bg-sand-200">
        <img
          src={resolveMediaUrl(pkg.cover_image)}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-emeraldHeritage-900/85 px-3 py-0.5 text-xs font-semibold text-goldAccent-300">
            {pkg.duration_days} {t('tourism:card.days')}
          </span>
          <DemoBadge show={pkg.is_demo} />
        </div>
      </div>
      <CardContent className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-goldAccent-600" />
            {pkg.destination}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-goldAccent-600" />
            max {pkg.max_people}
          </span>
        </div>
        <h3 className="mt-2 font-serif text-xl font-bold text-emeraldHeritage-800">{title}</h3>
        <p className="mt-2 flex-1 text-sm text-ink-muted line-clamp-3">{shortDesc}</p>
        <div className="mt-4 flex items-center justify-between border-t border-sand-200 pt-4">
          <span className="font-serif text-lg font-bold text-emeraldHeritage-800">
            {formatCurrency(pkg.price, pkg.currency, lang)}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to={`/${lang}/tourism/packages/${pkg.slug}`}>
                {t('common:actions.viewDetails')}
              </Link>
            </Button>
            <Button variant="gold" size="sm" asChild>
              <Link to={`/${lang}/tourism/booking?packageId=${pkg.id}`}>
                {t('tourism:card.bookNow')}
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
