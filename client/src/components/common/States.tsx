import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ChevronRight, Inbox, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  action,
  align = 'left',
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  align?: 'left' | 'center';
}) {
  return (
    <div
      className={cn(
        'mb-8 flex flex-col gap-3',
        align === 'center'
          ? 'items-center text-center'
          : 'sm:flex-row sm:items-end sm:justify-between'
      )}
    >
      <div className={cn(align === 'center' ? 'max-w-2xl' : 'max-w-3xl')}>
        {eyebrow && (
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-goldAccent-700">
            {eyebrow}
          </p>
        )}
        <h2 className="font-serif text-3xl font-bold tracking-tight text-emeraldHeritage-800 sm:text-4xl">
          {title}
        </h2>
        {subtitle && <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Breadcrumbs({
  items,
}: {
  items: Array<{ label: string; to?: string }>;
}) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
      {items.map((item, idx) => (
        <React.Fragment key={idx}>
          {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-goldAccent-600" />}
          {item.to ? (
            <Link to={item.to} className="hover:text-emeraldHeritage-700 hover:underline">
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-emeraldHeritage-800">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

const STATUS_LABELS_UZ: Record<string, string> = {
  published: 'Nashr etilgan',
  confirmed: 'Tasdiqlangan',
  accepted: 'Qabul qilingan',
  ongoing: 'Davom etmoqda',
  open: 'Ochiq',
  completed: 'Yakunlangan',
  pending: 'Kutilmoqda',
  under_review: 'Ko‘rib chiqilmoqda',
  revision_requested: 'Tuzatish so‘ralgan',
  planned: 'Rejalashtirilgan',
  draft: 'Qoralama',
  archived: 'Arxivlangan',
  cancelled: 'Bekor qilingan',
  rejected: 'Rad etilgan',
  closed: 'Yopiq',
  full: 'To‘lgan',
};

export function StatusBadge({ status, lang }: { status: string; lang?: string }) {
  const styles: Record<string, string> = {
    published: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    confirmed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    accepted: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    ongoing: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    open: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    completed: 'bg-blue-100 text-blue-800 border-blue-200',
    pending: 'bg-amber-100 text-amber-800 border-amber-200',
    under_review: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    revision_requested: 'bg-orange-100 text-orange-800 border-orange-200',
    planned: 'bg-amber-100 text-amber-800 border-amber-200',
    draft: 'bg-stone-100 text-stone-700 border-stone-200',
    archived: 'bg-stone-200 text-stone-700 border-stone-300',
    cancelled: 'bg-red-100 text-red-800 border-red-200',
    rejected: 'bg-red-100 text-red-800 border-red-200',
    closed: 'bg-red-100 text-red-800 border-red-200',
    full: 'bg-orange-100 text-orange-800 border-orange-200',
  };
  const label = lang === 'uz' ? STATUS_LABELS_UZ[status] || status.replace(/_/g, ' ') : status.replace(/_/g, ' ');
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        lang === 'uz' ? '' : 'capitalize',
        styles[status] || 'bg-sand-100 text-ink border-sand-300'
      )}
    >
      {label}
    </span>
  );
}

export function DemoBadge({ show }: { show?: boolean }) {
  const { t } = useTranslation('common');
  if (!show) return null;
  return (
    <span className="inline-flex items-center rounded-full border border-goldAccent-400/60 bg-goldAccent-50 px-2.5 py-0.5 text-[11px] font-medium text-goldAccent-800">
      {t('states.demoBadge')}
    </span>
  );
}

export function LoadingSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse overflow-hidden rounded-xl border border-sand-200 bg-white">
          <div className="h-48 bg-sand-200/80" />
          <div className="space-y-3 p-5">
            <div className="h-4 w-24 rounded bg-sand-200" />
            <div className="h-6 w-3/4 rounded bg-sand-200" />
            <div className="h-4 w-full rounded bg-sand-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, description }: { title?: string; description?: string }) {
  const { t } = useTranslation('common');
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-sand-300 bg-white/70 px-6 py-14 text-center">
      <Inbox className="mb-3 h-10 w-10 text-goldAccent-600/80" />
      <h3 className="font-serif text-xl font-semibold text-emeraldHeritage-800">
        {title || t('states.emptyTitle')}
      </h3>
      <p className="mt-1 max-w-md text-sm text-ink-muted">
        {description || t('states.emptyDesc')}
      </p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  const { t } = useTranslation('common');
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/60 px-6 py-12 text-center">
      <AlertCircle className="mb-3 h-9 w-9 text-red-700" />
      <h3 className="font-serif text-xl font-semibold text-red-900">{t('states.errorTitle')}</h3>
      <p className="mt-1 max-w-md text-sm text-red-800/80">
        {message || t('states.errorDesc')}
      </p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" />
          {t('actions.retry')}
        </Button>
      )}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-8 flex items-center justify-center gap-2">
      <Button
        variant="outline"
        size="sm"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        ←
      </Button>
      <span className="px-3 text-sm text-ink-muted">
        {page} / {totalPages}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        →
      </Button>
    </div>
  );
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-sand-50 px-6 text-center">
          <h1 className="font-serif text-4xl font-bold text-emeraldHeritage-800">500</h1>
          <p className="mt-2 text-ink-muted">Unexpected application error occurred.</p>
          <Button className="mt-6" onClick={() => window.location.assign('/uz')}>
            Reload Platform
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
