import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import {
  TourBooking,
  TourPackage,
  tourismService,
} from '@/modules/tourism/services/tourismService';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, SelectNative, Textarea } from '@/components/ui/input';
import { FileUploader } from '@/components/common/FileUploader';
import { StatusBadge } from '@/components/common/States';
import { formatCurrency } from '@/lib/utils';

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

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<TourPackage>) =>
      payload.id
        ? tourismService.updateTourPackage(payload.id, payload)
        : tourismService.createTourPackage(payload),
    onSuccess: () => {
      toast.success('Tour package saved');
      setEditing(null);
      void qc.invalidateQueries({ queryKey: ['admin-tour-packages'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: tourismService.deleteTourPackage,
    onSuccess: () => {
      toast.success('Tour package deleted');
      void qc.invalidateQueries({ queryKey: ['admin-tour-packages'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Tour Packages</h2>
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
          <Plus className="h-4 w-4" /> New Tour Package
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
            <Input
              placeholder="Destination"
              value={editing.destination || ''}
              onChange={(e) => setEditing({ ...editing, destination: e.target.value })}
            />
            <Input
              type="number"
              min={1}
              placeholder="Duration (days)"
              value={editing.duration_days || 1}
              onChange={(e) =>
                setEditing({ ...editing, duration_days: Number(e.target.value) })
              }
            />
            <Input
              type="number"
              min={0}
              placeholder="Price"
              value={editing.price ?? 0}
              onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
            />
            <SelectNative
              value={editing.currency || 'UZS'}
              onChange={(e) =>
                setEditing({ ...editing, currency: e.target.value as 'UZS' | 'USD' | 'EUR' })
              }
            >
              <option value="UZS">UZS</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </SelectNative>
            <Input
              type="number"
              min={1}
              placeholder="Max People"
              value={editing.max_people || 15}
              onChange={(e) => setEditing({ ...editing, max_people: Number(e.target.value) })}
            />
            <SelectNative
              value={editing.status || 'draft'}
              onChange={(e) =>
                setEditing({ ...editing, status: e.target.value as TourPackage['status'] })
              }
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </SelectNative>
            <FileUploader
              bucket="tourism-media"
              accept="image/*"
              label="Upload Package Cover"
              onUploaded={(url) => setEditing({ ...editing, cover_image: url })}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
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

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={Boolean(editing.is_featured)}
              onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })}
            />
            Featured on Homepage
          </label>

          <div className="flex gap-2">
            <Button onClick={() => saveMutation.mutate(editing)} disabled={saveMutation.isPending}>
              Save Package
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
              <th className="py-2.5 pr-4">Package</th>
              <th className="py-2.5 pr-4">Destination</th>
              <th className="py-2.5 pr-4">Price</th>
              <th className="py-2.5 pr-4">Capacity</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5 text-right">Actions</th>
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
                  <StatusBadge status={p.status} />
                </td>
                <td className="py-3 text-right">
                  <Button variant="ghost" size="sm" onClick={() => setEditing(p)}>
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (window.confirm('Delete tour package?')) deleteMutation.mutate(p.id);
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
      tourismService.updateBookingStatus(id, { status, note: `Updated to ${status} in Admin` }),
    onSuccess: () => {
      toast.success('Booking status updated');
      void qc.invalidateQueries({ queryKey: ['admin-bookings'] });
      void qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Tour Bookings</h2>
        <div className="flex gap-2">
          <Input
            placeholder="Search code / name / phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-56"
          />
          <SelectNative
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-40"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
            <option value="completed">Completed</option>
          </SelectNative>
        </div>
      </div>

      <Card className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
            <tr>
              <th className="py-2.5 pr-4">Code</th>
              <th className="py-2.5 pr-4">Customer</th>
              <th className="py-2.5 pr-4">Package &amp; Date</th>
              <th className="py-2.5 pr-4">Guests / Total</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5 text-right">Update Status</th>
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
                  <div>{b.people_count} guests</div>
                  <div className="font-semibold">
                    {formatCurrency(b.total_price, b.currency, 'uz')}
                  </div>
                </td>
                <td className="py-3 pr-4">
                  <StatusBadge status={b.status} />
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
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="completed">Completed</option>
                  </SelectNative>
                </td>
              </tr>
            ))}
            {!data?.items.length && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-ink-muted">
                  No bookings found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
