import { createBrowserRouter, Navigate } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { HomePage } from '@/pages/HomePage';
import { ForbiddenPage, NotFoundPage } from '@/pages/ErrorPages';
import {
  ArtifactDetailPage,
  ArtifactsListPage,
  ExhibitionsPage,
  GalleryPage,
  MuseumStaticPage,
  VirtualTourPage,
} from '@/modules/museum/pages/MuseumPages';
import { ManagementPage } from '@/modules/museum/pages/ManagementPage';
import {
  ArticleDetailPage,
  JournalArticlesPage,
  JournalHomePage,
  JournalInfoSubPage,
  JournalIssueDetailPage,
  JournalIssuesPage,
  SubmitArticlePage,
} from '@/modules/journal/pages/JournalPages';
import {
  BookingPage,
  BookingSuccessPage,
  TourPackageDetailPage,
  TourPackagesPage,
} from '@/modules/tourism/pages/TourismPages';
import { AdminLayout, RoleGuard } from '@/admin/layout/AdminLayout';
import { AdminLoginPage } from '@/admin/AdminLoginPage';
import { AdminDashboardPage } from '@/admin/dashboard/AdminDashboardPage';
import {
  AdminArtifactsView,
  AdminExhibitionsView,
  AdminGalleryView,
  AdminMuseumPagesView,
} from '@/admin/museum/AdminMuseumPages';
import {
  AdminJournalArticlesView,
  AdminJournalIssuesView,
  AdminJournalSettingsView,
  AdminSubmissionsView,
} from '@/admin/journal/AdminJournalPages';
import {
  AdminBookingsView,
  AdminTourPackagesView,
} from '@/admin/tourism/AdminTourismPages';
import {
  AdminActivityLogsView,
  AdminInquiriesView,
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

      // Museum Module
      {
        path: 'museum',
        element: <MuseumStaticPage slug="about-museum" fallbackTitleKey="aboutTitle" />,
      },
      {
        path: 'museum/management',
        element: <ManagementPage />,
      },
      {
        path: 'museum/lazgi',
        element: (
          <MuseumStaticPage
            slug="lazgi"
            fallbackTitleKey="lazgiTitle"
            showRelatedArtifacts
            showRelatedArticles
          />
        ),
      },
      {
        path: 'museum/avesto',
        element: (
          <MuseumStaticPage
            slug="avesto"
            fallbackTitleKey="avestoTitle"
            showRelatedArtifacts
          />
        ),
      },
      { path: 'museum/exhibitions', element: <ExhibitionsPage /> },
      { path: 'museum/artifacts', element: <ArtifactsListPage /> },
      { path: 'museum/artifacts/:slug', element: <ArtifactDetailPage /> },
      { path: 'museum/gallery', element: <GalleryPage /> },
      { path: 'museum/virtual-tour', element: <VirtualTourPage /> },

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
      { path: 'journal/contact', element: <JournalInfoSubPage section="contact" /> },

      // Tourism & Booking Module
      { path: 'tourism', element: <TourPackagesPage /> },
      { path: 'tourism/packages', element: <TourPackagesPage /> },
      { path: 'tourism/packages/:slug', element: <TourPackageDetailPage /> },
      { path: 'tourism/booking', element: <BookingPage /> },
      { path: 'tourism/booking/success', element: <BookingSuccessPage /> },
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

      // Museum CMS
      { path: 'museum', element: <Navigate to="/admin/museum/artifacts" replace /> },
      {
        path: 'museum/pages',
        element: (
          <RoleGuard allowedRoles={['museum_admin', 'content_editor']}>
            <AdminMuseumPagesView />
          </RoleGuard>
        ),
      },
      {
        path: 'museum/artifacts',
        element: (
          <RoleGuard allowedRoles={['museum_admin', 'content_editor']}>
            <AdminArtifactsView />
          </RoleGuard>
        ),
      },
      {
        path: 'museum/exhibitions',
        element: (
          <RoleGuard allowedRoles={['museum_admin', 'content_editor']}>
            <AdminExhibitionsView />
          </RoleGuard>
        ),
      },
      {
        path: 'museum/gallery',
        element: (
          <RoleGuard allowedRoles={['museum_admin', 'content_editor']}>
            <AdminGalleryView />
          </RoleGuard>
        ),
      },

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

      // Tourism CMS
      { path: 'tourism', element: <Navigate to="/admin/tourism/packages" replace /> },
      {
        path: 'tourism/packages',
        element: (
          <RoleGuard allowedRoles={['tourism_manager']}>
            <AdminTourPackagesView />
          </RoleGuard>
        ),
      },
      {
        path: 'tourism/bookings',
        element: (
          <RoleGuard allowedRoles={['tourism_manager']}>
            <AdminBookingsView />
          </RoleGuard>
        ),
      },

      // System CMS
      {
        path: 'inquiries',
        element: (
          <RoleGuard allowedRoles={['super_admin', 'museum_admin']}>
            <AdminInquiriesView />
          </RoleGuard>
        ),
      },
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
          <RoleGuard allowedRoles={['super_admin', 'museum_admin']}>
            <AdminSettingsView />
          </RoleGuard>
        ),
      },
      {
        path: 'activity-logs',
        element: (
          <RoleGuard allowedRoles={['super_admin', 'museum_admin', 'journal_editor', 'tourism_manager']}>
            <AdminActivityLogsView />
          </RoleGuard>
        ),
      },
    ],
  },

  { path: '*', element: <NotFoundPage /> },
]);
