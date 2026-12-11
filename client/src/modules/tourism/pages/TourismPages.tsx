import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  Calendar,
  Check,
  CheckCircle2,
  MapPin,
  Search,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { tourismService } from '@/modules/tourism/services/tourismService';
import {
  Breadcrumbs,
  DemoBadge,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  SectionHeading,
  StatusBadge,
} from '@/components/common/States';
import { TourPackageCard } from '@/components/common/DomainCards';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, SelectNative, Textarea } from '@/components/ui/input';
import { useSeo } from '@/hooks/useSeo';
import {
  formatCurrency,
  formatLocalizedDate,
  getLocalizedArray,
  getLocalizedField,
  resolveMediaUrl,
} from '@/lib/utils';

// Reusable Booking Status Lookup Widget (Privacy-safe: requires code + phone/email)
export function BookingStatusChecker({ lang }: { lang: string }) {
  const { t } = useTranslation(['tourism', 'common']);
  const [code, setCode] = useState('');
  const [verification, setVerification] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    bookingCode: string;
    status: string;
    travelDate: string;
    peopleCount: number;
    totalPrice: number;
    currency: string;
    packageTitle: { uz: string; ru: string; en: string };
  } | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !verification.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await tourismService.getBookingStatus(code.trim(), verification.trim());
      setResult(res.booking);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Not found');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="mb-3 flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-goldAccent-600" />
        <h3 className="font-serif text-2xl font-bold text-emeraldHeritage-800">
          {t('tourism:checkStatusTitle')}
        </h3>
      </div>
      <p className="mb-4 text-xs text-ink-muted">{t('tourism:statusLookup.privacyNote')}</p>
      <form onSubmit={handleLookup} className="grid gap-3 sm:grid-cols-3">
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder={t('tourism:statusLookup.codeLabel')}
          required
        />
        <Input
          value={verification}
          onChange={(e) => setVerification(e.target.value)}
          placeholder={t('tourism:statusLookup.verificationLabel')}
          required
        />
        <Button type="submit" disabled={loading}>
          {loading ? t('common:states.loading') : t('tourism:statusLookup.checkBtn')}
        </Button>
      </form>

      {result && (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono font-bold text-emeraldHeritage-800">
              {result.bookingCode}
            </span>
            <StatusBadge status={result.status} />
          </div>
          <p className="mt-2 font-semibold text-ink">
            {result.packageTitle[lang as 'uz' | 'ru' | 'en'] || result.packageTitle.uz}
          </p>
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-ink-muted">
            <span>{formatLocalizedDate(result.travelDate, lang)}</span>
            <span>{result.peopleCount} guests</span>
            <span>{formatCurrency(result.totalPrice, result.currency, lang)}</span>
          </div>
        </div>
      )}
    </Card>
  );
}

// /tourism and /tourism/packages
export function TourPackagesPage() {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const { t } = useTranslation(['tourism', 'common']);
  const [search, setSearch] = useState('');
  const [destination, setDestination] = useState('');
  const [duration, setDuration] = useState('');
  const [packageType, setPackageType] = useState('all');

  useSeo({ title: t('tourism:packagesTitle'), description: t('tourism:subtitle') });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['tour-packages', { search, destination, duration, packageType }],
    queryFn: () =>
      tourismService.getTourPackages({
        search: search || undefined,
        destination: destination || undefined,
        duration: duration ? Number(duration) : undefined,
        type: packageType !== 'all' ? packageType : undefined,
      }),
  });

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('tourism:packagesTitle') },
        ]}
      />
      <SectionHeading
        eyebrow={t('tourism:title')}
        title={t('tourism:packagesTitle')}
        subtitle={t('tourism:subtitle')}
        action={
          <Button variant="gold" asChild>
            <Link to={`/${lang}/tourism/booking`}>{t('tourism:bookingTitle')}</Link>
          </Button>
        }
      />

      {/* Filter panel */}
      <Card className="mb-8 p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-subtle" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('common:actions.search')}
              className="pl-9"
            />
          </div>
          <Input
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder={t('tourism:card.destination')}
          />
          <SelectNative value={packageType} onChange={(e) => setPackageType(e.target.value)}>
            <option value="all">All types</option>
            <option value="cultural">Cultural</option>
            <option value="heritage">Heritage</option>
            <option value="educational">Educational</option>
          </SelectNative>
          <Input
            type="number"
            min={1}
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            placeholder="Days..."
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
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {data.items.map((pkg) => (
            <TourPackageCard key={pkg.id} pkg={pkg} lang={lang} />
          ))}
        </div>
      )}

      <div className="mt-14">
        <BookingStatusChecker lang={lang} />
      </div>
    </div>
  );
}

