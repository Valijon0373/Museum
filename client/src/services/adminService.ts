import { api } from '@/lib/api';
import { UserRole } from '@/hooks/useAuth';

export interface StaffMember {
  id: string;
  roleType: 'director' | 'staff';
  fullName: string;
  position_uz?: string;
  position_ru?: string;
  position_en?: string;
  phone?: string;
  email?: string;
  workingDays_uz?: string;
  workingDays_ru?: string;
  workingDays_en?: string;
  workingHours?: string;
  photoUrl?: string;
  bio_uz?: string;
  bio_ru?: string;
  bio_en?: string;
}

export interface SiteSettingsMap {
  homepage_blocks?: {
    showHero?: boolean;
    showAbout?: boolean;
    showLazgi?: boolean;
    showAvesto?: boolean;
    showFeaturedArtifacts?: boolean;
    showExhibitions?: boolean;
    showLatestJournal?: boolean;
    showFeaturedTours?: boolean;
    showGallery?: boolean;
  };
  contact?: {
    address_uz?: string;
    address_ru?: string;
    address_en?: string;
    phone?: string;
    email?: string;
    working_hours_uz?: string;
    working_hours_ru?: string;
    working_hours_en?: string;
    social_telegram?: string;
    telegram_bot?: string;
    social_instagram?: string;
    social_youtube?: string;
    social_facebook?: string;
  };
  hero?: {
    title_uz?: string;
    title_ru?: string;
    title_en?: string;
    subtitle_uz?: string;
    subtitle_ru?: string;
    subtitle_en?: string;
    cover_image?: string;
  };
  management?: {
    members?: StaffMember[];
  };
}

export interface DashboardStats {
  counts: {
    artifactsTotal: number;
    artifactsPublished: number;
    exhibitionsTotal: number;
    exhibitionsOngoing: number;
    issuesTotal: number;
    issuesPublished: number;
    articlesTotal: number;
    articlesPublished: number;
    submissionsTotal: number;
    submissionsPending: number;
    packagesTotal: number;
    packagesPublished: number;
    bookingsTotal: number;
    bookingsPending: number;
    bookingsConfirmed: number;
    bookingsCancelled: number;
    bookingsCompleted: number;
    usersTotal: number;
    usersPublic: number;
    inquiriesTotal: number;
    inquiriesLast30Days: number;
    managementTotal: number;
    managementDirectors: number;
    managementStaff: number;
  };
  monthlyBookings: Array<{
    month: string;
    total: number;
    confirmed: number;
    cancelled: number;
  }>;
  monthlyActivity: Array<{
    month: string;
    inquiries: number;
    registrations: number;
  }>;
  recentInquiries: Array<{
    id: string;
    fullName: string;
    phone: string;
    message: string;
    created_at: string;
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    entity_type: string;
    entity_id?: string | null;
    details: Record<string, unknown>;
    created_at: string;
    actor_name?: string | null;
    actor_email?: string | null;
  }>;
  missingModules?: string[];
}

export interface AdminUserItem {
  id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  is_active: boolean;
  roles: UserRole[];
  created_at: string;
}

export type InquiryStatus = 'new' | 'in_progress' | 'done';

export interface ContactInquiryItem {
  id: string;
  fullName: string;
  phone: string;
  message: string;
  status: InquiryStatus;
  adminNote?: string;
  ipAddress?: string | null;
  created_at: string;
}

export interface ActivityLogItem {
  id: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  details: Record<string, unknown>;
  ip_address?: string | null;
  created_at: string;
  actor_name?: string | null;
  actor_email?: string | null;
}

export const adminService = {
  getPublicSettings: () => api.get<{ settings: SiteSettingsMap }>('/admin/settings/public'),
  submitContactInquiry: (payload: { fullName?: string; phone?: string; message: string }) =>
    api.post<{ received: boolean }>('/admin/contact-inquiries', payload),
  updateSettings: (
    key: 'homepage_blocks' | 'contact' | 'hero' | 'management',
    value: Record<string, unknown>
  ) => api.put<{ item: unknown }>(`/admin/settings/${key}`, { value }),
  getDashboardStats: () => api.get<DashboardStats>('/admin/dashboard'),
  getUsers: () => api.get<{ items: AdminUserItem[] }>('/admin/users'),
  createUser: (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    roles: UserRole[];
  }) => api.post<{ item: AdminUserItem }>('/admin/users', payload),
  updateUserRole: (id: string, roles: UserRole[]) =>
    api.put<{ updated: boolean; roles: UserRole[] }>(`/admin/users/${id}/roles`, { roles }),
  updateUserStatus: (id: string, isActive: boolean) =>
    api.patch<{ item: { id: string; is_active: boolean } }>(`/admin/users/${id}/status`, {
      isActive,
    }),
  updateUser: (
    id: string,
    payload: {
      fullName: string;
      phone?: string;
      email: string;
      isActive: boolean;
      roles: UserRole[];
    }
  ) => api.put<{ item: AdminUserItem }>(`/admin/users/${id}`, payload),
  deleteUser: (id: string) => api.delete<{ deleted: boolean }>(`/admin/users/${id}`),
  getContactInquiries: (limit = 100) =>
    api.get<{ items: ContactInquiryItem[] }>(`/admin/contact-inquiries?limit=${limit}`),
  updateContactInquiryStatus: (
    id: string,
    payload: { status: InquiryStatus; adminNote?: string }
  ) => api.patch<{ item: ContactInquiryItem }>(`/admin/contact-inquiries/${id}/status`, payload),
  getActivityLogs: (limit = 100) =>
    api.get<{ items: ActivityLogItem[] }>('/admin/activity-logs', { limit }),
};
