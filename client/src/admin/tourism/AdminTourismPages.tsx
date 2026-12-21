import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Clock,
  Compass,
  DollarSign,
  Edit2,
  FileText,
  Image as ImageIcon,
  Layers,
  MapPin,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import {
  TourBooking,
  TourPackage,
  tourismService,
} from '@/modules/tourism/services/tourismService';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AdminModal } from '@/components/ui/dialog';
import { Input, SelectNative, Textarea } from '@/components/ui/input';
import { FileUploader } from '@/components/common/FileUploader';
import { StatusBadge } from '@/components/common/States';
import { formatCurrency } from '@/lib/utils';
import {
  AdminFormLang,
  FieldLabel,
  LangTabs,
  MetaGroup,
  langSuffixLabel,
  modalInputClass,
  modalSelectClass,
  modalTextareaClass,
} from '@/admin/components/FormFields';

// ============================================================================
// 1. TOUR PACKAGES CRUD (/admin/tourism/packages)
// ============================================================================
export function AdminTourPackagesView() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-tour-packages'],
    queryFn: () => tourismService.getTourPackages({ all: true }),
  });

  const [editing, setEditing] = useState<Partial<TourPackage> | null>(null);
  const [formLang, setFormLang] = useState<AdminFormLang>('uz');

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<TourPackage>) =>
      payload.id
        ? tourismService.updateTourPackage(payload.id, payload)
        : tourismService.createTourPackage(payload),
    onSuccess: (_data, variables) => {
      toast.success(variables.id ? 'Muvaffaqiyatli tahrirlandi' : 'Muvaffaqiyatli saqlandi');
      setEditing(null);
      void qc.invalidateQueries({ queryKey: ['admin-tour-packages'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: tourismService.deleteTourPackage,
    onSuccess: () => {
      toast.success('Muvaffaqiyatli o‘chirildi');
      void qc.invalidateQueries({ queryKey: ['admin-tour-packages'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Turistik paketlar</h2>
        <Button
          variant="gold"
          onClick={() =>
            setEditing({
              title_uz: '',
              title_ru: '',
              title_en: '',
              destination: '',
              package_type: 'cultural',
              duration_days: 1,
              price: 0,
              currency: 'UZS',
              max_people: 15,
              status: 'draft',
              is_featured: false,
            })
          }
        >
          <Plus className="h-4 w-4" /> Yangi turistik paket
        </Button>
      </div>

      <AdminModal
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        icon={<Compass className="h-5 w-5" />}
        title={editing?.id ? 'Turistik paketni tahrirlash' : 'Yangi turistik paket qo‘shish'}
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
                    ? 'Введите название турпакета на русском...'
                    : formLang === 'en'
                    ? 'Enter tour package title in English...'
                    : 'Turistik paket nomini kiriting (O‘zbekcha)...'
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
                    ? 'Подробное описание турпакета на русском...'
                    : formLang === 'en'
                    ? 'Detailed tour package description in English...'
                    : 'Turistik paket matnini batafsil kiriting (O‘zbekcha)...'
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
                  <FieldLabel icon={<MapPin className="h-3.5 w-3.5" />}>Yo‘nalish</FieldLabel>
                  <Input
                    className={modalInputClass}
                    placeholder="Masalan: Xiva — Urganch"
                    value={editing.destination || ''}
                    onChange={(e) => setEditing({ ...editing, destination: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel icon={<Clock className="h-3.5 w-3.5" />}>
                    Davomiyligi (kun)
                  </FieldLabel>
                  <Input
                    type="number"
                    min={1}
                    className={modalInputClass}
                    value={editing.duration_days || 1}
                    onChange={(e) =>
                      setEditing({ ...editing, duration_days: Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <FieldLabel icon={<DollarSign className="h-3.5 w-3.5" />}>Narxi</FieldLabel>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min={0}
                      className={modalInputClass}
                      value={editing.price ?? 0}
                      onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                    />
                    <SelectNative
                      className={`${modalSelectClass} w-28 shrink-0`}
                      value={editing.currency || 'UZS'}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          currency: e.target.value as 'UZS' | 'USD' | 'EUR',
                        })
                      }
                    >
                      <option value="UZS">UZS</option>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                    </SelectNative>
                  </div>
                </div>
                <div>
                  <FieldLabel icon={<Users className="h-3.5 w-3.5" />}>
                    Maksimal odam soni
                  </FieldLabel>
                  <Input
                    type="number"
                    min={1}
                    className={modalInputClass}
                    value={editing.max_people || 15}
                    onChange={(e) => setEditing({ ...editing, max_people: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <FieldLabel icon={<Layers className="h-3.5 w-3.5" />}>Holat</FieldLabel>
                  <SelectNative
                    className={modalSelectClass}
                    value={editing.status || 'draft'}
                    onChange={(e) =>
                      setEditing({ ...editing, status: e.target.value as TourPackage['status'] })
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
                  checked={Boolean(editing.is_featured)}
                  onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })}
                  className="h-4 w-4 rounded border-sand-300 accent-emeraldHeritage-700"
                />
                Bosh sahifada ko‘rsatish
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
                bucket="tourism-media"
                accept="image/*"
                previewUrl={editing.cover_image}
                label={editing.cover_image ? 'Muqovani almashtirish' : 'Paket muqovasini yuklash'}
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
              <th className="py-2.5 pr-4">Paket</th>
              <th className="py-2.5 pr-4">Yo‘nalish</th>
              <th className="py-2.5 pr-4">Narxi</th>
              <th className="py-2.5 pr-4">Sig‘imi</th>
              <th className="py-2.5 pr-4">Holat</th>
              <th className="py-2.5 text-right">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((p) => (
              <tr key={p.id}>
                <td className="py-3 pr-4 font-medium">{p.title_uz}</td>
                <td className="py-3 pr-4 text-ink-muted">{p.destination}</td>
                <td className="py-3 pr-4">{formatCurrency(p.price, p.currency, 'uz')}</td>
                <td className="py-3 pr-4">{p.max_people}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={p.status} lang="uz" />
                </td>
                <td className="py-3 text-right">
                  <Button variant="ghost" size="sm" onClick={() => setEditing(p)}>
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (window.confirm('Turistik paket o‘chirilsinmi?')) deleteMutation.mutate(p.id);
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
// 2. BOOKINGS MANAGEMENT (/admin/tourism/bookings)
// ============================================================================
export function AdminBookingsView() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-bookings', { statusFilter, search }],
    queryFn: () =>
      tourismService.getBookings({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: search || undefined,
      }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TourBooking['status'] }) =>
      tourismService.updateBookingStatus(id, { status, note: `Admin panelda "${status}" holatiga o‘zgartirildi` }),
    onSuccess: () => {
      toast.success('Muvaffaqiyatli tahrirlandi');
      void qc.invalidateQueries({ queryKey: ['admin-bookings'] });
      void qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Turistik bronlar</h2>
        <div className="flex gap-2">
          <Input
            placeholder="Kod / ism / telefon qidirish..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-60"
          />
          <SelectNative
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-44"
          >
            <option value="all">Barcha holatlar</option>
            <option value="pending">Kutilmoqda</option>
            <option value="confirmed">Tasdiqlangan</option>
            <option value="cancelled">Bekor qilingan</option>
            <option value="completed">Yakunlangan</option>
          </SelectNative>
        </div>
      </div>

      <Card className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
            <tr>
              <th className="py-2.5 pr-4">Kod</th>
              <th className="py-2.5 pr-4">Mijoz</th>
              <th className="py-2.5 pr-4">Paket va sana</th>
              <th className="py-2.5 pr-4">Mehmonlar / Jami</th>
              <th className="py-2.5 pr-4">Holat</th>
              <th className="py-2.5 text-right">Holatni o‘zgartirish</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((b) => (
              <tr key={b.id}>
                <td className="py-3 pr-4 font-mono text-xs font-semibold">{b.booking_code}</td>
                <td className="py-3 pr-4">
                  <div className="font-medium">{b.customer_name}</div>
                  <div className="text-xs text-ink-muted">{b.customer_phone}</div>
                </td>
                <td className="py-3 pr-4">
                  <div className="font-medium">{b.package_title_uz}</div>
                  <div className="text-xs text-ink-muted">{b.travel_date?.slice(0, 10)}</div>
                </td>
                <td className="py-3 pr-4 text-xs">
                  <div>{b.people_count} nafar mehmon</div>
                  <div className="font-semibold">
                    {formatCurrency(b.total_price, b.currency, 'uz')}
                  </div>
                </td>
                <td className="py-3 pr-4">
                  <StatusBadge status={b.status} lang="uz" />
                </td>
                <td className="py-3 text-right">
                  <SelectNative
                    value={b.status}
                    onChange={(e) =>
                      statusMutation.mutate({
                        id: b.id,
                        status: e.target.value as TourBooking['status'],
                      })
                    }
                    className="inline-block w-36"
                  >
                    <option value="pending">Kutilmoqda</option>
                    <option value="confirmed">Tasdiqlangan</option>
                    <option value="cancelled">Bekor qilingan</option>
                    <option value="completed">Yakunlangan</option>
                  </SelectNative>
                </td>
              </tr>
            ))}
            {!data?.items.length && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-ink-muted">
                  Bronlar topilmadi.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
