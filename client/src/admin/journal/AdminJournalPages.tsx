import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Download,
  Edit2,
  FileCheck2,
  FileText,
  Globe,
  Hash,
  Image as ImageIcon,
  Layers,
  Plus,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import {
  Article,
  ArticleSubmission,
  JournalInfo,
  JournalIssue,
  journalService,
} from '@/modules/journal/services/journalService';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AdminModal } from '@/components/ui/dialog';
import { Input, SelectNative, Textarea } from '@/components/ui/input';
import { FileUploader } from '@/components/common/FileUploader';
import { StatusBadge } from '@/components/common/States';
import {
  AdminFormLang,
  DateWithToday,
  FieldLabel,
  LangTabs,
  MetaGroup,
  langSuffixLabel,
  modalInputClass,
  modalSelectClass,
  modalTextareaClass,
} from '@/admin/components/FormFields';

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
      toast.success('Muvaffaqiyatli tahrirlandi');
      setForm(null);
      void qc.invalidateQueries({ queryKey: ['journal-info'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Jurnal sozlamalari</h2>
      <Card className="space-y-4 p-6">
        <div className="grid gap-4 md:grid-cols-3">
          <Input
            placeholder="Nomi (UZ)"
            value={current.title_uz || ''}
            onChange={(e) => setForm({ ...current, title_uz: e.target.value })}
          />
          <Input
            placeholder="Nomi (RU)"
            value={current.title_ru || ''}
            onChange={(e) => setForm({ ...current, title_ru: e.target.value })}
          />
          <Input
            placeholder="Nomi (EN)"
            value={current.title_en || ''}
            onChange={(e) => setForm({ ...current, title_en: e.target.value })}
          />
          <Input
            placeholder="ISSN (agar hali berilmagan bo‘lsa, bo‘sh qoldiring)"
            value={current.issn || ''}
            onChange={(e) => setForm({ ...current, issn: e.target.value })}
          />
          <Input
            placeholder="Nashr davriyligi (masalan: Har chorakda)"
            value={current.frequency || ''}
            onChange={(e) => setForm({ ...current, frequency: e.target.value })}
          />
          <Input
            placeholder="Rasmiy veb-sayt manzili"
            value={current.website_url || ''}
            onChange={(e) => setForm({ ...current, website_url: e.target.value })}
          />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Textarea
            placeholder="Tavsif (UZ)"
            value={current.description_uz || ''}
            onChange={(e) => setForm({ ...current, description_uz: e.target.value })}
          />
          <Textarea
            placeholder="Tavsif (RU)"
            value={current.description_ru || ''}
            onChange={(e) => setForm({ ...current, description_ru: e.target.value })}
          />
          <Textarea
            placeholder="Tavsif (EN)"
            value={current.description_en || ''}
            onChange={(e) => setForm({ ...current, description_en: e.target.value })}
          />
        </div>
        <Button onClick={() => saveMutation.mutate(current)} disabled={saveMutation.isPending}>
          Sozlamalarni saqlash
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
  const [formLang, setFormLang] = useState<AdminFormLang>('uz');

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<JournalIssue>) =>
      payload.id
        ? journalService.updateIssue(payload.id, payload)
        : journalService.createIssue(payload),
    onSuccess: (_data, variables) => {
      toast.success(variables.id ? 'Muvaffaqiyatli tahrirlandi' : 'Muvaffaqiyatli saqlandi');
      setEditing(null);
      void qc.invalidateQueries({ queryKey: ['admin-issues'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: journalService.deleteIssue,
    onSuccess: () => {
      toast.success('Muvaffaqiyatli o‘chirildi');
      void qc.invalidateQueries({ queryKey: ['admin-issues'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Jurnal sonlari</h2>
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
          <Plus className="h-4 w-4" /> Yangi son
        </Button>
      </div>

      <AdminModal
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        icon={<BookOpen className="h-5 w-5" />}
        title={editing?.id ? 'Jurnal sonini tahrirlash' : 'Yangi son qo‘shish'}
        onSave={() => editing && saveMutation.mutate(editing)}
        isSaving={saveMutation.isPending}
      >
        {editing && (
          <div className="space-y-5">
            <LangTabs value={formLang} onChange={setFormLang} />

            <div>
              <FieldLabel icon={<FileText className="h-3.5 w-3.5" />} required={formLang === 'uz'}>
                Sarlavha ({langSuffixLabel(formLang)})
              </FieldLabel>
              <Input
                className={modalInputClass}
                placeholder={
                  formLang === 'ru'
                    ? 'Введите название выпуска на русском...'
                    : formLang === 'en'
                    ? 'Enter issue title in English...'
                    : 'Jurnal soni sarlavhasini kiriting (O‘zbekcha)...'
                }
                value={
                  formLang === 'ru'
                    ? editing.title_ru || ''
                    : formLang === 'en'
                    ? editing.title_en || ''
                    : editing.title_uz || ''
                }
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    [formLang === 'ru' ? 'title_ru' : formLang === 'en' ? 'title_en' : 'title_uz']:
                      e.target.value,
                  })
                }
              />
            </div>

            <MetaGroup className="grid gap-4 md:grid-cols-3">
              <div>
                <FieldLabel icon={<Hash className="h-3.5 w-3.5" />} required>
                  Jild
                </FieldLabel>
                <Input
                  className={modalInputClass}
                  placeholder="1"
                  value={editing.volume || ''}
                  onChange={(e) => setEditing({ ...editing, volume: e.target.value })}
                />
              </div>
              <div>
                <FieldLabel icon={<Hash className="h-3.5 w-3.5" />} required>
                  Son raqami
                </FieldLabel>
                <Input
                  className={modalInputClass}
                  placeholder="1"
                  value={editing.issue_number || ''}
                  onChange={(e) => setEditing({ ...editing, issue_number: e.target.value })}
                />
              </div>
              <div>
                <FieldLabel icon={<Calendar className="h-3.5 w-3.5" />} required>
                  Yil
                </FieldLabel>
                <Input
                  type="number"
                  className={modalInputClass}
                  value={editing.publication_year || new Date().getFullYear()}
                  onChange={(e) =>
                    setEditing({ ...editing, publication_year: Number(e.target.value) })
                  }
                />
              </div>
              <div className="md:col-span-2">
                <DateWithToday
                  label="Nashr sanasi"
                  value={editing.publication_date?.slice(0, 10) || ''}
                  onChange={(val) => setEditing({ ...editing, publication_date: val })}
                />
              </div>
              <div>
                <FieldLabel icon={<Layers className="h-3.5 w-3.5" />}>Holat</FieldLabel>
                <SelectNative
                  className={modalSelectClass}
                  value={editing.status || 'draft'}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as JournalIssue['status'] })
                  }
                >
                  <option value="draft">Qoralama</option>
                  <option value="published">Nashr etilgan</option>
                  <option value="archived">Arxivlangan</option>
                </SelectNative>
              </div>
            </MetaGroup>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <FieldLabel icon={<ImageIcon className="h-3.5 w-3.5" />} hint="Muqova rasmi">
                  Son muqovasi
                </FieldLabel>
                <FileUploader
                  bucket="journal-covers"
                  accept="image/*"
                  previewUrl={editing.cover_image}
                  label={editing.cover_image ? 'Muqovani almashtirish' : 'Son muqovasini yuklash'}
                  onUploaded={(url) => setEditing({ ...editing, cover_image: url })}
                />
              </div>
              <div>
                <FieldLabel icon={<FileText className="h-3.5 w-3.5" />} hint="PDF formatda">
                  To‘liq son PDF fayli
                </FieldLabel>
                <FileUploader
                  bucket="journal-pdfs"
                  accept="application/pdf"
                  label={
                    editing.pdf_url ? 'PDF faylni almashtirish' : 'To‘liq son PDF ini yuklash'
                  }
                  onUploaded={(url) => setEditing({ ...editing, pdf_url: url })}
                />
              </div>
            </div>
          </div>
        )}
      </AdminModal>

      <Card className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
            <tr>
              <th className="py-2.5 pr-4">Jild / Son</th>
              <th className="py-2.5 pr-4">Sarlavha</th>
              <th className="py-2.5 pr-4">Yil</th>
              <th className="py-2.5 pr-4">Holat</th>
              <th className="py-2.5 text-right">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((iss) => (
              <tr key={iss.id}>
                <td className="py-3 pr-4 font-semibold">
                  {iss.volume}-jild, {iss.issue_number}-son
                </td>
                <td className="py-3 pr-4">{iss.title_uz}</td>
                <td className="py-3 pr-4">{iss.publication_year}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={iss.status} lang="uz" />
                </td>
                <td className="py-3 text-right">
                  <Button variant="ghost" size="sm" onClick={() => setEditing(iss)}>
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (window.confirm('Ushbu son o‘chirilsinmi?')) deleteMutation.mutate(iss.id);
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
  const [formLang, setFormLang] = useState<AdminFormLang>('uz');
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
    onSuccess: (_data, variables) => {
      toast.success(variables.id ? 'Muvaffaqiyatli tahrirlandi' : 'Muvaffaqiyatli saqlandi');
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
      toast.success('Muvaffaqiyatli o‘chirildi');
      void qc.invalidateQueries({ queryKey: ['admin-articles'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Maqolalar</h2>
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
          <Plus className="h-4 w-4" /> Yangi maqola
        </Button>
      </div>

      <AdminModal
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        icon={<FileText className="h-5 w-5" />}
        title={editing?.id ? 'Maqolani tahrirlash' : 'Yangi maqola qo‘shish'}
        onSave={() => editing && saveMutation.mutate(editing)}
        isSaving={saveMutation.isPending}
      >
        {editing && (
          <div className="space-y-5">
            <LangTabs value={formLang} onChange={setFormLang} />

            <div>
              <FieldLabel icon={<FileText className="h-3.5 w-3.5" />} required={formLang === 'uz'}>
                Sarlavha ({langSuffixLabel(formLang)})
              </FieldLabel>
              <Input
                className={modalInputClass}
                placeholder={
                  formLang === 'ru'
                    ? 'Введите название статьи на русском...'
                    : formLang === 'en'
                    ? 'Enter article title in English...'
                    : 'Maqola sarlavhasini kiriting (O‘zbekcha)...'
                }
                value={
                  formLang === 'ru'
                    ? editing.title_ru || ''
                    : formLang === 'en'
                    ? editing.title_en || ''
                    : editing.title_uz || ''
                }
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    [formLang === 'ru' ? 'title_ru' : formLang === 'en' ? 'title_en' : 'title_uz']:
                      e.target.value,
                  })
                }
              />
            </div>

            <div>
              <FieldLabel icon={<FileText className="h-3.5 w-3.5" />}>
                Annotatsiya ({langSuffixLabel(formLang)})
              </FieldLabel>
              <Textarea
                className="min-h-[90px] rounded-xl border-sand-300 bg-white px-4 py-3 text-sm text-ink shadow-sm placeholder:text-ink-subtle/75 focus-visible:border-emeraldHeritage-600 focus-visible:ring-emeraldHeritage-600/20"
                placeholder={
                  formLang === 'ru'
                    ? 'Краткая аннотация статьи...'
                    : formLang === 'en'
                    ? 'Article abstract...'
                    : 'Maqola annotatsiyasini kiriting (O‘zbekcha)...'
                }
                value={
                  formLang === 'ru'
                    ? editing.abstract_ru || ''
                    : formLang === 'en'
                    ? editing.abstract_en || ''
                    : editing.abstract_uz || ''
                }
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    [formLang === 'ru'
                      ? 'abstract_ru'
                      : formLang === 'en'
                      ? 'abstract_en'
                      : 'abstract_uz']: e.target.value,
                  })
                }
              />
            </div>

            <div>
              <FieldLabel icon={<FileText className="h-3.5 w-3.5" />}>To‘liq matn</FieldLabel>
              <Textarea
                className={modalTextareaClass}
                placeholder="Maqolaning to‘liq matnini kiriting..."
                value={editing.full_text || ''}
                onChange={(e) => setEditing({ ...editing, full_text: e.target.value })}
              />
            </div>

            <MetaGroup className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <FieldLabel icon={<BookOpen className="h-3.5 w-3.5" />}>Jurnal soni</FieldLabel>
                <SelectNative
                  className={modalSelectClass}
                  value={editing.issue_id || ''}
                  onChange={(e) => setEditing({ ...editing, issue_id: e.target.value || null })}
                >
                  <option value="">-- Sonni tanlang --</option>
                  {issuesData?.items.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.volume}-jild, {i.issue_number}-son ({i.publication_year})
                    </option>
                  ))}
                </SelectNative>
              </div>
              <div>
                <FieldLabel icon={<Globe className="h-3.5 w-3.5" />}>Maqola tili</FieldLabel>
                <SelectNative
                  className={modalSelectClass}
                  value={editing.language || 'uz'}
                  onChange={(e) =>
                    setEditing({ ...editing, language: e.target.value as 'uz' | 'ru' | 'en' })
                  }
                >
                  <option value="uz">UZ — O‘zbekcha</option>
                  <option value="ru">RU — Русский</option>
                  <option value="en">EN — English</option>
                </SelectNative>
              </div>
              <div>
                <FieldLabel icon={<Layers className="h-3.5 w-3.5" />}>Holat</FieldLabel>
                <SelectNative
                  className={modalSelectClass}
                  value={editing.status || 'draft'}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as Article['status'] })
                  }
                >
                  <option value="draft">Qoralama</option>
                  <option value="published">Nashr etilgan</option>
                  <option value="archived">Arxivlangan</option>
                </SelectNative>
              </div>
              <div>
                <FieldLabel icon={<User className="h-3.5 w-3.5" />}>Muallif F.I.Sh.</FieldLabel>
                <Input
                  className={modalInputClass}
                  placeholder="Muallifning to‘liq ismi"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel icon={<Building2 className="h-3.5 w-3.5" />}>Tashkilot</FieldLabel>
                <Input
                  className={modalInputClass}
                  placeholder="Muallif ish joyi / OTM"
                  value={authorAffil}
                  onChange={(e) => setAuthorAffil(e.target.value)}
                />
              </div>
              <div className="md:col-span-2">
                <FieldLabel icon={<Hash className="h-3.5 w-3.5" />} hint="Ixtiyoriy">
                  DOI
                </FieldLabel>
                <Input
                  className={modalInputClass}
                  placeholder="10.xxxx/..."
                  value={editing.doi || ''}
                  onChange={(e) => setEditing({ ...editing, doi: e.target.value })}
                />
              </div>
            </MetaGroup>

            <div>
              <FieldLabel icon={<FileText className="h-3.5 w-3.5" />} hint="PDF formatda">
                Maqola PDF fayli
              </FieldLabel>
              <FileUploader
                bucket="journal-pdfs"
                accept="application/pdf"
                label={editing.pdf_url ? 'PDF faylni almashtirish' : 'Maqola PDF faylini yuklash'}
                onUploaded={(url) => setEditing({ ...editing, pdf_url: url })}
              />
            </div>
          </div>
        )}
      </AdminModal>

      <Card className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
            <tr>
              <th className="py-2.5 pr-4">Sarlavha</th>
              <th className="py-2.5 pr-4">Til</th>
              <th className="py-2.5 pr-4">Holat</th>
              <th className="py-2.5 text-right">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((a) => (
              <tr key={a.id}>
                <td className="py-3 pr-4 font-medium">{a.title_uz}</td>
                <td className="py-3 pr-4 uppercase">{a.language}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={a.status} lang="uz" />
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
                      if (window.confirm('Maqola o‘chirilsinmi?')) deleteMutation.mutate(a.id);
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
      toast.success('Muvaffaqiyatli tahrirlandi');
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
      toast.success('Muvaffaqiyatli saqlandi');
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
          Tahririyat moderatsiyasi navbati
        </h2>
        <SelectNative
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-52"
        >
          <option value="all">Barcha holatlar</option>
          <option value="pending">Kutilmoqda</option>
          <option value="under_review">Ko‘rib chiqilmoqda</option>
          <option value="revision_requested">Tuzatish so‘ralgan</option>
          <option value="accepted">Qabul qilingan</option>
          <option value="rejected">Rad etilgan</option>
          <option value="published">Nashr etilgan</option>
        </SelectNative>
      </div>

      <AdminModal
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        icon={<FileCheck2 className="h-5 w-5" />}
        title={selected?.title || 'Qo‘lyozmani ko‘rib chiqish'}
        description={selected?.submission_code}
        showRequiredHint={false}
        onSave={() =>
          selected &&
          reviewMutation.mutate({ id: selected.id, status: nextStatus, note: comments })
        }
        saveLabel="Qarorni saqlash"
        cancelLabel="Yopish"
        isSaving={reviewMutation.isPending}
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <p className="text-sm text-ink-muted">
                {selected.corresponding_author_name} ({selected.affiliation}) · {selected.email}
              </p>
              <StatusBadge status={selected.status} lang="uz" />
            </div>

            <p className="rounded-2xl border border-sand-200 bg-sand-50/75 p-4 text-sm text-ink-muted">
              {selected.abstract}
            </p>

            {selected.signed_download_url && (
              <Button variant="outline" size="sm" className="rounded-xl" asChild>
                <a href={selected.signed_download_url} target="_blank" rel="noreferrer">
                  <Download className="h-4 w-4" /> Qo‘lyozmani yuklab olish ({selected.file_name})
                </a>
              </Button>
            )}

            <MetaGroup className="grid gap-4 md:grid-cols-3">
              <div>
                <FieldLabel icon={<CheckCircle2 className="h-3.5 w-3.5" />}>Qaror</FieldLabel>
                <SelectNative
                  className={modalSelectClass}
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as ArticleSubmission['status'])}
                >
                  <option value="under_review">Ko‘rib chiqilmoqda</option>
                  <option value="revision_requested">Tuzatish so‘ralgan</option>
                  <option value="accepted">Qabul qilingan</option>
                  <option value="rejected">Rad etilgan</option>
                </SelectNative>
              </div>
              <div className="md:col-span-2">
                <FieldLabel icon={<FileText className="h-3.5 w-3.5" />}>
                  Tahririyat izohi
                </FieldLabel>
                <Input
                  className={modalInputClass}
                  placeholder="Taqriz yoki izoh kiriting..."
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                />
              </div>
            </MetaGroup>

            {/* Publish Accepted Submission into an Issue */}
            {selected.status === 'accepted' && (
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <SelectNative
                  value={publishIssueId}
                  onChange={(e) => setPublishIssueId(e.target.value)}
                  className={`${modalSelectClass} max-w-xs`}
                >
                  <option value="">-- Jurnal sonini tanlang --</option>
                  {issuesData?.items.map((iss) => (
                    <option key={iss.id} value={iss.id}>
                      {iss.volume}-jild, {iss.issue_number}-son ({iss.publication_year})
                    </option>
                  ))}
                </SelectNative>
                <Button
                  variant="gold"
                  className="rounded-xl"
                  disabled={!publishIssueId || publishMutation.isPending}
                  onClick={() =>
                    publishMutation.mutate({ id: selected.id, issueId: publishIssueId })
                  }
                >
                  <Send className="h-4 w-4" /> Hoziroq nashr etish
                </Button>
              </div>
            )}

            {/* Review History */}
            {selected.review_history?.length > 0 && (
              <div className="border-t border-sand-200 pt-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
                  Ko‘rib chiqish tarixi
                </p>
                <ul className="space-y-2 text-xs">
                  {selected.review_history.map((h) => (
                    <li key={h.id} className="rounded-xl bg-sand-50 p-3">
                      <span className="font-semibold text-emeraldHeritage-800">{h.decision}</span>
                      {h.reviewer_name && <span> ({h.reviewer_name})</span>} —{' '}
                      <span className="text-ink-muted">{h.comments}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </AdminModal>

      <Card className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
            <tr>
              <th className="py-2.5 pr-4">Kod</th>
              <th className="py-2.5 pr-4">Sarlavha</th>
              <th className="py-2.5 pr-4">Muallif</th>
              <th className="py-2.5 pr-4">Holat</th>
              <th className="py-2.5 text-right">Amal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((sub) => (
              <tr key={sub.id}>
                <td className="py-3 pr-4 font-mono text-xs">{sub.submission_code}</td>
                <td className="py-3 pr-4 font-medium">{sub.title}</td>
                <td className="py-3 pr-4 text-ink-muted">{sub.corresponding_author_name}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={sub.status} lang="uz" />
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
                    Ko‘rib chiqish
                  </Button>
                </td>
              </tr>
            ))}
            {!data?.items.length && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-ink-muted">
                  Hozircha yuborilgan qo‘lyozmalar yo‘q.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
