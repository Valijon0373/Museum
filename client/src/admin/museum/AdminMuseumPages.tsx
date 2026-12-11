import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import {
  Artifact,
  Exhibition,
  MuseumPage,
  museumService,
} from '@/modules/museum/services/museumService';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, SelectNative, Textarea } from '@/components/ui/input';
import { FileUploader } from '@/components/common/FileUploader';
import { StatusBadge } from '@/components/common/States';
import { resolveMediaUrl } from '@/lib/utils';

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

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<MuseumPage>) =>
      payload.id
        ? museumService.updateMuseumPage(payload.id, payload)
        : museumService.createMuseumPage(payload),
    onSuccess: () => {
      toast.success('Page saved');
      setEditing(null);
      void qc.invalidateQueries({ queryKey: ['admin-museum-pages'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: museumService.deleteMuseumPage,
    onSuccess: () => {
      toast.success('Page deleted');
      void qc.invalidateQueries({ queryKey: ['admin-museum-pages'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Museum Pages</h2>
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
          <Plus className="h-4 w-4" /> New Page
        </Button>
      </div>

      {editing && (
        <Card className="p-6">
          <h3 className="mb-4 font-serif text-xl font-bold text-emeraldHeritage-800">
            {editing.id ? 'Edit Page' : 'Create Page'}
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              placeholder="Slug (e.g. about-museum)"
              value={editing.slug || ''}
              onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
            />
            <SelectNative
              value={editing.status || 'draft'}
              onChange={(e) =>
                setEditing({ ...editing, status: e.target.value as MuseumPage['status'] })
              }
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </SelectNative>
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
            <FileUploader
              bucket="museum-media"
              accept="image/*"
              label={editing.cover_image ? 'Replace Cover Image' : 'Upload Cover Image'}
              onUploaded={(url) => setEditing({ ...editing, cover_image: url })}
            />
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Textarea
              placeholder="Content (UZ)"
              value={editing.content_uz || ''}
              onChange={(e) => setEditing({ ...editing, content_uz: e.target.value })}
            />
            <Textarea
              placeholder="Content (RU)"
              value={editing.content_ru || ''}
              onChange={(e) => setEditing({ ...editing, content_ru: e.target.value })}
            />
            <Textarea
              placeholder="Content (EN)"
              value={editing.content_en || ''}
              onChange={(e) => setEditing({ ...editing, content_en: e.target.value })}
            />
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={Boolean(editing.is_demo)}
              onChange={(e) => setEditing({ ...editing, is_demo: e.target.checked })}
            />
            Mark as sample/demo content
          </label>
          <div className="mt-5 flex gap-2">
            <Button onClick={() => saveMutation.mutate(editing)} disabled={saveMutation.isPending}>
              Save
            </Button>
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
              <th className="py-2.5 pr-4">Title (UZ)</th>
              <th className="py-2.5 pr-4">Slug</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((item) => (
              <tr key={item.id}>
                <td className="py-3 pr-4 font-medium">{item.title_uz}</td>
                <td className="py-3 pr-4 font-mono text-xs text-ink-muted">{item.slug}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={item.status} />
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
                        if (window.confirm('Delete this page?')) deleteMutation.mutate(item.id);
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
  const [newCat, setNewCat] = useState({ name_uz: '', name_ru: '', name_en: '' });

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<Artifact>) =>
      payload.id
        ? museumService.updateArtifact(payload.id, payload)
        : museumService.createArtifact(payload),
    onSuccess: () => {
      toast.success('Artifact saved');
      setEditing(null);
      void qc.invalidateQueries({ queryKey: ['admin-artifacts'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: museumService.deleteArtifact,
    onSuccess: () => {
      toast.success('Artifact deleted');
      void qc.invalidateQueries({ queryKey: ['admin-artifacts'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const createCatMutation = useMutation({
    mutationFn: museumService.createCategory,
    onSuccess: () => {
      toast.success('Category added');
      setNewCat({ name_uz: '', name_ru: '', name_en: '' });
      void qc.invalidateQueries({ queryKey: ['museum-categories'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">
          Artifacts Catalog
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
          <Plus className="h-4 w-4" /> Add Artifact
        </Button>
      </div>

      {/* Quick Category Creator */}
      <Card className="p-4">
        <p className="mb-2 text-xs font-semibold uppercase text-ink-subtle">Add Category</p>
        <div className="grid gap-2 sm:grid-cols-4">
          <Input
            placeholder="Name (UZ)"
            value={newCat.name_uz}
            onChange={(e) => setNewCat({ ...newCat, name_uz: e.target.value })}
          />
          <Input
            placeholder="Name (RU)"
            value={newCat.name_ru}
            onChange={(e) => setNewCat({ ...newCat, name_ru: e.target.value })}
          />
          <Input
            placeholder="Name (EN)"
            value={newCat.name_en}
            onChange={(e) => setNewCat({ ...newCat, name_en: e.target.value })}
          />
          <Button
            variant="outline"
            disabled={!newCat.name_uz}
            onClick={() => createCatMutation.mutate(newCat)}
          >
            + Category
          </Button>
        </div>
      </Card>

      {editing && (
        <Card className="p-6">
          <h3 className="mb-4 font-serif text-xl font-bold text-emeraldHeritage-800">
            {editing.id ? 'Edit Artifact' : 'New Artifact'}
          </h3>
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
              value={editing.category_id || ''}
              onChange={(e) =>
                setEditing({ ...editing, category_id: e.target.value || null })
              }
            >
              <option value="">-- Category --</option>
              {catData?.items.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name_uz}
                </option>
              ))}
            </SelectNative>
            <Input
              placeholder="Historical period"
              value={editing.historical_period || ''}
              onChange={(e) => setEditing({ ...editing, historical_period: e.target.value })}
            />
            <Input
              placeholder="Origin"
              value={editing.origin || ''}
              onChange={(e) => setEditing({ ...editing, origin: e.target.value })}
            />
            <Input
              placeholder="Material / Type"
              value={editing.material || ''}
              onChange={(e) => setEditing({ ...editing, material: e.target.value })}
            />
            <SelectNative
              value={editing.status || 'draft'}
              onChange={(e) =>
                setEditing({ ...editing, status: e.target.value as Artifact['status'] })
              }
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </SelectNative>
            <FileUploader
              bucket="museum-media"
              accept="image/*"
              label={editing.cover_image ? 'Change Cover Image' : 'Upload Cover Image'}
              onUploaded={(url) => setEditing({ ...editing, cover_image: url })}
            />
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Textarea
              placeholder="Short description (UZ)"
              value={editing.short_description_uz || ''}
              onChange={(e) => setEditing({ ...editing, short_description_uz: e.target.value })}
            />
            <Textarea
              placeholder="Short description (RU)"
              value={editing.short_description_ru || ''}
              onChange={(e) => setEditing({ ...editing, short_description_ru: e.target.value })}
            />
            <Textarea
              placeholder="Short description (EN)"
              value={editing.short_description_en || ''}
              onChange={(e) => setEditing({ ...editing, short_description_en: e.target.value })}
            />
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Textarea
              placeholder="Full description (UZ)"
              value={editing.description_uz || ''}
              onChange={(e) => setEditing({ ...editing, description_uz: e.target.value })}
            />
            <Textarea
              placeholder="Full description (RU)"
              value={editing.description_ru || ''}
              onChange={(e) => setEditing({ ...editing, description_ru: e.target.value })}
            />
            <Textarea
              placeholder="Full description (EN)"
              value={editing.description_en || ''}
              onChange={(e) => setEditing({ ...editing, description_en: e.target.value })}
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={Boolean(editing.is_featured)}
                onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })}
              />
              Featured on Homepage
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={Boolean(editing.is_demo)}
                onChange={(e) => setEditing({ ...editing, is_demo: e.target.checked })}
              />
              Mark as Demo Content
            </label>
          </div>

          <div className="mt-5 flex gap-2">
            <Button onClick={() => saveMutation.mutate(editing)} disabled={saveMutation.isPending}>
              Save
            </Button>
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
              <th className="py-2.5 pr-4">Artifact</th>
              <th className="py-2.5 pr-4">Category</th>
              <th className="py-2.5 pr-4">Period</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((a) => (
              <tr key={a.id}>
                <td className="py-3 pr-4 font-medium">{a.title_uz}</td>
                <td className="py-3 pr-4 text-ink-muted">{a.category_name_uz || '—'}</td>
                <td className="py-3 pr-4 text-ink-muted">{a.historical_period || '—'}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={a.status} />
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
                        if (window.confirm('Delete artifact?')) deleteMutation.mutate(a.id);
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

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<Exhibition>) =>
      payload.id
        ? museumService.updateExhibition(payload.id, payload)
        : museumService.createExhibition(payload),
    onSuccess: () => {
      toast.success('Exhibition saved');
      setEditing(null);
      void qc.invalidateQueries({ queryKey: ['admin-exhibitions'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: museumService.deleteExhibition,
    onSuccess: () => {
      toast.success('Exhibition deleted');
      void qc.invalidateQueries({ queryKey: ['admin-exhibitions'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Exhibitions</h2>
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
          <Plus className="h-4 w-4" /> New Exhibition
        </Button>
      </div>

      {editing && (
        <Card className="p-6">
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
            <Input
              type="date"
              value={editing.start_date?.slice(0, 10) || ''}
              onChange={(e) => setEditing({ ...editing, start_date: e.target.value })}
            />
            <Input
              type="date"
              value={editing.end_date?.slice(0, 10) || ''}
              onChange={(e) => setEditing({ ...editing, end_date: e.target.value })}
            />
            <Input
              placeholder="Location"
              value={editing.location || ''}
              onChange={(e) => setEditing({ ...editing, location: e.target.value })}
            />
            <SelectNative
              value={editing.exhibition_state || 'planned'}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  exhibition_state: e.target.value as Exhibition['exhibition_state'],
                })
              }
            >
              <option value="planned">Planned</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
            </SelectNative>
            <SelectNative
              value={editing.status || 'draft'}
              onChange={(e) =>
                setEditing({ ...editing, status: e.target.value as Exhibition['status'] })
              }
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </SelectNative>
            <FileUploader
              bucket="museum-media"
              accept="image/*"
              label="Upload Cover Image"
              onUploaded={(url) => setEditing({ ...editing, cover_image: url })}
            />
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Textarea
              placeholder="Description (UZ)"
              value={editing.description_uz || ''}
              onChange={(e) => setEditing({ ...editing, description_uz: e.target.value })}
            />
            <Textarea
              placeholder="Description (RU)"
              value={editing.description_ru || ''}
              onChange={(e) => setEditing({ ...editing, description_ru: e.target.value })}
            />
            <Textarea
              placeholder="Description (EN)"
              value={editing.description_en || ''}
              onChange={(e) => setEditing({ ...editing, description_en: e.target.value })}
            />
          </div>
          <div className="mt-4 flex gap-2">
            <Button onClick={() => saveMutation.mutate(editing)}>Save</Button>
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
              <th className="py-2.5 pr-4">Location</th>
              <th className="py-2.5 pr-4">State</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((ex) => (
              <tr key={ex.id}>
                <td className="py-3 pr-4 font-medium">{ex.title_uz}</td>
                <td className="py-3 pr-4 text-ink-muted">{ex.location}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={ex.exhibition_state} />
                </td>
                <td className="py-3 pr-4">
                  <StatusBadge status={ex.status} />
                </td>
                <td className="py-3 text-right">
                  <Button variant="ghost" size="sm" onClick={() => setEditing(ex)}>
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (window.confirm('Delete exhibition?')) deleteMutation.mutate(ex.id);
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
      toast.success('Media removed');
      void qc.invalidateQueries({ queryKey: ['admin-gallery'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">
        Museum Media Gallery
      </h2>
      <Card className="p-6">
        <FileUploader
          bucket="museum-media"
          accept="image/*,video/mp4,video/webm"
          label="Upload Photo or Video to Museum Gallery"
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
                  if (window.confirm('Delete media file?')) deleteMutation.mutate(item.id);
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
