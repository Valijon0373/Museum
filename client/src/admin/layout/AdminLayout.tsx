import React, { useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  BookOpen,
  CalendarCheck,
  Compass,
  FileCheck2,
  FileText,
  Image as ImageIcon,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useAuth, UserRole } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

const ROLE_LABELS_UZ: Record<UserRole, string> = {
  super_admin: 'Super admin',
  museum_admin: 'Muzey admini',
  journal_editor: 'Jurnal muharriri',
  tourism_manager: 'Turizm menejeri',
  content_editor: 'Kontent muharriri',
};

export function RoleGuard({
  allowedRoles,
  children,
}: {
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}) {
  const { isAuthenticated, isLoading, hasRole } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sand-50 text-sm text-ink-muted">
        Yuklanmoqda...
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }
  if (allowedRoles && allowedRoles.length > 0 && !hasRole(...allowedRoles)) {
    return <Navigate to="/403" replace />;
  }
  return <>{children}</>;
}

export function AdminLayout() {
  const { i18n } = useTranslation('admin');
  const t = i18n.getFixedT('uz', 'admin');
  const { user, logout, hasRole } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navGroups: Array<{
    title: string;
    items: Array<{ to: string; label: string; icon: React.ReactNode; roles?: UserRole[] }>;
  }> = [
    {
      title: t('nav.overview'),
      items: [
        { to: '/admin/dashboard', label: t('nav.dashboard'), icon: <LayoutDashboard className="h-4 w-4" /> },
      ],
    },
    {
      title: t('nav.museum'),
      items: [
        {
          to: '/admin/museum/pages',
          label: t('nav.museumPages'),
          icon: <FileText className="h-4 w-4" />,
          roles: ['museum_admin', 'content_editor'],
        },
        {
          to: '/admin/museum/artifacts',
          label: t('nav.artifacts'),
          icon: <Landmark className="h-4 w-4" />,
          roles: ['museum_admin', 'content_editor'],
        },
        {
          to: '/admin/museum/exhibitions',
          label: t('nav.exhibitions'),
          icon: <CalendarCheck className="h-4 w-4" />,
          roles: ['museum_admin', 'content_editor'],
        },
        {
          to: '/admin/museum/gallery',
          label: t('nav.gallery'),
          icon: <ImageIcon className="h-4 w-4" />,
          roles: ['museum_admin', 'content_editor'],
        },
      ],
    },
    {
      title: t('nav.journal'),
      items: [
        {
          to: '/admin/journal',
          label: t('nav.journal'),
          icon: <BookOpen className="h-4 w-4" />,
          roles: ['journal_editor'],
        },
        {
          to: '/admin/journal/issues',
          label: t('nav.issues'),
          icon: <BookOpen className="h-4 w-4" />,
          roles: ['journal_editor'],
        },
        {
          to: '/admin/journal/articles',
          label: t('nav.articles'),
          icon: <FileText className="h-4 w-4" />,
          roles: ['journal_editor'],
        },
        {
          to: '/admin/journal/submissions',
          label: t('nav.submissions'),
          icon: <FileCheck2 className="h-4 w-4" />,
          roles: ['journal_editor'],
        },
      ],
    },
    {
      title: t('nav.tourism'),
      items: [
        {
          to: '/admin/tourism/packages',
          label: t('nav.packages'),
          icon: <Package className="h-4 w-4" />,
          roles: ['tourism_manager'],
        },
        {
          to: '/admin/tourism/bookings',
          label: t('nav.bookings'),
          icon: <Compass className="h-4 w-4" />,
          roles: ['tourism_manager'],
        },
      ],
    },
    {
      title: t('nav.system'),
      items: [
        {
          to: '/admin/inquiries',
          label: t('nav.inquiries'),
          icon: <MessageSquare className="h-4 w-4" />,
          roles: ['super_admin', 'museum_admin'],
        },
        {
          to: '/admin/users',
          label: t('nav.users'),
          icon: <Users className="h-4 w-4" />,
          roles: ['super_admin'],
        },
        {
          to: '/admin/settings',
          label: t('nav.settings'),
          icon: <Settings className="h-4 w-4" />,
          roles: ['super_admin', 'museum_admin'],
        },
        {
          to: '/admin/activity-logs',
          label: t('nav.activityLogs'),
          icon: <Activity className="h-4 w-4" />,
          roles: ['super_admin', 'museum_admin', 'journal_editor', 'tourism_manager'],
        },
      ],
    },
  ];

  const renderNav = () => (
    <div className="flex h-full flex-col bg-emeraldHeritage-900 text-sand-100">
      <div className="flex h-16 items-center justify-between border-b border-emeraldHeritage-700 px-5">
        <Link to="/uz" className="font-serif text-lg font-bold text-goldAccent-300">
          LAZGI &amp; AVESTO
        </Link>
        <button
          type="button"
          className="lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Yon panelni yopish"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {navGroups.map((group) => {
          const visible = group.items.filter((i) => !i.roles || hasRole(...i.roles));
          if (!visible.length) return null;
          return (
            <div key={group.title}>
              <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-goldAccent-300/75">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {visible.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/admin/journal'}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                        isActive
                          ? 'bg-emeraldHeritage-700 text-goldAccent-300'
                          : 'text-sand-200/85 hover:bg-emeraldHeritage-800 hover:text-white'
                      }`
                    }
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-emeraldHeritage-700 p-4">
        <p className="truncate text-xs font-semibold text-sand-50">{user?.fullName}</p>
        <p className="truncate text-[11px] text-sand-300/80">
          {user?.roles.map((r) => ROLE_LABELS_UZ[r] || r).join(', ')}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void logout()}
          className="mt-3 w-full border-goldAccent-400/30 text-sand-100 hover:bg-emeraldHeritage-800"
        >
          <LogOut className="h-3.5 w-3.5" />
          {t('logout')}
        </Button>
      </div>
    </div>
  );

  return (
    <RoleGuard
      allowedRoles={[
        'super_admin',
        'museum_admin',
        'journal_editor',
        'tourism_manager',
        'content_editor',
      ]}
    >
      <div className="flex min-h-screen bg-sand-50">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 lg:block">{renderNav()}</aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="w-64">{renderNav()}</div>
            <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} />
          </div>
        )}

        {/* Main Panel */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-sand-300 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-md border border-sand-300 p-2 lg:hidden"
                aria-label="Yon panelni ochish"
              >
                <Menu className="h-4 w-4" />
              </button>
              <h1 className="font-serif text-xl font-bold text-emeraldHeritage-800">
                {t('title')}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" asChild>
                <Link to="/uz">Asosiy sayt ↗</Link>
              </Button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}
