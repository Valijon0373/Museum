import { api } from '@/lib/api';

export interface TourItinerary {
  id?: string;
  day_number: number;
  title_uz: string;
  title_ru: string;
  title_en: string;
  description_uz: string;
  description_ru: string;
  description_en: string;
  location: string;
  sort_order: number;
}

export interface TourPackage {
  id: string;
  slug: string;
  title_uz: string;
  title_ru: string;
  title_en: string;
  short_description_uz: string;
  short_description_ru: string;
  short_description_en: string;
  description_uz: string;
  description_ru: string;
  description_en: string;
  destination: string;
  package_type: string;
  duration_days: number;
  price: string | number;
  currency: 'UZS' | 'USD' | 'EUR';
  max_people: number;
  included_services_uz: string[];
  included_services_ru: string[];
  included_services_en: string[];
  excluded_services_uz: string[];
  excluded_services_ru: string[];
  excluded_services_en: string[];
  requirements_uz: string;
  requirements_ru: string;
  requirements_en: string;
  cover_image?: string | null;
  gallery_urls: string[];
  is_featured: boolean;
  is_demo: boolean;
  status: 'draft' | 'published' | 'archived';
}

export interface TourAvailabilitySlot {
  id: string;
  available_date: string;
  capacity: number;
  reserved_count: number;
  remaining_seats: number;
  status: 'open' | 'full' | 'closed';
}

export interface TourBooking {
  id: string;
  booking_code: string;
  package_id: string;
  package_title_uz?: string;
  package_title_ru?: string;
  package_title_en?: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  travel_date: string;
  people_count: number;
  unit_price: string | number;
  total_price: string | number;
  currency: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  customer_note?: string;
  admin_note?: string;
  created_at: string;
  history?: Array<{
    id: string;
    old_status: string | null;
    new_status: string;
    note: string;
    created_at: string;
    changed_by_name?: string | null;
  }>;
}

export const tourismService = {
  getTourPackages: (params?: {
    search?: string;
    destination?: string;
    type?: string;
    minPrice?: number;
    maxPrice?: number;
    duration?: number;
    featured?: boolean;
    all?: boolean;
  }) => api.get<{ items: TourPackage[] }>('/tourism/packages', params),

  getTourPackageBySlug: (slug: string) =>
    api.get<{
      item: TourPackage;
      itineraries: TourItinerary[];
      availability: TourAvailabilitySlot[];
    }>(`/tourism/packages/${slug}`),

  createTourPackage: (payload: Partial<TourPackage> & { itineraries?: TourItinerary[] }) =>
    api.post<{ item: TourPackage }>('/tourism/packages', payload),
  updateTourPackage: (id: string, payload: Partial<TourPackage> & { itineraries?: TourItinerary[] }) =>
    api.put<{ item: TourPackage }>(`/tourism/packages/${id}`, payload),
  deleteTourPackage: (id: string) =>
    api.delete<{ deleted: boolean }>(`/tourism/packages/${id}`),

  checkAvailability: (packageId: string, date: string, peopleCount: number) =>
    api.get<{
      available: boolean;
      capacity: number;
      reserved: number;
      remaining: number;
      status: string;
      unitPrice: number;
      totalPrice: number;
      currency: string;
    }>('/tourism/availability', { packageId, date, peopleCount }),

  upsertAvailability: (
    packageId: string,
    payload: { available_date: string; capacity: number; status: 'open' | 'full' | 'closed' }
  ) => api.put<{ item: TourAvailabilitySlot }>(`/tourism/packages/${packageId}/availability`, payload),

  createBooking: (payload: {
    package_id: string;
    customer_name: string;
    customer_phone: string;
    customer_email?: string;
    travel_date: string;
    people_count: number;
    customer_note?: string;
    consent_accepted: true;
  }) =>
    api.post<{
      booking: {
        id: string;
        booking_code: string;
        travel_date: string;
        people_count: number;
        total_price: string | number;
        currency: string;
        status: string;
      };
      packageTitle: string;
    }>('/tourism/bookings', payload),

  getBookingStatus: (booking_code: string, verification: string) =>
    api.post<{
      booking: {
        bookingCode: string;
        status: string;
        travelDate: string;
        peopleCount: number;
        totalPrice: number;
        currency: string;
        createdAt: string;
        packageTitle: { uz: string; ru: string; en: string };
      };
    }>('/tourism/bookings/status', { booking_code, verification }),

  getBookings: (params?: { status?: string; search?: string }) =>
    api.get<{ items: TourBooking[] }>('/tourism/bookings', params),

  updateBookingStatus: (
    id: string,
    payload: { status: TourBooking['status']; note?: string; admin_note?: string }
  ) => api.patch<{ item: TourBooking }>(`/tourism/bookings/${id}/status`, payload),

  uploadTourismMedia: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post<{ id: string; url: string }>('/storage/upload/tourism-media', fd);
  },
};
