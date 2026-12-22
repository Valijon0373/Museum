import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Clock, Mail, Phone, Shield, User } from 'lucide-react';
import { adminService, StaffMember } from '@/services/adminService';
import {
  Breadcrumbs,
  DemoBadge,
  LoadingSkeleton,
  SectionHeading,
} from '@/components/common/States';
import { Button } from '@/components/ui/button';
import { useSeo } from '@/hooks/useSeo';
import { getLocalizedField, resolveMediaUrl } from '@/lib/utils';

function InfoRow({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: typeof Phone;
  label: string;
  value?: string;
  href?: string;
}) {
  const { t } = useTranslation('common');
  const display = value?.trim() || t('states.notConfigured');

  return (
    <div className="flex items-start gap-3 rounded-xl border border-sand-200 bg-sand-50/70 px-3.5 py-2.5">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emeraldHeritage-100 bg-emeraldHeritage-50 text-emeraldHeritage-700">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
          {label}
        </p>
        {value?.trim() && href ? (
          <a
            href={href}
            className="mt-0.5 block truncate text-sm font-semibold text-emeraldHeritage-900 hover:text-goldAccent-700 hover:underline"
          >
            {display}
          </a>
        ) : (
          <p
            className={`mt-0.5 truncate text-sm ${
              value?.trim() ? 'font-semibold text-emeraldHeritage-900' : 'text-ink-muted'
            }`}
          >
            {display}
          </p>
        )}
      </div>
    </div>
  );
}

