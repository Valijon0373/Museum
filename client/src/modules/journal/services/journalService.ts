import { api } from '@/lib/api';

export interface EditorialBoardMember {
  name: string;
  role_uz: string;
  role_ru: string;
  role_en: string;
  affiliation: string;
  orcid?: string;
}

export interface JournalInfo {
  id: string;
  title_uz: string;
  title_ru: string;
  title_en: string;
  description_uz: string;
  description_ru: string;
  description_en: string;
  aims_scope_uz: string;
  aims_scope_ru: string;
  aims_scope_en: string;
  author_guidelines_uz: string;
  author_guidelines_ru: string;
  author_guidelines_en: string;
  ethics_uz: string;
  ethics_ru: string;
  ethics_en: string;
  editorial_board: EditorialBoardMember[];
  issn?: string | null;
  frequency: string;
  website_url?: string | null;
}

export interface JournalIssue {
  id: string;
  journal_id: string;
  slug: string;
  volume: string;
  issue_number: string;
  publication_year: number;
  publication_date?: string | null;
  title_uz: string;
  title_ru: string;
  title_en: string;
  description_uz: string;
  description_ru: string;
  description_en: string;
  cover_image?: string | null;
  pdf_url?: string | null;
  article_count?: number;
  is_demo: boolean;
  status: 'draft' | 'published' | 'archived';
}

export interface ArticleAuthor {
  id?: string;
  full_name: string;
  affiliation: string;
  email?: string;
  orcid?: string;
}

export interface Article {
  id: string;
  issue_id?: string | null;
  issue_slug?: string | null;
  volume?: string | null;
  issue_number?: string | null;
  publication_year?: number | null;
  slug: string;
  title_uz: string;
  title_ru: string;
  title_en: string;
  abstract_uz: string;
  abstract_ru: string;
  abstract_en: string;
  keywords_uz: string;
  keywords_ru: string;
  keywords_en: string;
  language: 'uz' | 'ru' | 'en';
  full_text: string;
  pdf_url?: string | null;
  doi?: string | null;
  start_page?: number | null;
  end_page?: number | null;
  publication_date?: string | null;
  citation_text?: string | null;
  authors: ArticleAuthor[];
  is_demo: boolean;
  status: 'draft' | 'published' | 'archived';
}

export interface ArticleSubmission {
  id: string;
  submission_code: string;
  title: string;
  abstract: string;
  keywords: string;
  language: 'uz' | 'ru' | 'en';
  scientific_field: string;
  corresponding_author_name: string;
  co_authors?: string;
  email: string;
  phone?: string;
  affiliation: string;
  file_name: string;
  signed_download_url?: string | null;
  additional_note?: string;
  status: 'pending' | 'under_review' | 'revision_requested' | 'accepted' | 'rejected' | 'published';
  editor_note?: string;
  submitted_at: string;
  reviewed_at?: string | null;
  reviewer_name?: string | null;
  review_history: Array<{
    id: string;
    old_status: string | null;
    decision: string;
    comments: string;
    created_at: string;
    reviewer_name?: string | null;
  }>;
}

export const journalService = {
  getJournalInfo: () =>
    api.get<{
      journal: JournalInfo | null;
      currentIssue: JournalIssue | null;
      latestArticles: Article[];
    }>('/journal/info'),
  updateJournalInfo: (payload: Partial<JournalInfo>) =>
    api.put<{ item: JournalInfo }>('/journal/info', payload),

  getIssues: (params?: { year?: number; search?: string; all?: boolean }) =>
    api.get<{ items: JournalIssue[] }>('/journal/issues', params),
  getIssueBySlug: (slug: string) =>
    api.get<{ item: JournalIssue; articles: Article[] }>(`/journal/issues/${slug}`),
  createIssue: (payload: Partial<JournalIssue>) =>
    api.post<{ item: JournalIssue }>('/journal/issues', payload),
  updateIssue: (id: string, payload: Partial<JournalIssue>) =>
    api.put<{ item: JournalIssue }>(`/journal/issues/${id}`, payload),
  deleteIssue: (id: string) => api.delete<{ deleted: boolean }>(`/journal/issues/${id}`),

  getArticles: (params?: {
    search?: string;
    language?: string;
    issueId?: string;
    page?: number;
    limit?: number;
    all?: boolean;
  }) =>
    api.get<{
      items: Article[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>('/journal/articles', params),
  getArticleBySlug: (slug: string) =>
    api.get<{ item: Article; related: Article[] }>(`/journal/articles/${slug}`),
  createArticle: (payload: Partial<Article>) =>
    api.post<{ item: Article }>('/journal/articles', payload),
  updateArticle: (id: string, payload: Partial<Article>) =>
    api.put<{ item: Article }>(`/journal/articles/${id}`, payload),
  deleteArticle: (id: string) => api.delete<{ deleted: boolean }>(`/journal/articles/${id}`),

  submitArticle: (formData: FormData) =>
    api.post<{ submissionCode: string; status: string; submittedAt: string }>(
      '/journal/submissions',
      formData
    ),
  getSubmissions: (status?: string) =>
    api.get<{ items: ArticleSubmission[] }>('/journal/submissions', { status }),
  reviewSubmission: (
    id: string,
    payload: { status: ArticleSubmission['status']; comments: string; editor_note?: string }
  ) => api.patch<{ item: ArticleSubmission }>(`/journal/submissions/${id}/review`, payload),
  publishSubmission: (
    id: string,
    payload: {
      issue_id: string;
      doi?: string;
      start_page?: number;
      end_page?: number;
      pdf_url?: string;
      full_text?: string;
    }
  ) => api.post<{ article: Article }>(`/journal/submissions/${id}/publish`, payload),

  uploadJournalPdf: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post<{ id: string; url: string }>('/storage/upload/journal-pdfs', fd);
  },
  uploadJournalCover: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post<{ id: string; url: string }>('/storage/upload/journal-covers', fd);
  },
};
