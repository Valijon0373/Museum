import { Link } from 'react-router-dom';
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
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Compass,
  FileCheck2,
  Landmark,
  MessageSquare,
  Settings,
  UserCheck,
  Users,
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
  to,
}: {
  label: string;
  value: number;
  sub?: string;
  icon: React.ReactNode;
  to?: string;
}) {
  const inner = (
    <Card className={`p-5 transition-colors ${to ? 'hover:border-goldAccent-400/80' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-subtle">{label}</p>
          <p className="mt-1 font-serif text-3xl font-bold text-emeraldHeritage-800">{value}</p>
          {sub && <p className="mt-1 text-xs text-ink-muted">{sub}</p>}
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sand-100 text-emeraldHeritage-700">
          {icon}
        </div>
      </div>
    </Card>
  );

  return to ? <Link to={to}>{inner}</Link> : inner;
}

const ACTION_LABELS: Record<string, string> = {
  PUBLIC_CONTACT_INQUIRY: 'Yangi murojaat',
  REGISTER: 'Ro‘yxatdan o‘tdi',
  LOGIN: 'Tizimga kirdi',
  UPDATE_SITE_SETTINGS: 'Sozlamalar yangilandi',
  CHANGE_PASSWORD: 'Parol o‘zgartirildi',
};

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
  const missing = data.missingModules ?? [];

  return (
    <div className="space-y-8">
      {/* Missing DB tables notice (non-blocking) */}
      {missing.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">
              Ayrim bo‘limlar jadvallari bazada hali yaratilmagan ({missing.join(', ')})
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              Jurnal, foydalanuvchilar, boshqaruv va murojaatlar statistikasi to‘liq real rejimda
              ishlayapti.
            </p>
          </div>
        </div>
      )}

      {/* Primary KPIs: Newly added features + Submissions */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Murojaatlar"
          value={c.inquiriesTotal}
          sub={`Oxirgi 30 kunda: ${c.inquiriesLast30Days} ta`}
          icon={<MessageSquare className="h-5 w-5 text-goldAccent-700" />}
        />
        <StatCard
          label="Foydalanuvchilar"
          value={c.usersTotal}
          sub={`Shundan oddiy: ${c.usersPublic} ta`}
          icon={<Users className="h-5 w-5 text-emeraldHeritage-700" />}
          to="/admin/users"
        />
        <StatCard
          label="Boshqaruv tarkibi"
          value={c.managementTotal}
          sub={`Direktor: ${c.managementDirectors} · Xodim: ${c.managementStaff}`}
          icon={<UserCheck className="h-5 w-5 text-emeraldHeritage-700" />}
          to="/admin/settings"
        />
        <StatCard
          label={t('stats.pendingSubmissions')}
          value={c.submissionsPending}
          sub={`Jami: ${c.submissionsTotal} ta`}
          icon={<FileCheck2 className="h-5 w-5 text-goldAccent-700" />}
          to="/admin/journal/submissions"
        />
      </div>

      {/* Museum, Journal & Tourism KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t('stats.artifacts')}
          value={c.artifactsTotal}
          sub={`${c.artifactsPublished} ta nashr etilgan`}
          icon={<Landmark className="h-5 w-5" />}
          to="/admin/museum/artifacts"
        />
        <StatCard
          label={t('stats.exhibitions')}
          value={c.exhibitionsTotal}
          sub={`${c.exhibitionsOngoing} ta davom etmoqda`}
          icon={<CalendarCheck className="h-5 w-5" />}
          to="/admin/museum/exhibitions"
        />
        <StatCard
          label={t('stats.issues')}
          value={c.issuesTotal}
          sub={`${c.articlesTotal} ta ${t('stats.articles').toLowerCase()}`}
          icon={<BookOpen className="h-5 w-5" />}
          to="/admin/journal/issues"
        />
        <StatCard
          label={t('stats.tourPackages')}
          value={c.packagesTotal}
          sub={`Bronlar: ${c.bookingsTotal} (${c.bookingsPending} kutilmoqda)`}
          icon={<Compass className="h-5 w-5" />}
          to="/admin/tourism/packages"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { to: '/admin/settings', label: 'Boshqaruv va xodimlar', icon: UserCheck },
          { to: '/admin/settings', label: 'Aloqa va Telegram', icon: Settings },
          { to: '/admin/journal/submissions', label: 'Maqola arizalari', icon: FileCheck2 },
          { to: '/admin/users', label: 'Foydalanuvchilar', icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              className="flex items-center justify-between rounded-xl border border-sand-300 bg-white px-4 py-3 text-sm font-medium text-emeraldHeritage-900 shadow-sm transition hover:border-goldAccent-400 hover:bg-sand-50"
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 text-goldAccent-600" />
                {item.label}
              </span>
              <ArrowRight className="h-4 w-4 text-ink-subtle" />
            </Link>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-4 font-serif text-2xl font-bold text-emeraldHeritage-800">
            Oylik murojaatlar va ro‘yxatdan o‘tishlar
          </h2>
          {data.monthlyActivity.length === 0 ? (
            <p className="py-12 text-center text-sm text-ink-muted">
              Hozircha murojaat yoki yangi ro‘yxatdan o‘tishlar mavjud emas.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyActivity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8dccb" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="inquiries" name="Murojaatlar" fill="#14453d" radius={[4, 4, 0, 0]} />
                  <Bar
                    dataKey="registrations"
                    name="Ro‘yxatdan o‘tish"
                    fill="#c69c4a"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 font-serif text-2xl font-bold text-emeraldHeritage-800">
            {t('stats.monthlyChart')}
          </h2>
          {data.monthlyBookings.length === 0 ? (
            <p className="py-12 text-center text-sm text-ink-muted">
              Hozircha bron ma’lumotlari mavjud emas. Yangi bronlar bu yerda avtomatik ko‘rinadi.
            </p>
          ) : (
            <div className="h-64 w-full">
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
      </div>

      {/* Recent Contact Inquiries */}
      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-serif text-2xl font-bold text-emeraldHeritage-800">
            So‘nggi murojaatlar
          </h2>
          <span className="rounded-full bg-sand-100 px-3 py-1 text-xs font-semibold text-emeraldHeritage-800">
            Jami: {c.inquiriesTotal} ta
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
              <tr>
                <th className="py-2.5 pr-4">F.I.O</th>
                <th className="py-2.5 pr-4">Telefon</th>
                <th className="py-2.5 pr-4">Murojaat matni</th>
                <th className="py-2.5">Sana</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {data.recentInquiries.map((inq) => (
                <tr key={inq.id}>
                  <td className="py-2.5 pr-4 font-medium text-emeraldHeritage-900">
                    {inq.fullName || '—'}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pr-4 text-ink-muted">
                    {inq.phone || '—'}
                  </td>
                  <td className="max-w-md py-2.5 pr-4 text-ink-muted">
                    <p className="line-clamp-2">{inq.message}</p>
                  </td>
                  <td className="whitespace-nowrap py-2.5 text-xs text-ink-subtle">
                    {formatLocalizedDate(inq.created_at, 'uz')}
                  </td>
                </tr>
              ))}
              {!data.recentInquiries.length && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-ink-muted">
                    Hozircha saytdan murojaat kelib tushmagan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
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
                  <td className="py-2.5 pr-4 text-xs font-semibold text-emeraldHeritage-800">
                    {ACTION_LABELS[log.action] || log.action}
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
