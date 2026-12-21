import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Compass,
  FileCheck2,
  Landmark,
  XCircle,
} from 'lucide-react';
import { adminService } from '@/services/adminService';
import { Card } from '@/components/ui/card';
import { ErrorState, LoadingSkeleton } from '@/components/common/States';
import { formatLocalizedDate } from '@/lib/utils';

function StatCard({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: number;
  sub?: string;
  icon: React.ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-subtle">{label}</p>
          <p className="mt-1 font-serif text-3xl font-bold text-emeraldHeritage-800">{value}</p>
          {sub && <p className="mt-1 text-xs text-ink-muted">{sub}</p>}
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sand-100 text-emeraldHeritage-700">
          {icon}
        </div>
      </div>
    </Card>
  );
}

export function AdminDashboardPage() {
  const { i18n } = useTranslation('admin');
  const t = i18n.getFixedT('uz', 'admin');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminService.getDashboardStats,
  });

  if (isLoading) return <LoadingSkeleton count={6} />;
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />;

  const c = data.counts;

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t('stats.artifacts')}
          value={c.artifactsTotal}
          sub={`${c.artifactsPublished} ta nashr etilgan`}
          icon={<Landmark className="h-5 w-5" />}
        />
        <StatCard
          label={t('stats.exhibitions')}
          value={c.exhibitionsTotal}
          sub={`${c.exhibitionsOngoing} ta davom etmoqda`}
          icon={<CalendarCheck className="h-5 w-5" />}
        />
        <StatCard
          label={t('stats.issues')}
          value={c.issuesTotal}
          sub={`${c.articlesTotal} ta ${t('stats.articles').toLowerCase()}`}
          icon={<BookOpen className="h-5 w-5" />}
        />
        <StatCard
          label={t('stats.pendingSubmissions')}
          value={c.submissionsPending}
          sub={`Jami: ${c.submissionsTotal} ta`}
          icon={<FileCheck2 className="h-5 w-5" />}
        />
        <StatCard
          label={t('stats.tourPackages')}
          value={c.packagesTotal}
          sub={`${c.packagesPublished} ta nashr etilgan`}
          icon={<Compass className="h-5 w-5" />}
        />
        <StatCard
          label={t('stats.bookingsPending')}
          value={c.bookingsPending}
          icon={<Clock className="h-5 w-5 text-amber-700" />}
        />
        <StatCard
          label={t('stats.bookingsConfirmed')}
          value={c.bookingsConfirmed}
          icon={<CheckCircle2 className="h-5 w-5 text-emerald-700" />}
        />
        <StatCard
          label={t('stats.bookingsCancelled')}
          value={c.bookingsCancelled}
          icon={<XCircle className="h-5 w-5 text-red-700" />}
        />
      </div>

      {/* Monthly Bookings Chart (Real PostgreSQL Data) */}
      <Card className="p-6">
        <h2 className="mb-4 font-serif text-2xl font-bold text-emeraldHeritage-800">
          {t('stats.monthlyChart')}
        </h2>
        {data.monthlyBookings.length === 0 ? (
          <p className="py-12 text-center text-sm text-ink-muted">
            Hozircha bron ma’lumotlari mavjud emas. Yangi bronlar bu yerda avtomatik ko‘rinadi.
          </p>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlyBookings}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8dccb" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="total" name="Jami" fill="#14453d" radius={[4, 4, 0, 0]} />
                <Bar dataKey="confirmed" name="Tasdiqlangan" fill="#c69c4a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cancelled" name="Bekor qilingan" fill="#b91c1c" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* Recent Activity Log */}
      <Card className="p-6">
        <h2 className="mb-4 font-serif text-2xl font-bold text-emeraldHeritage-800">
          {t('stats.recentActivity')}
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
              <tr>
                <th className="py-2.5 pr-4">Amal</th>
                <th className="py-2.5 pr-4">Obyekt</th>
                <th className="py-2.5 pr-4">Bajaruvchi</th>
                <th className="py-2.5">Sana</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {data.recentActivity.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-4 font-mono text-xs font-semibold text-emeraldHeritage-800">
                    {log.action}
                  </td>
                  <td className="py-2.5 pr-4 text-ink-muted">{log.entity_type}</td>
                  <td className="py-2.5 pr-4 text-ink-muted">
                    {log.actor_name || log.actor_email || 'Tizim'}
                  </td>
                  <td className="py-2.5 text-xs text-ink-subtle">
                    {formatLocalizedDate(log.created_at, 'uz')}
                  </td>
                </tr>
              ))}
              {!data.recentActivity.length && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-ink-muted">
                    Hozircha faoliyat qayd etilmagan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
