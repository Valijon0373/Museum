import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCircle2, Download, Edit2, Plus, Send, Trash2 } from 'lucide-react';
import {
  Article,
  ArticleSubmission,
  JournalInfo,
  JournalIssue,
  journalService,
} from '@/modules/journal/services/journalService';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, SelectNative, Textarea } from '@/components/ui/input';
import { FileUploader } from '@/components/common/FileUploader';
import { StatusBadge } from '@/components/common/States';

// ============================================================================
// 1. JOURNAL SETTINGS (/admin/journal)
// ============================================================================
export function AdminJournalSettingsView() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['journal-info'],
    queryFn: journalService.getJournalInfo,
  });

  const [form, setForm] = useState<Partial<JournalInfo> | null>(null);
  const current = form ?? data?.journal ?? {};

  const saveMutation = useMutation({
    mutationFn: journalService.updateJournalInfo,
    onSuccess: () => {
      toast.success('Journal settings updated');
      setForm(null);
      void qc.invalidateQueries({ queryKey: ['journal-info'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Journal Settings</h2>
      <Card className="space-y-4 p-6">
        <div className="grid gap-4 md:grid-cols-3">
          <Input
            placeholder="Title (UZ)"
            value={current.title_uz || ''}
            onChange={(e) => setForm({ ...current, title_uz: e.target.value })}
          />
          <Input
            placeholder="Title (RU)"
            value={current.title_ru || ''}
            onChange={(e) => setForm({ ...current, title_ru: e.target.value })}
          />
          <Input
            placeholder="Title (EN)"
            value={current.title_en || ''}
            onChange={(e) => setForm({ ...current, title_en: e.target.value })}
          />
          <Input
            placeholder="ISSN (leave blank if not assigned yet)"
            value={current.issn || ''}
            onChange={(e) => setForm({ ...current, issn: e.target.value })}
          />
          <Input
            placeholder="Publication Frequency (e.g. Quarterly)"
            value={current.frequency || ''}
            onChange={(e) => setForm({ ...current, frequency: e.target.value })}
          />
          <Input
            placeholder="Official Website URL"
            value={current.website_url || ''}
            onChange={(e) => setForm({ ...current, website_url: e.target.value })}
          />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Textarea
            placeholder="Description (UZ)"
            value={current.description_uz || ''}
            onChange={(e) => setForm({ ...current, description_uz: e.target.value })}
          />
          <Textarea
            placeholder="Description (RU)"
            value={current.description_ru || ''}
            onChange={(e) => setForm({ ...current, description_ru: e.target.value })}
          />
          <Textarea
            placeholder="Description (EN)"
            value={current.description_en || ''}
            onChange={(e) => setForm({ ...current, description_en: e.target.value })}
          />
        </div>
        <Button onClick={() => saveMutation.mutate(current)} disabled={saveMutation.isPending}>
          Save Journal Settings
        </Button>
      </Card>
    </div>
  );
}

// ============================================================================
// 2. ISSUES CRUD (/admin/journal/issues)
// ============================================================================
export function AdminJournalIssuesView() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-issues'],
    queryFn: () => journalService.getIssues({ all: true }),
  });
  const [editing, setEditing] = useState<Partial<JournalIssue> | null>(null);

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<JournalIssue>) =>
      payload.id
        ? journalService.updateIssue(payload.id, payload)
        : journalService.createIssue(payload),
    onSuccess: () => {
      toast.success('Issue saved');
      setEditing(null);
      void qc.invalidateQueries({ queryKey: ['admin-issues'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: journalService.deleteIssue,
    onSuccess: () => {
      toast.success('Issue deleted');
      void qc.invalidateQueries({ queryKey: ['admin-issues'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Journal Issues</h2>
        <Button
          variant="gold"
          onClick={() =>
            setEditing({
              volume: '1',
              issue_number: '1',
              publication_year: new Date().getFullYear(),
              title_uz: '',
              title_ru: '',
              title_en: '',
              status: 'draft',
            })
          }
        >
          <Plus className="h-4 w-4" /> New Issue
        </Button>
      </div>

      {editing && (
        <Card className="p-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Input
              placeholder="Volume *"
              value={editing.volume || ''}
              onChange={(e) => setEditing({ ...editing, volume: e.target.value })}
            />
            <Input
              placeholder="Issue Number *"
              value={editing.issue_number || ''}
              onChange={(e) => setEditing({ ...editing, issue_number: e.target.value })}
            />
            <Input
              type="number"
              placeholder="Year *"
              value={editing.publication_year || new Date().getFullYear()}
              onChange={(e) =>
                setEditing({ ...editing, publication_year: Number(e.target.value) })
              }
            />
            <Input
              placeholder="Title (UZ) *"
              value={editing.title_uz || ''}
              onChange={(e) => setEditing({ ...editing, title_uz: e.target.value })}
            />
            <Input
              placeholder="Title (RU)"
              value={editing.title_ru || ''}
              onChange={(e) => setEditing({ ...editing, title_ru: e.target.value })}
            />
            <Input
              placeholder="Title (EN)"
              value={editing.title_en || ''}
              onChange={(e) => setEditing({ ...editing, title_en: e.target.value })}
            />
            <Input
              type="date"
              value={editing.publication_date?.slice(0, 10) || ''}
              onChange={(e) => setEditing({ ...editing, publication_date: e.target.value })}
            />
            <SelectNative
              value={editing.status || 'draft'}
              onChange={(e) =>
                setEditing({ ...editing, status: e.target.value as JournalIssue['status'] })
              }
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </SelectNative>
            <FileUploader
              bucket="journal-covers"
              accept="image/*"
              label="Upload Issue Cover"
              onUploaded={(url) => setEditing({ ...editing, cover_image: url })}
            />
            <FileUploader
              bucket="journal-pdfs"
              accept="application/pdf"
              label={editing.pdf_url ? 'Replace Full Issue PDF' : 'Upload Full Issue PDF'}
              onUploaded={(url) => setEditing({ ...editing, pdf_url: url })}
            />
          </div>
          <div className="mt-4 flex gap-2">
            <Button onClick={() => saveMutation.mutate(editing)}>Save Issue</Button>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      <Card className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
            <tr>
              <th className="py-2.5 pr-4">Vol / Issue</th>
              <th className="py-2.5 pr-4">Title</th>
              <th className="py-2.5 pr-4">Year</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((iss) => (
              <tr key={iss.id}>
                <td className="py-3 pr-4 font-semibold">
                  Vol. {iss.volume}, No. {iss.issue_number}
                </td>
                <td className="py-3 pr-4">{iss.title_uz}</td>
                <td className="py-3 pr-4">{iss.publication_year}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={iss.status} />
                </td>
                <td className="py-3 text-right">
                  <Button variant="ghost" size="sm" onClick={() => setEditing(iss)}>
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (window.confirm('Delete issue?')) deleteMutation.mutate(iss.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-red-700" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ============================================================================
// 3. ARTICLES CRUD (/admin/journal/articles)
// ============================================================================
export function AdminJournalArticlesView() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-articles'],
    queryFn: () => journalService.getArticles({ all: true, limit: 50 }),
  });
  const { data: issuesData } = useQuery({
    queryKey: ['admin-issues'],
    queryFn: () => journalService.getIssues({ all: true }),
  });
  const [editing, setEditing] = useState<Partial<Article> | null>(null);
  const [authorName, setAuthorName] = useState('');
  const [authorAffil, setAuthorAffil] = useState('');

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<Article>) => {
      const authors =
        authorName.trim().length > 1
          ? [{ full_name: authorName.trim(), affiliation: authorAffil.trim() }]
          : payload.authors || [];
      return payload.id
        ? journalService.updateArticle(payload.id, { ...payload, authors })
        : journalService.createArticle({ ...payload, authors });
    },
    onSuccess: () => {
      toast.success('Article saved');
      setEditing(null);
      setAuthorName('');
      setAuthorAffil('');
      void qc.invalidateQueries({ queryKey: ['admin-articles'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: journalService.deleteArticle,
    onSuccess: () => {
      toast.success('Article deleted');
      void qc.invalidateQueries({ queryKey: ['admin-articles'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Articles</h2>
        <Button
          variant="gold"
          onClick={() =>
            setEditing({
              title_uz: '',
              abstract_uz: '',
              keywords_uz: '',
              language: 'uz',
              status: 'draft',
              authors: [],
            })
          }
        >
          <Plus className="h-4 w-4" /> New Article
        </Button>
      </div>

      {editing && (
        <Card className="space-y-4 p-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Input
              placeholder="Title (UZ) *"
              value={editing.title_uz || ''}
              onChange={(e) => setEditing({ ...editing, title_uz: e.target.value })}
            />
            <Input
              placeholder="Title (RU)"
              value={editing.title_ru || ''}
              onChange={(e) => setEditing({ ...editing, title_ru: e.target.value })}
            />
            <Input
              placeholder="Title (EN)"
              value={editing.title_en || ''}
              onChange={(e) => setEditing({ ...editing, title_en: e.target.value })}
            />
            <SelectNative
              value={editing.issue_id || ''}
              onChange={(e) => setEditing({ ...editing, issue_id: e.target.value || null })}
            >
              <option value="">-- Assign to Issue --</option>
              {issuesData?.items.map((i) => (
                <option key={i.id} value={i.id}>
                  Vol.{i.volume} No.{i.issue_number} ({i.publication_year})
                </option>
              ))}
            </SelectNative>
            <SelectNative
              value={editing.language || 'uz'}
              onChange={(e) =>
                setEditing({ ...editing, language: e.target.value as 'uz' | 'ru' | 'en' })
              }
            >
              <option value="uz">UZ</option>
              <option value="ru">RU</option>
              <option value="en">EN</option>
            </SelectNative>
            <SelectNative
              value={editing.status || 'draft'}
              onChange={(e) =>
                setEditing({ ...editing, status: e.target.value as Article['status'] })
              }
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </SelectNative>
            <Input
              placeholder="Author Full Name"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
            />
            <Input
              placeholder="Author Affiliation"
              value={authorAffil}
              onChange={(e) => setAuthorAffil(e.target.value)}
            />
            <Input
              placeholder="DOI (optional)"
              value={editing.doi || ''}
              onChange={(e) => setEditing({ ...editing, doi: e.target.value })}
            />
            <FileUploader
              bucket="journal-pdfs"
              accept="application/pdf"
              label="Upload Article PDF"
              onUploaded={(url) => setEditing({ ...editing, pdf_url: url })}
            />
          </div>
          <Textarea
            placeholder="Abstract (UZ)"
            value={editing.abstract_uz || ''}
            onChange={(e) => setEditing({ ...editing, abstract_uz: e.target.value })}
          />
          <Textarea
            placeholder="Full Text"
            value={editing.full_text || ''}
            onChange={(e) => setEditing({ ...editing, full_text: e.target.value })}
          />
          <div className="flex gap-2">
            <Button onClick={() => saveMutation.mutate(editing)}>Save Article</Button>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      <Card className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
            <tr>
              <th className="py-2.5 pr-4">Title</th>
              <th className="py-2.5 pr-4">Lang</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((a) => (
              <tr key={a.id}>
                <td className="py-3 pr-4 font-medium">{a.title_uz}</td>
                <td className="py-3 pr-4 uppercase">{a.language}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={a.status} />
                </td>
                <td className="py-3 text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditing(a);
                      setAuthorName(a.authors?.[0]?.full_name || '');
                      setAuthorAffil(a.authors?.[0]?.affiliation || '');
                    }}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (window.confirm('Delete article?')) deleteMutation.mutate(a.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-red-700" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ============================================================================
// 4. EDITORIAL MODERATION WORKFLOW (/admin/journal/submissions)
// ============================================================================
export function AdminSubmissionsView() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<ArticleSubmission | null>(null);
  const [nextStatus, setNextStatus] = useState<ArticleSubmission['status']>('under_review');
  const [comments, setComments] = useState('');
  const [publishIssueId, setPublishIssueId] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-submissions', statusFilter],
    queryFn: () => journalService.getSubmissions(statusFilter),
  });
  const { data: issuesData } = useQuery({
    queryKey: ['admin-issues'],
    queryFn: () => journalService.getIssues({ all: true }),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: ArticleSubmission['status']; note: string }) =>
      journalService.reviewSubmission(id, { status, comments: note, editor_note: note }),
    onSuccess: () => {
      toast.success('Review decision recorded');
      setSelected(null);
      setComments('');
      void qc.invalidateQueries({ queryKey: ['admin-submissions'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, issueId }: { id: string; issueId: string }) =>
      journalService.publishSubmission(id, { issue_id: issueId }),
    onSuccess: () => {
      toast.success('Article published to issue!');
      setSelected(null);
      void qc.invalidateQueries({ queryKey: ['admin-submissions'] });
      void qc.invalidateQueries({ queryKey: ['admin-articles'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">
          Editorial Moderation Queue
        </h2>
        <SelectNative
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-48"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="under_review">Under Review</option>
          <option value="revision_requested">Revision Requested</option>
          <option value="accepted">Accepted</option>
          <option value="rejected">Rejected</option>
          <option value="published">Published</option>
        </SelectNative>
      </div>

      {selected && (
        <Card className="space-y-4 border-goldAccent-400 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs text-goldAccent-700">{selected.submission_code}</p>
              <h3 className="font-serif text-2xl font-bold text-emeraldHeritage-800">
                {selected.title}
              </h3>
              <p className="text-sm text-ink-muted">
                {selected.corresponding_author_name} ({selected.affiliation}) · {selected.email}
              </p>
            </div>
            <StatusBadge status={selected.status} />
          </div>

          <p className="rounded bg-sand-50 p-4 text-sm text-ink-muted">{selected.abstract}</p>

          {selected.signed_download_url && (
            <Button variant="outline" size="sm" asChild>
              <a href={selected.signed_download_url} target="_blank" rel="noreferrer">
                <Download className="h-4 w-4" /> Download Private Manuscript ({selected.file_name})
              </a>
            </Button>
          )}

          {/* Review Transition Form */}
          <div className="grid gap-3 border-t border-sand-200 pt-4 md:grid-cols-3">
            <SelectNative
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value as ArticleSubmission['status'])}
            >
              <option value="under_review">Under Review</option>
              <option value="revision_requested">Revision Requested</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </SelectNative>
            <Input
              className="md:col-span-2"
              placeholder="Editorial review comment..."
              value={comments}
              onChange={(e) => setComments(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() =>
                reviewMutation.mutate({ id: selected.id, status: nextStatus, note: comments })
              }
            >
              <CheckCircle2 className="h-4 w-4" /> Save Decision
            </Button>
            <Button variant="outline" onClick={() => setSelected(null)}>
              Close
            </Button>
          </div>

          {/* Publish Accepted Submission into an Issue */}
          {selected.status === 'accepted' && (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
              <SelectNative
                value={publishIssueId}
                onChange={(e) => setPublishIssueId(e.target.value)}
                className="max-w-xs"
              >
                <option value="">-- Select Target Issue --</option>
                {issuesData?.items.map((iss) => (
                  <option key={iss.id} value={iss.id}>
                    Vol.{iss.volume} No.{iss.issue_number} ({iss.publication_year})
                  </option>
                ))}
              </SelectNative>
              <Button
                variant="gold"
                disabled={!publishIssueId || publishMutation.isPending}
                onClick={() =>
                  publishMutation.mutate({ id: selected.id, issueId: publishIssueId })
                }
              >
                <Send className="h-4 w-4" /> Publish Article Now
              </Button>
            </div>
          )}

          {/* Review History */}
          {selected.review_history?.length > 0 && (
            <div className="border-t border-sand-200 pt-4">
              <p className="mb-2 text-xs font-semibold uppercase text-ink-subtle">Review History</p>
              <ul className="space-y-2 text-xs">
                {selected.review_history.map((h) => (
                  <li key={h.id} className="rounded bg-sand-50 p-2.5">
                    <span className="font-semibold">{h.decision}</span>
                    {h.reviewer_name && <span> by {h.reviewer_name}</span>} —{' '}
                    <span className="text-ink-muted">{h.comments}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      )}

      <Card className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
            <tr>
              <th className="py-2.5 pr-4">Code</th>
              <th className="py-2.5 pr-4">Title</th>
              <th className="py-2.5 pr-4">Author</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((sub) => (
              <tr key={sub.id}>
                <td className="py-3 pr-4 font-mono text-xs">{sub.submission_code}</td>
                <td className="py-3 pr-4 font-medium">{sub.title}</td>
                <td className="py-3 pr-4 text-ink-muted">{sub.corresponding_author_name}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={sub.status} />
                </td>
                <td className="py-3 text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelected(sub);
                      setNextStatus(sub.status === 'pending' ? 'under_review' : sub.status);
                    }}
                  >
                    Review
                  </Button>
                </td>
              </tr>
            ))}
            {!data?.items.length && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-ink-muted">
                  No manuscript submissions yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
