import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  CalendarCheck,
  Edit2,
  FileText,
  Hash,
  Image as ImageIcon,
  Landmark,
  Layers,
  MapPin,
  Plus,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  Artifact,
  Exhibition,
  MuseumPage,
  museumService,
} from '@/modules/museum/services/museumService';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AdminModal } from '@/components/ui/dialog';
import { Input, SelectNative, Textarea } from '@/components/ui/input';
import { FileUploader } from '@/components/common/FileUploader';
import { StatusBadge } from '@/components/common/States';
import { resolveMediaUrl } from '@/lib/utils';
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
// 1. MUSEUM PAGES CRUD (/admin/museum/pages)
// ============================================================================
export function AdminMuseumPagesView() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-museum-pages'],
    queryFn: () => museumService.getMuseumPages(true),
  });

  const [editing, setEditing] = useState<Partial<MuseumPage> | null>(null);
  const [formLang, setFormLang] = useState<AdminFormLang>('uz');

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<MuseumPage>) =>
      payload.id
        ? museumService.updateMuseumPage(payload.id, payload)
        : museumService.createMuseumPage(payload),
    onSuccess: (_data, variables) => {
      toast.success(variables.id ? 'Muvaffaqiyatli tahrirlandi' : 'Muvaffaqiyatli saqlandi');
      setEditing(null);
      void qc.invalidateQueries({ queryKey: ['admin-museum-pages'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: museumService.deleteMuseumPage,
    onSuccess: () => {
      toast.success('Muvaffaqiyatli o‘chirildi');
      void qc.invalidateQueries({ queryKey: ['admin-museum-pages'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Muzey sahifalari</h2>
        <Button
          variant="gold"
          onClick={() =>
            setEditing({
              slug: '',
              title_uz: '',
              title_ru: '',
              title_en: '',
              content_uz: '',
              content_ru: '',
              content_en: '',
              status: 'draft',
              is_demo: false,
            })
          }
        >
          <Plus className="h-4 w-4" /> Yangi sahifa
        </Button>
      </div>

      <AdminModal
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        icon={<FileText className="h-5 w-5" />}
        title={editing?.id ? 'Sahifani tahrirlash' : 'Yangi sahifa qo‘shish'}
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
                    ? 'Введите заголовок страницы на русском...'
                    : formLang === 'en'
                    ? 'Enter page title in English...'
                    : 'Sahifa sarlavhasini kiriting (O‘zbekcha)...'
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
                Matn ({langSuffixLabel(formLang)})
              </FieldLabel>
              <Textarea
                className={modalTextareaClass}
                placeholder={
                  formLang === 'ru'
                    ? 'Введите текст страницы на русском...'
                    : formLang === 'en'
                    ? 'Enter page content in English...'
                    : 'Sahifa matnini batafsil kiriting (O‘zbekcha)...'
                }
                value={
                  formLang === 'ru'
                    ? editing.content_ru || ''
                    : formLang === 'en'
                    ? editing.content_en || ''
                    : editing.content_uz || ''
                }
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    [formLang === 'ru'
                      ? 'content_ru'
                      : formLang === 'en'
                      ? 'content_en'
                      : 'content_uz']: e.target.value,
                  })
                }
              />
            </div>

            <MetaGroup className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <FieldLabel icon={<Hash className="h-3.5 w-3.5" />} required>
                    Slug (URL manzili)
                  </FieldLabel>
                  <Input
                    className={modalInputClass}
                    placeholder="masalan: about-museum"
                    value={editing.slug || ''}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel icon={<Layers className="h-3.5 w-3.5" />}>Holat</FieldLabel>
                  <SelectNative
                    className={modalSelectClass}
                    value={editing.status || 'draft'}
                    onChange={(e) =>
                      setEditing({ ...editing, status: e.target.value as MuseumPage['status'] })
                    }
                  >
                    <option value="draft">Qoralama</option>
                    <option value="published">Nashr etilgan</option>
                    <option value="archived">Arxivlangan</option>
                  </SelectNative>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                <input
                  type="checkbox"
                  checked={Boolean(editing.is_demo)}
                  onChange={(e) => setEditing({ ...editing, is_demo: e.target.checked })}
                  className="h-4 w-4 rounded border-sand-300 accent-emeraldHeritage-700"
                />
                Namunaviy (demo) kontent sifatida belgilash
              </label>
            </MetaGroup>

            <div>
              <FieldLabel
                icon={<ImageIcon className="h-3.5 w-3.5" />}
                hint="Tavsiya etiladi: 16:9 yoki gorizontal"
              >
                Asosiy muqova rasmi
              </FieldLabel>
              <FileUploader
                bucket="museum-media"
                accept="image/*"
                previewUrl={editing.cover_image}
                label={editing.cover_image ? 'Muqova rasmini almashtirish' : 'Muqova rasmini yuklash'}
                onUploaded={(url) => setEditing({ ...editing, cover_image: url })}
              />
            </div>
          </div>
        )}
      </AdminModal>

      <Card className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
            <tr>
              <th className="py-2.5 pr-4">Sarlavha (UZ)</th>
              <th className="py-2.5 pr-4">Slug</th>
              <th className="py-2.5 pr-4">Holat</th>
              <th className="py-2.5 text-right">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((item) => (
              <tr key={item.id}>
                <td className="py-3 pr-4 font-medium">{item.title_uz}</td>
                <td className="py-3 pr-4 font-mono text-xs text-ink-muted">{item.slug}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={item.status} lang="uz" />
                </td>
                <td className="py-3 text-right">
                  <div className="inline-flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setEditing(item)}>
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (window.confirm('Ushbu sahifa o‘chirilsinmi?')) deleteMutation.mutate(item.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-red-700" />
                    </Button>
                  </div>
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
// 2. ARTIFACTS CRUD (/admin/museum/artifacts)
// ============================================================================
export function AdminArtifactsView() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-artifacts'],
    queryFn: () => museumService.getArtifacts({ all: true, limit: 50 }),
  });
  const { data: catData } = useQuery({
    queryKey: ['museum-categories'],
    queryFn: museumService.getCategories,
  });

  const [editing, setEditing] = useState<Partial<Artifact> | null>(null);
  const [formLang, setFormLang] = useState<AdminFormLang>('uz');
  const [newCat, setNewCat] = useState({ name_uz: '', name_ru: '', name_en: '' });

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<Artifact>) =>
      payload.id
        ? museumService.updateArtifact(payload.id, payload)
        : museumService.createArtifact(payload),
    onSuccess: (_data, variables) => {
      toast.success(variables.id ? 'Muvaffaqiyatli tahrirlandi' : 'Muvaffaqiyatli saqlandi');
      setEditing(null);
      void qc.invalidateQueries({ queryKey: ['admin-artifacts'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: museumService.deleteArtifact,
    onSuccess: () => {
      toast.success('Muvaffaqiyatli o‘chirildi');
      void qc.invalidateQueries({ queryKey: ['admin-artifacts'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const createCatMutation = useMutation({
    mutationFn: museumService.createCategory,
    onSuccess: () => {
      toast.success('Muvaffaqiyatli saqlandi');
      setNewCat({ name_uz: '', name_ru: '', name_en: '' });
      void qc.invalidateQueries({ queryKey: ['museum-categories'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">
          Eksponatlar katalogi
        </h2>
        <Button
          variant="gold"
          onClick={() =>
            setEditing({
              title_uz: '',
              title_ru: '',
              title_en: '',
              short_description_uz: '',
              description_uz: '',
              historical_period: '',
              origin: '',
              material: '',
              status: 'draft',
              is_featured: false,
              is_demo: false,
            })
          }
        >
          <Plus className="h-4 w-4" /> Eksponat qo‘shish
        </Button>
      </div>

      {/* Quick Category Creator */}
      <Card className="p-4">
        <p className="mb-2 text-xs font-semibold uppercase text-ink-subtle">Kategoriya qo‘shish</p>
        <div className="grid gap-2 sm:grid-cols-4">
          <Input
            placeholder="Nomi (UZ)"
            value={newCat.name_uz}
            onChange={(e) => setNewCat({ ...newCat, name_uz: e.target.value })}
          />
          <Input
            placeholder="Nomi (RU)"
            value={newCat.name_ru}
            onChange={(e) => setNewCat({ ...newCat, name_ru: e.target.value })}
          />
          <Input
            placeholder="Nomi (EN)"
            value={newCat.name_en}
            onChange={(e) => setNewCat({ ...newCat, name_en: e.target.value })}
          />
          <Button
            variant="outline"
            disabled={!newCat.name_uz}
            onClick={() => createCatMutation.mutate(newCat)}
          >
            + Kategoriya
          </Button>
        </div>
      </Card>

      <AdminModal
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        icon={<Landmark className="h-5 w-5" />}
        title={editing?.id ? 'Eksponatni tahrirlash' : 'Yangi eksponat qo‘shish'}
        onSave={() => editing && saveMutation.mutate(editing)}
        isSaving={saveMutation.isPending}
      >
        {editing && (
          <div className="space-y-5">
            <LangTabs value={formLang} onChange={setFormLang} />

            <div>
              <FieldLabel icon={<FileText className="h-3.5 w-3.5" />} required={formLang === 'uz'}>
                Nomi ({langSuffixLabel(formLang)})
              </FieldLabel>
              <Input
                className={modalInputClass}
                placeholder={
                  formLang === 'ru'
                    ? 'Введите название экспоната на русском...'
                    : formLang === 'en'
                    ? 'Enter artifact title in English...'
                    : 'Eksponat nomini kiriting (O‘zbekcha)...'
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
                Qisqa tavsif ({langSuffixLabel(formLang)})
              </FieldLabel>
              <Textarea
                className="min-h-[80px] rounded-xl border-sand-300 bg-white px-4 py-3 text-sm text-ink shadow-sm placeholder:text-ink-subtle/75 focus-visible:border-emeraldHeritage-600 focus-visible:ring-emeraldHeritage-600/20"
                placeholder={
                  formLang === 'ru'
                    ? 'Краткое описание экспоната...'
                    : formLang === 'en'
                    ? 'Short description of the artifact...'
                    : 'Eksponat haqida qisqa tavsif...'
                }
                value={
                  formLang === 'ru'
                    ? editing.short_description_ru || ''
                    : formLang === 'en'
                    ? editing.short_description_en || ''
                    : editing.short_description_uz || ''
                }
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    [formLang === 'ru'
                      ? 'short_description_ru'
                      : formLang === 'en'
                      ? 'short_description_en'
                      : 'short_description_uz']: e.target.value,
                  })
                }
              />
            </div>

            <div>
              <FieldLabel icon={<FileText className="h-3.5 w-3.5" />}>
                To‘liq tavsif ({langSuffixLabel(formLang)})
              </FieldLabel>
              <Textarea
                className={modalTextareaClass}
                placeholder={
                  formLang === 'ru'
                    ? 'Подробное описание экспоната на русском...'
                    : formLang === 'en'
                    ? 'Detailed description in English...'
                    : 'Eksponat matnini batafsil kiriting (O‘zbekcha)...'
                }
                value={
                  formLang === 'ru'
                    ? editing.description_ru || ''
                    : formLang === 'en'
                    ? editing.description_en || ''
                    : editing.description_uz || ''
                }
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    [formLang === 'ru'
                      ? 'description_ru'
                      : formLang === 'en'
                      ? 'description_en'
                      : 'description_uz']: e.target.value,
                  })
                }
              />
            </div>

            <MetaGroup className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <FieldLabel icon={<Tag className="h-3.5 w-3.5" />}>Kategoriya</FieldLabel>
                  <SelectNative
                    className={modalSelectClass}
                    value={editing.category_id || ''}
                    onChange={(e) =>
                      setEditing({ ...editing, category_id: e.target.value || null })
                    }
                  >
                    <option value="">-- Kategoriya tanlang --</option>
                    {catData?.items.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name_uz}
                      </option>
                    ))}
                  </SelectNative>
                </div>
                <div>
                  <FieldLabel icon={<Layers className="h-3.5 w-3.5" />}>Holat</FieldLabel>
                  <SelectNative
                    className={modalSelectClass}
                    value={editing.status || 'draft'}
                    onChange={(e) =>
                      setEditing({ ...editing, status: e.target.value as Artifact['status'] })
                    }
                  >
                    <option value="draft">Qoralama</option>
                    <option value="published">Nashr etilgan</option>
                    <option value="archived">Arxivlangan</option>
                  </SelectNative>
                </div>
                <div>
                  <FieldLabel icon={<Hash className="h-3.5 w-3.5" />}>Tarixiy davri</FieldLabel>
                  <Input
                    className={modalInputClass}
                    placeholder="Masalan: Mil. avv. V asr"
                    value={editing.historical_period || ''}
                    onChange={(e) => setEditing({ ...editing, historical_period: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel icon={<MapPin className="h-3.5 w-3.5" />}>Kelib chiqishi</FieldLabel>
                  <Input
                    className={modalInputClass}
                    placeholder="Masalan: Xorazm vohasi"
                    value={editing.origin || ''}
                    onChange={(e) => setEditing({ ...editing, origin: e.target.value })}
                  />
                </div>
                <div className="md:col-span-2">
                  <FieldLabel icon={<Tag className="h-3.5 w-3.5" />}>Material / turi</FieldLabel>
                  <Input
                    className={modalInputClass}
                    placeholder="Masalan: Sopol, bronza, qo‘lyozma..."
                    value={editing.material || ''}
                    onChange={(e) => setEditing({ ...editing, material: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1 text-xs font-medium text-ink-muted">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.is_featured)}
                    onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })}
                    className="h-4 w-4 rounded border-sand-300 accent-emeraldHeritage-700"
                  />
                  Bosh sahifada ko‘rsatish
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.is_demo)}
                    onChange={(e) => setEditing({ ...editing, is_demo: e.target.checked })}
                    className="h-4 w-4 rounded border-sand-300 accent-emeraldHeritage-700"
                  />
                  Namunaviy kontent sifatida belgilash
                </label>
              </div>
            </MetaGroup>

            <div>
              <FieldLabel
                icon={<ImageIcon className="h-3.5 w-3.5" />}
                hint="Tavsiya etiladi: 16:9 yoki gorizontal"
              >
                Asosiy muqova rasmi
              </FieldLabel>
              <FileUploader
                bucket="museum-media"
                accept="image/*"
                previewUrl={editing.cover_image}
                label={editing.cover_image ? 'Muqova rasmini almashtirish' : 'Muqova rasmini yuklash'}
                onUploaded={(url) => setEditing({ ...editing, cover_image: url })}
              />
            </div>
          </div>
        )}
      </AdminModal>

      <Card className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
            <tr>
              <th className="py-2.5 pr-4">Eksponat</th>
              <th className="py-2.5 pr-4">Kategoriya</th>
              <th className="py-2.5 pr-4">Davr</th>
              <th className="py-2.5 pr-4">Holat</th>
              <th className="py-2.5 text-right">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((a) => (
              <tr key={a.id}>
                <td className="py-3 pr-4 font-medium">{a.title_uz}</td>
                <td className="py-3 pr-4 text-ink-muted">{a.category_name_uz || '—'}</td>
                <td className="py-3 pr-4 text-ink-muted">{a.historical_period || '—'}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={a.status} lang="uz" />
                </td>
                <td className="py-3 text-right">
                  <div className="inline-flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setEditing(a)}>
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (window.confirm('Eksponat o‘chirilsinmi?')) deleteMutation.mutate(a.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-red-700" />
                    </Button>
                  </div>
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
// 3. EXHIBITIONS CRUD (/admin/museum/exhibitions)
// ============================================================================
export function AdminExhibitionsView() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-exhibitions'],
    queryFn: () => museumService.getExhibitions({ all: true }),
  });
  const [editing, setEditing] = useState<Partial<Exhibition> | null>(null);
  const [formLang, setFormLang] = useState<AdminFormLang>('uz');

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<Exhibition>) =>
      payload.id
        ? museumService.updateExhibition(payload.id, payload)
        : museumService.createExhibition(payload),
    onSuccess: (_data, variables) => {
      toast.success(variables.id ? 'Muvaffaqiyatli tahrirlandi' : 'Muvaffaqiyatli saqlandi');
      setEditing(null);
      void qc.invalidateQueries({ queryKey: ['admin-exhibitions'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: museumService.deleteExhibition,
    onSuccess: () => {
      toast.success('Muvaffaqiyatli o‘chirildi');
      void qc.invalidateQueries({ queryKey: ['admin-exhibitions'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Ko‘rgazmalar</h2>
        <Button
          variant="gold"
          onClick={() =>
            setEditing({
              title_uz: '',
              title_ru: '',
              title_en: '',
              description_uz: '',
              location: '',
              exhibition_state: 'planned',
              status: 'draft',
              gallery_urls: [],
            })
          }
        >
          <Plus className="h-4 w-4" /> Yangi ko‘rgazma
        </Button>
      </div>

      <AdminModal
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        icon={<CalendarCheck className="h-5 w-5" />}
        title={editing?.id ? 'Ko‘rgazmani tahrirlash' : 'Yangi ko‘rgazma qo‘shish'}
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
                    ? 'Введите название выставки на русском...'
                    : formLang === 'en'
                    ? 'Enter exhibition title in English...'
                    : 'Ko‘rgazma sarlavhasini kiriting (O‘zbekcha)...'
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
                Tavsif ({langSuffixLabel(formLang)})
              </FieldLabel>
              <Textarea
                className={modalTextareaClass}
                placeholder={
                  formLang === 'ru'
                    ? 'Введите описание выставки на русском...'
                    : formLang === 'en'
                    ? 'Enter exhibition description in English...'
                    : 'Ko‘rgazma matnini batafsil kiriting (O‘zbekcha)...'
                }
                value={
                  formLang === 'ru'
                    ? editing.description_ru || ''
                    : formLang === 'en'
                    ? editing.description_en || ''
                    : editing.description_uz || ''
                }
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    [formLang === 'ru'
                      ? 'description_ru'
                      : formLang === 'en'
                      ? 'description_en'
                      : 'description_uz']: e.target.value,
                  })
                }
              />
            </div>

            <MetaGroup className="grid gap-4 md:grid-cols-2">
              <DateWithToday
                label="Boshlanish sanasi"
                value={editing.start_date?.slice(0, 10) || ''}
                onChange={(val) => setEditing({ ...editing, start_date: val })}
              />
              <div>
                <FieldLabel icon={<CalendarCheck className="h-3.5 w-3.5" />}>
                  Tugash sanasi
                </FieldLabel>
                <Input
                  type="date"
                  className={modalInputClass}
                  value={editing.end_date?.slice(0, 10) || ''}
                  onChange={(e) => setEditing({ ...editing, end_date: e.target.value })}
                />
              </div>
              <div className="md:col-span-2">
                <FieldLabel icon={<MapPin className="h-3.5 w-3.5" />}>Manzil / zal</FieldLabel>
                <Input
                  className={modalInputClass}
                  placeholder="Masalan: Asosiy zal, 2-qavat"
                  value={editing.location || ''}
                  onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                />
              </div>
              <div>
                <FieldLabel icon={<Layers className="h-3.5 w-3.5" />}>Jarayon</FieldLabel>
                <SelectNative
                  className={modalSelectClass}
                  value={editing.exhibition_state || 'planned'}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      exhibition_state: e.target.value as Exhibition['exhibition_state'],
                    })
                  }
                >
                  <option value="planned">Rejalashtirilgan</option>
                  <option value="ongoing">Davom etmoqda</option>
                  <option value="completed">Yakunlangan</option>
                </SelectNative>
              </div>
              <div>
                <FieldLabel icon={<Tag className="h-3.5 w-3.5" />}>Holat</FieldLabel>
                <SelectNative
                  className={modalSelectClass}
                  value={editing.status || 'draft'}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as Exhibition['status'] })
                  }
                >
                  <option value="draft">Qoralama</option>
                  <option value="published">Nashr etilgan</option>
                  <option value="archived">Arxivlangan</option>
                </SelectNative>
              </div>
            </MetaGroup>

            <div>
              <FieldLabel
                icon={<ImageIcon className="h-3.5 w-3.5" />}
                hint="Tavsiya etiladi: 16:9 yoki gorizontal"
              >
                Asosiy muqova rasmi
              </FieldLabel>
              <FileUploader
                bucket="museum-media"
                accept="image/*"
                previewUrl={editing.cover_image}
                label={editing.cover_image ? 'Muqova rasmini almashtirish' : 'Muqova rasmini yuklash'}
                onUploaded={(url) => setEditing({ ...editing, cover_image: url })}
              />
            </div>
          </div>
        )}
      </AdminModal>

      <Card className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
            <tr>
              <th className="py-2.5 pr-4">Nomi</th>
              <th className="py-2.5 pr-4">Manzil</th>
              <th className="py-2.5 pr-4">Jarayon</th>
              <th className="py-2.5 pr-4">Holat</th>
              <th className="py-2.5 text-right">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((ex) => (
              <tr key={ex.id}>
                <td className="py-3 pr-4 font-medium">{ex.title_uz}</td>
                <td className="py-3 pr-4 text-ink-muted">{ex.location}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={ex.exhibition_state} lang="uz" />
                </td>
                <td className="py-3 pr-4">
                  <StatusBadge status={ex.status} lang="uz" />
                </td>
                <td className="py-3 text-right">
                  <Button variant="ghost" size="sm" onClick={() => setEditing(ex)}>
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (window.confirm('Ko‘rgazma o‘chirilsinmi?')) deleteMutation.mutate(ex.id);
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
// 4. GALLERY MANAGER (/admin/museum/gallery)
// ============================================================================
export function AdminGalleryView() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-gallery'],
    queryFn: () => museumService.getGallery(),
  });

  const deleteMutation = useMutation({
    mutationFn: museumService.deleteMedia,
    onSuccess: () => {
      toast.success('Muvaffaqiyatli o‘chirildi');
      void qc.invalidateQueries({ queryKey: ['admin-gallery'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">
        Muzey media galereyasi
      </h2>
      <Card className="p-6">
        <FileUploader
          bucket="museum-media"
          accept="image/*,video/mp4,video/webm"
          label="Muzey galereyasiga rasm yoki video yuklash"
          onUploaded={() => void qc.invalidateQueries({ queryKey: ['admin-gallery'] })}
        />
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {data?.items.map((item) => (
          <Card key={item.id} className="overflow-hidden">
            <img
              src={resolveMediaUrl(item.url)}
              alt={item.alt_text || item.file_name}
              className="h-40 w-full object-cover"
            />
            <div className="flex items-center justify-between p-3 text-xs">
              <span className="truncate font-medium">{item.file_name}</span>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Media fayl o‘chirilsinmi?')) deleteMutation.mutate(item.id);
                }}
                className="text-red-700 hover:underline"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
