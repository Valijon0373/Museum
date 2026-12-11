import { api } from '@/lib/api';

export interface MuseumPage {
  id: string;
  slug: string;
  title_uz: string;
  title_ru: string;
  title_en: string;
  content_uz: string;
  content_ru: string;
  content_en: string;
  seo_title_uz?: string | null;
  seo_title_ru?: string | null;
  seo_title_en?: string | null;
  seo_description_uz?: string | null;
  seo_description_ru?: string | null;
  seo_description_en?: string | null;
  cover_image?: string | null;
  is_demo: boolean;
  status: 'draft' | 'published' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface MuseumCategory {
  id: string;
  name_uz: string;
  name_ru: string;
  name_en: string;
  slug: string;
}

export interface Artifact {
  id: string;
  category_id?: string | null;
  category_slug?: string | null;
  category_name_uz?: string | null;
  category_name_ru?: string | null;
  category_name_en?: string | null;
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
  historical_period: string;
  origin: string;
  material: string;
  cover_image?: string | null;
  video_url?: string | null;
  is_featured: boolean;
  is_demo: boolean;
  status: 'draft' | 'published' | 'archived';
  created_at: string;
}

export interface ArtifactMedia {
  id: string;
  media_url: string;
  media_type: 'image' | 'video';
  alt_uz?: string;
  alt_ru?: string;
  alt_en?: string;
  sort_order: number;
}

export interface Exhibition {
  id: string;
  slug: string;
  title_uz: string;
  title_ru: string;
  title_en: string;
  description_uz: string;
  description_ru: string;
  description_en: string;
  start_date?: string | null;
  end_date?: string | null;
  location: string;
  cover_image?: string | null;
  gallery_urls: string[];
  exhibition_state: 'planned' | 'ongoing' | 'completed';
  status: 'draft' | 'published' | 'archived';
  is_demo: boolean;
}

export interface GalleryItem {
  id: string;
  bucket: string;
  file_name: string;
  file_path: string;
  file_type: 'image' | 'video' | 'pdf' | 'document';
  mime_type: string;
  file_size: number;
  alt_text: string;
  category: string;
  url: string;
  created_at: string;
}

export const museumService = {
  getMuseumPages: (all = false) =>
    api.get<{ items: MuseumPage[] }>('/museum/pages', { all: all || undefined }),
  getMuseumPageBySlug: (slug: string) =>
    api.get<{ item: MuseumPage }>(`/museum/pages/${slug}`),
  createMuseumPage: (payload: Partial<MuseumPage>) =>
    api.post<{ item: MuseumPage }>('/museum/pages', payload),
  updateMuseumPage: (id: string, payload: Partial<MuseumPage>) =>
    api.put<{ item: MuseumPage }>(`/museum/pages/${id}`, payload),
  deleteMuseumPage: (id: string) => api.delete<{ deleted: boolean }>(`/museum/pages/${id}`),

  getCategories: () => api.get<{ items: MuseumCategory[] }>('/museum/categories'),
  createCategory: (payload: Partial<MuseumCategory>) =>
    api.post<{ item: MuseumCategory }>('/museum/categories', payload),
  deleteCategory: (id: string) => api.delete<{ deleted: boolean }>(`/museum/categories/${id}`),

  getArtifacts: (params?: {
    search?: string;
    category?: string;
    period?: string;
    featured?: boolean;
    page?: number;
    limit?: number;
    all?: boolean;
  }) =>
    api.get<{
      items: Artifact[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>('/museum/artifacts', params),
  getArtifactBySlug: (slug: string) =>
    api.get<{ item: Artifact; media: ArtifactMedia[]; related: Artifact[] }>(
      `/museum/artifacts/${slug}`
    ),
  createArtifact: (payload: Partial<Artifact>) =>
    api.post<{ item: Artifact }>('/museum/artifacts', payload),
  updateArtifact: (id: string, payload: Partial<Artifact>) =>
    api.put<{ item: Artifact }>(`/museum/artifacts/${id}`, payload),
  deleteArtifact: (id: string) => api.delete<{ deleted: boolean }>(`/museum/artifacts/${id}`),

  getExhibitions: (params?: { state?: string; all?: boolean }) =>
    api.get<{ items: Exhibition[] }>('/museum/exhibitions', params),
  createExhibition: (payload: Partial<Exhibition>) =>
    api.post<{ item: Exhibition }>('/museum/exhibitions', payload),
  updateExhibition: (id: string, payload: Partial<Exhibition>) =>
    api.put<{ item: Exhibition }>(`/museum/exhibitions/${id}`, payload),
  deleteExhibition: (id: string) =>
    api.delete<{ deleted: boolean }>(`/museum/exhibitions/${id}`),

  getGallery: (params?: { category?: string; fileType?: string }) =>
    api.get<{ items: GalleryItem[] }>('/storage/gallery', params),
  uploadMuseumMedia: (file: File, meta?: { altText?: string; category?: string }) => {
    const fd = new FormData();
    fd.append('file', file);
    if (meta?.altText) fd.append('altText', meta.altText);
    if (meta?.category) fd.append('category', meta.category);
    return api.post<{ id: string; url: string; filePath: string }>(
      '/storage/upload/museum-media',
      fd
    );
  },
  deleteMedia: (id: string) => api.delete<{ deleted: boolean }>(`/storage/${id}`),
};