// /tourism/packages/:slug
export function TourPackageDetailPage() {
  const { lang = 'uz', slug = '' } = useParams<{ lang: string; slug: string }>();
  const { t } = useTranslation(['tourism', 'common']);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['tour-package-detail', slug],
    queryFn: () => tourismService.getTourPackageBySlug(slug),
    enabled: Boolean(slug),
  });

  const pkg = data?.item;
  const title = getLocalizedField(pkg as unknown as Record<string, unknown>, 'title', lang);
  const desc = getLocalizedField(pkg as unknown as Record<string, unknown>, 'description', lang);
  const reqs = getLocalizedField(pkg as unknown as Record<string, unknown>, 'requirements', lang);
  const included = getLocalizedArray(
    pkg as unknown as Record<string, unknown>,
    'included_services',
    lang
  );
  const excluded = getLocalizedArray(
    pkg as unknown as Record<string, unknown>,
    'excluded_services',
    lang
  );

  useSeo({
    title: title || t('tourism:packagesTitle'),
    description: desc.slice(0, 160),
    image: resolveMediaUrl(pkg?.cover_image),
  });

  if (isLoading) return <div className="container py-12"><LoadingSkeleton count={1} /></div>;
  if (isError || !pkg) return <div className="container py-12"><ErrorState onRetry={() => void refetch()} /></div>;

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('tourism:packagesTitle'), to: `/${lang}/tourism/packages` },
          { label: title },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-sand-300 bg-white shadow-card">
            <img
              src={resolveMediaUrl(pkg.cover_image)}
              alt={title}
              className="h-72 w-full object-cover sm:h-96"
            />
            <div className="p-6 sm:p-8">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emeraldHeritage-700 px-3 py-0.5 text-xs font-semibold text-goldAccent-300">
                  {pkg.duration_days} {t('tourism:card.days')}
                </span>
                <DemoBadge show={pkg.is_demo} />
              </div>
              <h1 className="font-serif text-3xl font-bold text-emeraldHeritage-800 sm:text-4xl">
                {title}
              </h1>
              <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-ink-muted">
                {desc}
              </p>
            </div>
          </div>

          {/* Day-by-day itinerary */}
          {data.itineraries.length > 0 && (
            <Card className="p-6 sm:p-8">
              <h2 className="mb-5 font-serif text-2xl font-bold text-emeraldHeritage-800">
                {t('tourism:detail.itinerary')}
              </h2>
              <div className="space-y-5 border-l-2 border-goldAccent-400/60 pl-5">
                {data.itineraries.map((it, idx) => (
                  <div key={idx} className="relative">
                    <span className="text-xs font-bold uppercase tracking-wider text-goldAccent-700">
                      {t('tourism:detail.day')} {it.day_number}
                      {it.location ? ` · ${it.location}` : ''}
                    </span>
                    <h3 className="font-serif text-xl font-bold text-emeraldHeritage-800">
                      {getLocalizedField(it as unknown as Record<string, unknown>, 'title', lang)}
                    </h3>
                    <p className="mt-1 text-sm text-ink-muted">
                      {getLocalizedField(it as unknown as Record<string, unknown>, 'description', lang)}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Included / Excluded */}
          <div className="grid gap-6 sm:grid-cols-2">
            <Card className="p-6">
              <h3 className="mb-3 font-serif text-xl font-bold text-emeraldHeritage-800">
                {t('tourism:detail.included')}
              </h3>
              <ul className="space-y-2 text-sm text-ink-muted">
                {included.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="p-6">
              <h3 className="mb-3 font-serif text-xl font-bold text-emeraldHeritage-800">
                {t('tourism:detail.excluded')}
              </h3>
              <ul className="space-y-2 text-sm text-ink-muted">
                {excluded.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          {reqs && (
            <Card className="p-6">
              <h3 className="mb-2 font-serif text-xl font-bold text-emeraldHeritage-800">
                {t('tourism:detail.requirements')}
              </h3>
              <p className="text-sm text-ink-muted">{reqs}</p>
            </Card>
          )}
        </div>

        {/* Sticky Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          <Card className="sticky top-24 p-6">
            <p className="text-xs uppercase tracking-wider text-ink-subtle">Price per guest</p>
            <p className="mt-1 font-serif text-3xl font-bold text-emeraldHeritage-800">
              {formatCurrency(pkg.price, pkg.currency, lang)}
            </p>
            <div className="my-5 space-y-2.5 border-y border-sand-200 py-4 text-sm text-ink-muted">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-goldAccent-600" />
                  {t('tourism:card.destination')}
                </span>
                <span className="font-medium text-ink">{pkg.destination}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-goldAccent-600" />
                  Duration
                </span>
                <span className="font-medium text-ink">
                  {pkg.duration_days} {t('tourism:card.days')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-goldAccent-600" />
                  {t('tourism:card.maxPeople')}
                </span>
                <span className="font-medium text-ink">{pkg.max_people}</span>
              </div>
            </div>
            <Button variant="gold" size="lg" className="w-full" asChild>
              <Link to={`/${lang}/tourism/booking?packageId=${pkg.id}`}>
                {t('tourism:card.bookNow')}
              </Link>
            </Button>

            {data.availability.length > 0 && (
              <div className="mt-6">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  {t('tourism:detail.availability')}
                </p>
                <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1 text-xs">
                  {data.availability.slice(0, 7).map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between rounded bg-sand-50 px-2.5 py-1.5"
                    >
                      <span>{formatLocalizedDate(slot.available_date, lang)}</span>
                      <span className="font-semibold text-emeraldHeritage-700">
                        {slot.remaining_seats} / {slot.capacity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}

// /tourism/booking
const bookingSchema = z.object({
  package_id: z.string().uuid('Please select a tour package'),
  travel_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please choose a valid date'),
  people_count: z.coerce.number().int().min(1).max(100),
  customer_name: z.string().min(2, 'Full name is required'),
  customer_phone: z.string().min(7, 'Valid phone number is required'),
  customer_email: z.string().email('Invalid email').optional().or(z.literal('')),
  customer_note: z.string().max(1500).optional(),
  consent_accepted: z.literal(true, {
    errorMap: () => ({ message: 'Consent is required to process your booking' }),
  }),
});

type BookingFormValues = z.infer<typeof bookingSchema>;

export function BookingPage() {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useTranslation(['tourism', 'common']);

  useSeo({ title: t('tourism:bookingTitle') });

  const { data: pkgData } = useQuery({
    queryKey: ['tour-packages-for-booking'],
    queryFn: () => tourismService.getTourPackages(),
  });

  const tomorrow = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      package_id: searchParams.get('packageId') || '',
      travel_date: tomorrow,
      people_count: 1,
    },
  });

  const selectedPackageId = watch('package_id');
  const travelDate = watch('travel_date');
  const peopleCount = Number(watch('people_count') || 1);

  const { data: availData, isFetching: checkingAvail } = useQuery({
    queryKey: ['tour-availability', selectedPackageId, travelDate, peopleCount],
    queryFn: () => tourismService.checkAvailability(selectedPackageId, travelDate, peopleCount),
    enabled: Boolean(selectedPackageId && travelDate && peopleCount >= 1),
  });

  const onSubmit = async (values: BookingFormValues) => {
    try {
      const res = await tourismService.createBooking({
        ...values,
        customer_email: values.customer_email || undefined,
      });
      toast.success(t('tourism:bookingForm.successTitle'));
      navigate(`/${lang}/tourism/booking/success`, {
        state: {
          bookingCode: res.booking.booking_code,
          travelDate: res.booking.travel_date,
          peopleCount: res.booking.people_count,
          totalPrice: res.booking.total_price,
          currency: res.booking.currency,
          packageTitle: res.packageTitle,
        },
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Booking failed');
    }
  };

  return (
    <div className="container py-10 sm:py-14">
      <Breadcrumbs
        items={[
          { label: t('common:nav.home'), to: `/${lang}` },
          { label: t('tourism:packagesTitle'), to: `/${lang}/tourism/packages` },
          { label: t('tourism:bookingTitle') },
        ]}
      />
      <SectionHeading eyebrow={t('tourism:title')} title={t('tourism:bookingTitle')} />

      <div className="grid gap-8 lg:grid-cols-12">
        <Card className="p-6 sm:p-8 lg:col-span-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t('tourism:bookingForm.selectPackage')} *
              </label>
              <SelectNative {...register('package_id')}>
                <option value="">-- {t('tourism:bookingForm.selectPackage')} --</option>
                {pkgData?.items.map((p) => (
                  <option key={p.id} value={p.id}>
                    {getLocalizedField(p as unknown as Record<string, unknown>, 'title', lang)} (
                    {formatCurrency(p.price, p.currency, lang)})
                  </option>
                ))}
              </SelectNative>
              {errors.package_id && (
                <p className="mt-1 text-xs text-red-700">{errors.package_id.message}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {t('tourism:bookingForm.travelDate')} *
                </label>
                <Input type="date" min={tomorrow} {...register('travel_date')} />
                {errors.travel_date && (
                  <p className="mt-1 text-xs text-red-700">{errors.travel_date.message}</p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {t('tourism:bookingForm.peopleCount')} *
                </label>
                <Input type="number" min={1} max={100} {...register('people_count')} />
                {errors.people_count && (
                  <p className="mt-1 text-xs text-red-700">{errors.people_count.message}</p>
                )}
              </div>
            </div>

            {/* Live Server-Side Availability & Price Verification Banner */}
            {selectedPackageId && travelDate && (
              <div
                className={`rounded-xl border p-4 text-sm ${
                  availData?.available
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                    : 'border-red-200 bg-red-50/70 text-red-900'
                }`}
              >
                {checkingAvail ? (
                  <span>{t('common:states.loading')}</span>
                ) : availData ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {availData.available
                        ? `${t('tourism:bookingForm.availableSeats')}: ${availData.remaining} / ${availData.capacity}`
                        : t('tourism:bookingForm.unavailable')}
                    </span>
                    <span className="font-bold">
                      {t('tourism:bookingForm.estimatedTotal')}:{' '}
                      {formatCurrency(availData.totalPrice, availData.currency, lang)}
                    </span>
                  </div>
                ) : null}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {t('tourism:bookingForm.fullName')} *
                </label>
                <Input {...register('customer_name')} />
                {errors.customer_name && (
                  <p className="mt-1 text-xs text-red-700">{errors.customer_name.message}</p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {t('tourism:bookingForm.phone')} *
                </label>
                <Input placeholder="+998 ..." {...register('customer_phone')} />
                {errors.customer_phone && (
                  <p className="mt-1 text-xs text-red-700">{errors.customer_phone.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t('tourism:bookingForm.email')}
              </label>
              <Input type="email" {...register('customer_email')} />
              {errors.customer_email && (
                <p className="mt-1 text-xs text-red-700">{errors.customer_email.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {t('tourism:bookingForm.note')}
              </label>
              <Textarea rows={3} {...register('customer_note')} />
            </div>

            <label className="flex items-start gap-2.5 text-sm text-ink-muted">
              <input
                type="checkbox"
                {...register('consent_accepted')}
                className="mt-1 h-4 w-4 rounded border-sand-300"
              />
              <span>{t('tourism:bookingForm.consent')}</span>
            </label>
            {errors.consent_accepted && (
              <p className="text-xs text-red-700">{errors.consent_accepted.message}</p>
            )}

            <Button
              type="submit"
              variant="gold"
              size="lg"
              disabled={isSubmitting || (availData ? !availData.available : false)}
              className="w-full"
            >
              {isSubmitting ? t('common:states.loading') : t('tourism:bookingForm.submitBooking')}
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-4">
          <BookingStatusChecker lang={lang} />
        </div>
      </div>
    </div>
  );
}

// /tourism/booking/success
export function BookingSuccessPage() {
  const { lang = 'uz' } = useParams<{ lang: string }>();
  const { t } = useTranslation(['tourism', 'common']);
  const location = useLocation();
  const state = (location.state || {}) as {
    bookingCode?: string;
    travelDate?: string;
    peopleCount?: number;
    totalPrice?: number;
    currency?: string;
    packageTitle?: string;
  };

  useSeo({ title: t('tourism:bookingForm.successTitle') });

  return (
    <div className="container py-16">
      <Card className="mx-auto max-w-2xl border-emerald-200 bg-white p-8 text-center shadow-heritage">
        <CheckCircle2 className="mx-auto mb-4 h-14 w-14 text-emerald-700" />
        <h1 className="font-serif text-3xl font-bold text-emeraldHeritage-800 sm:text-4xl">
          {t('tourism:bookingForm.successTitle')}
        </h1>
        <p className="mt-3 text-sm text-ink-muted">{t('tourism:bookingForm.successNote')}</p>

        {state.bookingCode && (
          <div className="my-6 rounded-xl border border-goldAccent-400 bg-sand-50 p-6">
            <p className="text-xs uppercase tracking-wider text-ink-subtle">
              {t('tourism:bookingForm.bookingCode')}
            </p>
            <p className="mt-1 font-mono text-3xl font-bold text-emeraldHeritage-800">
              {state.bookingCode}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs text-ink-muted">
              {state.packageTitle && <span>{state.packageTitle}</span>}
              {state.travelDate && <span>{formatLocalizedDate(state.travelDate, lang)}</span>}
              {state.peopleCount && <span>{state.peopleCount} guests</span>}
              {state.totalPrice !== undefined && (
                <span className="font-semibold text-ink">
                  {formatCurrency(state.totalPrice, state.currency, lang)}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link to={`/${lang}/tourism/packages`}>{t('tourism:packagesTitle')}</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to={`/${lang}`}>{t('common:actions.goHome')}</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
