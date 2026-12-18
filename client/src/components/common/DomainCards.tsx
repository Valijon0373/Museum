import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, FileText } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { DemoBadge } from '@/components/common/States';
import { getLocalizedField, resolveMediaUrl } from '@/lib/utils';
import { Article, JournalIssue } from '@/modules/journal/services/journalService';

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
