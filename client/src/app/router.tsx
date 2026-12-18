import { createBrowserRouter, Navigate } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { HomePage } from '@/pages/HomePage';
import { ForbiddenPage, NotFoundPage } from '@/pages/ErrorPages';
import {
  ArticleDetailPage,
  JournalArticlesPage,
  JournalHomePage,
  JournalInfoSubPage,
  JournalIssueDetailPage,
  JournalIssuesPage,
  SubmitArticlePage,
} from '@/modules/journal/pages/JournalPages';
import { AdminLayout, RoleGuard } from '@/admin/layout/AdminLayout';
import { AdminLoginPage } from '@/admin/AdminLoginPage';
import { AdminDashboardPage } from '@/admin/dashboard/AdminDashboardPage';
import {
  AdminJournalArticlesView,
  AdminJournalIssuesView,
  AdminJournalSettingsView,
  AdminSubmissionsView,
} from '@/admin/journal/AdminJournalPages';
import {
  AdminActivityLogsView,
  AdminSettingsView,
  AdminUsersView,
} from '@/admin/system/AdminSystemPages';

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/uz" replace /> },
  { path: '/403', element: <ForbiddenPage /> },

  // Trilingual Public Site (/uz/..., /ru/..., /en/...)
  {
    path: '/:lang',
    element: <PublicLayout />,
    children: [
      { index: true, element: <HomePage /> },

      // Electronic Scientific Journal Module
      { path: 'journal', element: <JournalHomePage /> },
      { path: 'journal/about', element: <JournalInfoSubPage section="about" /> },
      {
        path: 'journal/editorial-board',
        element: <JournalInfoSubPage section="editorial-board" />,
      },
      { path: 'journal/issues', element: <JournalIssuesPage /> },
      { path: 'journal/issues/:slug', element: <JournalIssueDetailPage /> },
      { path: 'journal/articles', element: <JournalArticlesPage /> },
      { path: 'journal/articles/:slug', element: <ArticleDetailPage /> },
      { path: 'journal/submit', element: <SubmitArticlePage /> },
      { path: 'journal/publishing-ethics', element: <JournalInfoSubPage section="ethics" /> },
    ],
  },

  // Admin Panel Routes
  { path: '/admin/login', element: <AdminLoginPage /> },
  {
    path: '/admin',
    element: <AdminLayout />,
    children: [
      { index: true, element: <Navigate to="/admin/dashboard" replace /> },
      { path: 'dashboard', element: <AdminDashboardPage /> },

      // Journal CMS
      {
        path: 'journal',
        element: (
          <RoleGuard allowedRoles={['journal_editor']}>
            <AdminJournalSettingsView />
          </RoleGuard>
        ),
      },
      {
        path: 'journal/issues',
        element: (
          <RoleGuard allowedRoles={['journal_editor']}>
            <AdminJournalIssuesView />
          </RoleGuard>
        ),
      },
      {
        path: 'journal/articles',
        element: (
          <RoleGuard allowedRoles={['journal_editor']}>
            <AdminJournalArticlesView />
          </RoleGuard>
        ),
      },
      {
        path: 'journal/submissions',
        element: (
          <RoleGuard allowedRoles={['journal_editor']}>
            <AdminSubmissionsView />
          </RoleGuard>
        ),
      },

      // System CMS
      {
        path: 'users',
        element: (
          <RoleGuard allowedRoles={['super_admin']}>
            <AdminUsersView />
          </RoleGuard>
        ),
      },
      {
        path: 'settings',
        element: (
          <RoleGuard allowedRoles={['super_admin']}>
            <AdminSettingsView />
          </RoleGuard>
        ),
      },
      {
        path: 'activity-logs',
        element: (
          <RoleGuard allowedRoles={['super_admin', 'journal_editor']}>
            <AdminActivityLogsView />
          </RoleGuard>
        ),
      },
    ],
  },

  { path: '*', element: <NotFoundPage /> },
]);
