import React from 'react';
import { Calendar, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export type AdminFormLang = 'uz' | 'ru' | 'en';

const LANG_OPTIONS: Array<{
  code: AdminFormLang;
  flag: string;
  label: string;
  required?: boolean;
}> = [
  { code: 'uz', flag: 'UZ', label: 'O‘zbekcha', required: true },
  { code: 'ru', flag: 'RU', label: 'Русский' },
  { code: 'en', flag: 'GB', label: 'English' },
];

export function LangTabs({
  value,
  onChange,
}: {
  value: AdminFormLang;
  onChange: (lang: AdminFormLang) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-sand-100/90 p-1.5">
      {LANG_OPTIONS.map((opt) => {
        const active = value === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => onChange(opt.code)}
            className={cn(
              'flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all',
              active
                ? 'bg-white text-emeraldHeritage-700 shadow-sm'
                : 'text-ink-muted hover:text-emeraldHeritage-800'
            )}
          >
            <span
              className={cn(
                'text-[11px] font-bold tracking-wide',
                active ? 'text-emeraldHeritage-700' : 'text-ink-subtle'
              )}
            >
              {opt.flag}
            </span>
            <span className="truncate">{opt.label}</span>
            {opt.required && (
              <span
                className={cn(
                  'inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold',
                  active
                    ? 'bg-goldAccent-100 text-goldAccent-800'
                    : 'bg-sand-200 text-ink-subtle'
                )}
              >
                *
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function FieldLabel({
  icon,
  children,
  required = false,
  hint,
  className,
}: {
  icon?: React.ReactNode;
  children: React.ReactNode;
  required?: boolean;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn('mb-1.5 flex items-center justify-between gap-2', className)}>
      <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
        {icon && <span className="text-emeraldHeritage-600">{icon}</span>}
        <span>{children}</span>
      </span>
      {required ? (
        <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-red-600">
          <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
          MAJBURIY
        </span>
      ) : hint ? (
        <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
          {hint}
        </span>
      ) : null}
    </div>
  );
}

export function MetaGroup({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-sand-200/90 bg-sand-50/75 p-4',
        className
      )}
    >
      {children}
    </div>
  );
}

export function DateWithToday({
  label,
  value,
  onChange,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  const setToday = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    onChange(`${y}-${m}-${d}`);
  };

  return (
    <div>
      <FieldLabel icon={<Calendar className="h-3.5 w-3.5" />} required={required}>
        {label}
      </FieldLabel>
      <div className="flex items-center gap-2">
        <input
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-full rounded-xl border border-sand-300 bg-white px-3.5 text-sm text-ink shadow-sm transition focus:border-emeraldHeritage-600 focus:outline-none focus:ring-2 focus:ring-emeraldHeritage-600/20"
        />
        <button
          type="button"
          onClick={setToday}
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-emeraldHeritage-200 bg-emeraldHeritage-50 px-3.5 text-xs font-semibold text-emeraldHeritage-700 transition hover:bg-emeraldHeritage-100"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Bugun
        </button>
      </div>
    </div>
  );
}

export const modalInputClass =
  'h-11 rounded-xl border-sand-300 bg-white px-4 text-sm text-ink shadow-sm placeholder:text-ink-subtle/75 focus-visible:border-emeraldHeritage-600 focus-visible:ring-emeraldHeritage-600/20';

export const modalSelectClass =
  'h-11 rounded-xl border-sand-300 bg-white px-3.5 text-sm text-ink shadow-sm focus-visible:border-emeraldHeritage-600 focus-visible:ring-emeraldHeritage-600/20';

export const modalTextareaClass =
  'min-h-[120px] rounded-xl border-sand-300 bg-white px-4 py-3 text-sm text-ink shadow-sm placeholder:text-ink-subtle/75 focus-visible:border-emeraldHeritage-600 focus-visible:ring-emeraldHeritage-600/20';

export function langSuffixLabel(lang: AdminFormLang): string {
  if (lang === 'ru') return 'RUSCHA / НА РУССКОМ';
  if (lang === 'en') return 'ENGLISH';
  return 'O‘ZBEKCHA';
}