function AvatarBox({
  photoUrl,
  name,
  large = false,
}: {
  photoUrl?: string;
  name?: string;
  large?: boolean;
}) {
  const sizeClass = large ? 'h-28 w-28 sm:h-36 sm:w-36' : 'h-20 w-20';
  if (photoUrl) {
    return (
      <img
        src={resolveMediaUrl(photoUrl)}
        alt={name || ''}
        className={`${sizeClass} shrink-0 rounded-2xl border-2 border-goldAccent-400/50 object-cover shadow-card`}
      />
    );
  }
  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-2xl border-2 border-goldAccent-400/40 bg-gradient-to-br from-emeraldHeritage-700 to-emeraldHeritage-900 text-goldAccent-300 shadow-card`}
    >
      <User className={large ? 'h-12 w-12' : 'h-8 w-8'} />
    </div>
  );
}

export function ManagementPage() {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const { t } = useTranslation(['museum', 'common']);

  useSeo({
    title: t('museum:managementTitle'),
    description: t('museum:management.subtitle'),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['public-settings'],
    queryFn: adminService.getPublicSettings,
  });

  const rawMembers = data?.settings?.management?.members ?? [];
  const contact = data?.settings?.contact;
  const hasConfigured = rawMembers.length > 0;

  const directors: StaffMember[] = hasConfigured
    ? rawMembers.filter((m) => m.roleType === 'director')
    : [
        {
          id: 'placeholder-director',
          roleType: 'director',
          fullName: '',
          position_uz: t('museum:management.directorPositionDefault'),
          position_ru: t('museum:management.directorPositionDefault'),
          position_en: t('museum:management.directorPositionDefault'),
          phone: contact?.phone || '',
          email: contact?.email || '',
          workingDays_uz: t('museum:management.sampleScheduleDays'),
          workingDays_ru: t('museum:management.sampleScheduleDays'),
          workingDays_en: t('museum:management.sampleScheduleDays'),
          workingHours:
            getLocalizedField(contact as Record<string, unknown>, 'working_hours', lang) ||
            t('museum:management.sampleScheduleHours'),
        },
      ];

  const staff: StaffMember[] = hasConfigured
    ? rawMembers.filter((m) => m.roleType !== 'director')
    : [
        {
          id: 'placeholder-staff-1',
          roleType: 'staff',
          fullName: '',
          position_uz: t('museum:management.staffPositionDefault'),
          position_ru: t('museum:management.staffPositionDefault'),
          position_en: t('museum:management.staffPositionDefault'),
          workingDays_uz: t('museum:management.sampleScheduleDays'),
          workingDays_ru: t('museum:management.sampleScheduleDays'),
          workingDays_en: t('museum:management.sampleScheduleDays'),
          workingHours: t('museum:management.sampleScheduleHours'),
        },
        {
          id: 'placeholder-staff-2',
          roleType: 'staff',
          fullName: '',
          position_uz: t('museum:management.staffPositionDefault'),
          position_ru: t('museum:management.staffPositionDefault'),
          position_en: t('museum:management.staffPositionDefault'),
          workingDays_uz: t('museum:management.sampleScheduleDays'),
          workingDays_ru: t('museum:management.sampleScheduleDays'),
          workingDays_en: t('museum:management.sampleScheduleDays'),
          workingHours: t('museum:management.sampleScheduleHours'),
        },
      ];

  const getPosition = (m: StaffMember) =>
    getLocalizedField(m as unknown as Record<string, unknown>, 'position', lang) ||
    (m.roleType === 'director'
      ? t('museum:management.directorPositionDefault')
      : t('museum:management.staffPositionDefault'));

  const getDays = (m: StaffMember) =>
    getLocalizedField(m as unknown as Record<string, unknown>, 'workingDays', lang);

  const getBio = (m: StaffMember) =>
    getLocalizedField(m as unknown as Record<string, unknown>, 'bio', lang);

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('common:nav.museum'), to: `/${lang}/museum` },
          { label: t('museum:managementTitle') },
        ]}
      />

      {/* Quick Museum Sub-navigation */}
      <div className="mb-8 flex flex-wrap gap-2">
        {[
          { to: `/${lang}/museum`, label: t('museum:aboutTitle') },
          { to: `/${lang}/museum/management`, label: t('museum:managementTitle'), active: true },
          { to: `/${lang}/museum/lazgi`, label: t('museum:lazgiTitle') },
          { to: `/${lang}/museum/avesto`, label: t('museum:avestoTitle') },
          { to: `/${lang}/museum/artifacts`, label: t('museum:artifactsTitle') },
          { to: `/${lang}/museum/exhibitions`, label: t('museum:exhibitionsTitle') },
          { to: `/${lang}/museum/gallery`, label: t('museum:galleryTitle') },
          { to: `/${lang}/museum/virtual-tour`, label: t('museum:virtualTourTitle') },
        ].map((link) => (
          <Button
            key={link.to}
            variant={link.active ? 'default' : 'outline'}
            size="sm"
            asChild
          >
            <Link to={link.to}>{link.label}</Link>
          </Button>
        ))}
      </div>

      <SectionHeading
        eyebrow={t('museum:sectionTitle')}
        title={t('museum:managementTitle')}
        subtitle={t('museum:management.subtitle')}
        action={!hasConfigured ? <DemoBadge show /> : undefined}
      />

      {!hasConfigured && (
        <div className="mb-8 rounded-xl border border-goldAccent-300/70 bg-goldAccent-50/70 px-4 py-3 text-sm text-emeraldHeritage-900">
          {t('museum:management.notSetNotice')}
        </div>
      )}

      {isLoading ? (
        <LoadingSkeleton count={2} />
      ) : (
        <div className="space-y-12">
          {/* Director Section */}
          {directors.length > 0 && (
            <section>
              <div className="mb-5 flex items-center gap-2.5">
                <Shield className="h-5 w-5 text-goldAccent-600" />
                <h2 className="font-serif text-2xl font-bold text-emeraldHeritage-800 sm:text-3xl">
                  {t('museum:management.directorSection')}
                </h2>
              </div>

              <div className="space-y-5">
                {directors.map((d) => (
                  <article
                    key={d.id}
                    className="overflow-hidden rounded-2xl border border-goldAccent-400/40 bg-white p-6 shadow-heritage sm:p-8"
                  >
                    <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                      <AvatarBox photoUrl={d.photoUrl} name={d.fullName} large />

                      <div className="min-w-0 flex-1">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-goldAccent-300 bg-goldAccent-50 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-goldAccent-800">
                          {getPosition(d)}
                        </span>
                        <h3 className="mt-2 font-serif text-2xl font-bold text-emeraldHeritage-900 sm:text-3xl">
                          {d.fullName || t('common:states.notConfigured')}
                        </h3>
                        {getBio(d) && (
                          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                            {getBio(d)}
                          </p>
                        )}

                        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <InfoRow
                            icon={Calendar}
                            label={t('museum:management.workingDays')}
                            value={getDays(d)}
                          />
                          <InfoRow
                            icon={Clock}
                            label={t('museum:management.workingHours')}
                            value={d.workingHours}
                          />
                          <InfoRow
                            icon={Phone}
                            label={t('museum:management.phone')}
                            value={d.phone}
                            href={d.phone ? `tel:${d.phone.replace(/\s+/g, '')}` : undefined}
                          />
                          <InfoRow
                            icon={Mail}
                            label={t('museum:management.email')}
                            value={d.email}
                            href={d.email ? `mailto:${d.email}` : undefined}
                          />
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Staff Section */}
          {staff.length > 0 && (
            <section>
              <div className="mb-5 flex items-center gap-2.5">
                <User className="h-5 w-5 text-emeraldHeritage-700" />
                <h2 className="font-serif text-2xl font-bold text-emeraldHeritage-800 sm:text-3xl">
                  {t('museum:management.staffSection')}
                </h2>
              </div>

              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {staff.map((m) => (
                  <article
                    key={m.id}
                    className="flex flex-col rounded-2xl border border-sand-300 bg-white p-6 shadow-card transition-colors hover:border-goldAccent-400/70"
                  >
                    <div className="flex items-center gap-4">
                      <AvatarBox photoUrl={m.photoUrl} name={m.fullName} />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-goldAccent-700">
                          {getPosition(m)}
                        </p>
                        <h3 className="mt-0.5 truncate font-serif text-xl font-bold text-emeraldHeritage-900">
                          {m.fullName || t('common:states.notConfigured')}
                        </h3>
                      </div>
                    </div>

                    {getBio(m) && (
                      <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                        {getBio(m)}
                      </p>
                    )}

                    <div className="mt-5 space-y-2.5">
                      <InfoRow
                        icon={Calendar}
                        label={t('museum:management.workingDays')}
                        value={getDays(m)}
                      />
                      <InfoRow
                        icon={Clock}
                        label={t('museum:management.workingHours')}
                        value={m.workingHours}
                      />
                      <InfoRow
                        icon={Phone}
                        label={t('museum:management.phone')}
                        value={m.phone}
                        href={m.phone ? `tel:${m.phone.replace(/\s+/g, '')}` : undefined}
                      />
                      {m.email && (
                        <InfoRow
                          icon={Mail}
                          label={t('museum:management.email')}
                          value={m.email}
                          href={`mailto:${m.email}`}
                        />
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
