import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  Lock,
  Mail,
  Pencil,
  Phone,
  Plus,
  Shield,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import {
  adminService,
  AdminUserItem,
  ContactInquiryItem,
  InquiryStatus,
  SiteSettingsMap,
  StaffMember,
} from '@/services/adminService';
import { useAuth, UserRole } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AdminModal } from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/input';
import { FileUploader } from '@/components/common/FileUploader';
import { formatLocalizedDate } from '@/lib/utils';
import { FieldLabel, MetaGroup, modalInputClass } from '@/admin/components/FormFields';

const ALL_ROLES: UserRole[] = [
  'super_admin',
  'museum_admin',
  'journal_editor',
  'tourism_manager',
  'content_editor',
];

const ROLE_LABELS_UZ: Record<UserRole, string> = {
  super_admin: 'Super admin',
  museum_admin: 'Muzey admini',
  journal_editor: 'Jurnal muharriri',
  tourism_manager: 'Turizm menejeri',
  content_editor: 'Kontent muharriri',
};

function formatShortDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

function formatDateTimeUz(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  const months = [
    'Yanvar',
    'Fevral',
    'Mart',
    'Aprel',
    'May',
    'Iyun',
    'Iyul',
    'Avgust',
    'Sentabr',
    'Oktabr',
    'Noyabr',
    'Dekabr',
  ];
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}-${months[d.getMonth()]} ${d.getFullYear()}, ${hh}:${min}`;
}

const INQUIRY_STATUS_META: Record<
  InquiryStatus,
  { label: string; badgeClass: string; icon: typeof Clock }
> = {
  new: {
    label: 'Yangi',
    badgeClass: 'border-amber-300 bg-amber-50 text-amber-800',
    icon: Clock,
  },
  in_progress: {
    label: 'Ko‘rib chiqilmoqda',
    badgeClass: 'border-sky-300 bg-sky-50 text-sky-800',
    icon: Clock,
  },
  done: {
    label: 'Bajarildi',
    badgeClass: 'border-emeraldHeritage-200 bg-emeraldHeritage-50 text-emeraldHeritage-800',
    icon: CheckCircle2,
  },
};

// ============================================================================
// 1. CONTACT INQUIRIES (/admin/inquiries)
// ============================================================================
export function AdminInquiriesView() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-contact-inquiries'],
    queryFn: () => adminService.getContactInquiries(200),
  });

  const [statusFilter, setStatusFilter] = useState<'all' | InquiryStatus>('all');
  const [selected, setSelected] = useState<ContactInquiryItem | null>(null);
  const [editStatus, setEditStatus] = useState<InquiryStatus>('new');
  const [editNote, setEditNote] = useState('');

  const updateStatusMutation = useMutation({
    mutationFn: ({
      id,
      status,
      adminNote,
    }: {
      id: string;
      status: InquiryStatus;
      adminNote: string;
    }) => adminService.updateContactInquiryStatus(id, { status, adminNote }),
    onSuccess: (res) => {
      toast.success('Murojaat holati yangilandi');
      setSelected(res.item);
      void qc.invalidateQueries({ queryKey: ['admin-contact-inquiries'] });
      void qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const allItems = data?.items ?? [];
  const filtered =
    statusFilter === 'all' ? allItems : allItems.filter((i) => i.status === statusFilter);

  const openInquiry = (item: ContactInquiryItem) => {
    setSelected(item);
    setEditStatus(item.status || 'new');
    setEditNote(item.adminNote || '');
  };

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-sand-300 bg-white shadow-card">
        {/* Top bar matching reference */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <Filter className="h-5 w-5 text-emeraldHeritage-700" />
            <h2 className="font-serif text-2xl font-bold text-emeraldHeritage-800">
              Murojaatlar Ro‘yxati
            </h2>
            <span className="rounded-full border border-emeraldHeritage-200 bg-emeraldHeritage-50 px-2.5 py-0.5 text-xs font-semibold text-emeraldHeritage-800">
              {filtered.length} ta
            </span>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | InquiryStatus)}
            className="h-9 rounded-lg border border-sand-300 bg-white px-3 text-sm font-medium text-ink focus:border-emeraldHeritage-600 focus:outline-none"
          >
            <option value="all">Barcha Holatlar</option>
            <option value="new">Yangi</option>
            <option value="in_progress">Ko‘rib chiqilmoqda</option>
            <option value="done">Bajarildi</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sand-200 bg-sand-50/70 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              <tr>
                <th className="px-6 py-3.5">ID &amp; Sana</th>
                <th className="px-4 py-3.5">Murojaatchi &amp; Telefon</th>
                <th className="px-4 py-3.5">Murojaat matni</th>
                <th className="px-4 py-3.5">Holati</th>
                <th className="px-6 py-3.5 text-right">Amal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {filtered.map((inq) => {
                const code = `#MUR-${inq.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`;
                const meta = INQUIRY_STATUS_META[inq.status] ?? INQUIRY_STATUS_META.new;
                const StatusIcon = meta.icon;
                return (
                  <tr key={inq.id} className="transition-colors hover:bg-sand-50/60">
                    <td className="whitespace-nowrap px-6 py-4">
                      <span className="inline-block rounded-md border border-emeraldHeritage-200 bg-emeraldHeritage-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emeraldHeritage-800">
                        {code}
                      </span>
                      <div className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-subtle">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{formatDateTimeUz(inq.created_at)}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <div className="flex items-center gap-1.5 font-semibold text-emeraldHeritage-900">
                        <User className="h-3.5 w-3.5 text-emeraldHeritage-600" />
                        <span>{inq.fullName || 'Noma’lum'}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                        <Phone className="h-3.5 w-3.5 text-ink-subtle" />
                        {inq.phone ? (
                          <a
                            href={`tel:${inq.phone.replace(/\s+/g, '')}`}
                            className="hover:text-emeraldHeritage-800 hover:underline"
                          >
                            {inq.phone}
                          </a>
                        ) : (
                          <span>—</span>
                        )}
                      </div>
                    </td>
                    <td className="max-w-md px-4 py-4 text-ink-muted">
                      <p className="line-clamp-2 leading-relaxed">{inq.message}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}
                      >
                        <StatusIcon className="h-3.5 w-3.5" />
                        {meta.label}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => openInquiry(inq)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emeraldHeritage-200 bg-emeraldHeritage-50/70 px-3 py-1.5 text-xs font-semibold text-emeraldHeritage-800 transition hover:bg-emeraldHeritage-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Ochish
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-ink-muted">
                    Hozircha mos murojaatlar topilmadi.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <AdminModal
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        icon={<Eye className="h-5 w-5" />}
        title={
          selected
            ? `Murojaat #MUR-${selected.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`
            : 'Murojaat'
        }
        className="max-w-xl"
        onSave={() => {
          if (!selected) return;
          updateStatusMutation.mutate({
            id: selected.id,
            status: editStatus,
            adminNote: editNote,
          });
        }}
        isSaving={updateStatusMutation.isPending}
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-xl border border-sand-200 bg-sand-50/70 p-4 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Murojaatchi
                </p>
                <p className="mt-0.5 font-semibold text-emeraldHeritage-900">
                  {selected.fullName || 'Noma’lum'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Telefon
                </p>
                <p className="mt-0.5 font-semibold text-emeraldHeritage-900">
                  {selected.phone || '—'}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Yuborilgan vaqt
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {formatDateTimeUz(selected.created_at)}
                </p>
              </div>
            </div>

            <div>
              <FieldLabel>Murojaat matni</FieldLabel>
              <div className="rounded-xl border border-sand-200 bg-white p-3.5 text-sm leading-relaxed text-ink whitespace-pre-line">
                {selected.message}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel>Holati</FieldLabel>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as InquiryStatus)}
                  className={modalInputClass}
                >
                  <option value="new">Yangi</option>
                  <option value="in_progress">Ko‘rib chiqilmoqda</option>
                  <option value="done">Bajarildi</option>
                </select>
              </div>
            </div>

            <div>
              <FieldLabel>Admin izohi (ixtiyoriy)</FieldLabel>
              <Textarea
                rows={3}
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                placeholder="Murojaat yuzasidan qayd..."
              />
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}

// ============================================================================
// 2. REGISTERED USERS (/admin/users — Super Admin Only)
// ============================================================================
export function AdminUsersView() {
  const qc = useQueryClient();
  const { user: currentUser } = useAuth();
  const { data } = useQuery({
    queryKey: ['admin-users'],
    queryFn: adminService.getUsers,
  });

  const [showNew, setShowNew] = useState(false);
  const [newUser, setNewUser] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    roles: ['content_editor'] as UserRole[],
  });

  const [editingUser, setEditingUser] = useState<AdminUserItem | null>(null);
  const [editDraft, setEditDraft] = useState<{
    fullName: string;
    phone: string;
    email: string;
    isActive: boolean;
    roles: UserRole[];
  }>({
    fullName: '',
    phone: '',
    email: '',
    isActive: true,
    roles: [],
  });

  const createMutation = useMutation({
    mutationFn: adminService.createUser,
    onSuccess: () => {
      toast.success('Muvaffaqiyatli saqlandi');
      setShowNew(false);
      setNewUser({ fullName: '', email: '', phone: '', password: '', roles: ['content_editor'] });
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateUserMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        fullName: string;
        phone?: string;
        email: string;
        isActive: boolean;
        roles: UserRole[];
      };
    }) => adminService.updateUser(id, payload),
    onSuccess: () => {
      toast.success('Foydalanuvchi ma’lumotlari yangilandi');
      setEditingUser(null);
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: adminService.deleteUser,
    onSuccess: () => {
      toast.success('Foydalanuvchi o‘chirildi');
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const usersList = data?.items ?? [];

  const openEdit = (u: AdminUserItem) => {
    setEditingUser(u);
    setEditDraft({
      fullName: u.full_name,
      phone: u.phone || '',
      email: u.email,
      isActive: u.is_active,
      roles: u.roles,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">
          Foydalanuvchilar
        </h2>
        <Button variant="gold" onClick={() => setShowNew(true)}>
          <Plus className="h-4 w-4" /> Yangi foydalanuvchi
        </Button>
      </div>

      {/* Create User Modal */}
      <AdminModal
        open={showNew}
        onOpenChange={setShowNew}
        icon={<Users className="h-5 w-5" />}
        title="Yangi foydalanuvchi qo‘shish"
        className="max-w-2xl"
        onSave={() => createMutation.mutate(newUser)}
        isSaving={createMutation.isPending}
        saveDisabled={newUser.roles.length === 0}
      >
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <FieldLabel icon={<User className="h-3.5 w-3.5" />} required>
                F.I.Sh.
              </FieldLabel>
              <Input
                className={modalInputClass}
                placeholder="Foydalanuvchining to‘liq ismi"
                value={newUser.fullName}
                onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
              />
            </div>
            <div>
              <FieldLabel icon={<Phone className="h-3.5 w-3.5" />}>Telefon</FieldLabel>
              <Input
                className={modalInputClass}
                placeholder="+998 90 123 45 67"
                value={newUser.phone}
                onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
              />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <FieldLabel icon={<Mail className="h-3.5 w-3.5" />} required>
                Elektron pochta
              </FieldLabel>
              <Input
                type="email"
                className={modalInputClass}
                placeholder="email@example.com"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              />
            </div>
            <div>
              <FieldLabel icon={<Lock className="h-3.5 w-3.5" />} required>
                Parol
              </FieldLabel>
              <Input
                type="password"
                className={modalInputClass}
                placeholder="Kamida 8 ta belgi"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              />
            </div>
          </div>
          <MetaGroup>
            <FieldLabel icon={<Shield className="h-3.5 w-3.5" />} required>
              Biriktiriladigan rollar
            </FieldLabel>
            <div className="mt-2 flex flex-wrap gap-3 text-sm">
              {ALL_ROLES.map((role) => (
                <label
                  key={role}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-sand-200 bg-white px-3 py-2 text-xs font-medium text-ink transition hover:border-emeraldHeritage-300"
                >
                  <input
                    type="checkbox"
                    checked={newUser.roles.includes(role)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...newUser.roles, role]
                        : newUser.roles.filter((r) => r !== role);
                      setNewUser({ ...newUser, roles: next });
                    }}
                    className="h-4 w-4 rounded border-sand-300 accent-emeraldHeritage-700"
                  />
                  <span>{ROLE_LABELS_UZ[role]}</span>
                </label>
              ))}
            </div>
          </MetaGroup>
        </div>
      </AdminModal>

      {/* Edit User Modal */}
      <AdminModal
        open={Boolean(editingUser)}
        onOpenChange={(open) => {
          if (!open) setEditingUser(null);
        }}
        icon={<Pencil className="h-5 w-5" />}
        title="Foydalanuvchini tahrirlash"
        className="max-w-2xl"
        onSave={() => {
          if (!editingUser) return;
          updateUserMutation.mutate({ id: editingUser.id, payload: editDraft });
        }}
        isSaving={updateUserMutation.isPending}
      >
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <FieldLabel icon={<User className="h-3.5 w-3.5" />} required>
                F.I.Sh.
              </FieldLabel>
              <Input
                className={modalInputClass}
                value={editDraft.fullName}
                onChange={(e) => setEditDraft({ ...editDraft, fullName: e.target.value })}
              />
            </div>
            <div>
              <FieldLabel icon={<Phone className="h-3.5 w-3.5" />}>Telefon</FieldLabel>
              <Input
                className={modalInputClass}
                value={editDraft.phone}
                onChange={(e) => setEditDraft({ ...editDraft, phone: e.target.value })}
              />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <FieldLabel icon={<Mail className="h-3.5 w-3.5" />} required>
                Elektron pochta
              </FieldLabel>
              <Input
                type="email"
                className={modalInputClass}
                value={editDraft.email}
                onChange={(e) => setEditDraft({ ...editDraft, email: e.target.value })}
              />
            </div>
            <div>
              <FieldLabel>Holat</FieldLabel>
              <select
                value={editDraft.isActive ? 'active' : 'inactive'}
                onChange={(e) =>
                  setEditDraft({ ...editDraft, isActive: e.target.value === 'active' })
                }
                className={modalInputClass}
              >
                <option value="active">Faol</option>
                <option value="inactive">Nofaol</option>
              </select>
            </div>
          </div>
          <MetaGroup>
            <FieldLabel icon={<Shield className="h-3.5 w-3.5" />}>
              Rollar (oddiy foydalanuvchi uchun bo‘sh qoldiring)
            </FieldLabel>
            <div className="mt-2 flex flex-wrap gap-3 text-sm">
              {ALL_ROLES.map((role) => (
                <label
                  key={role}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-sand-200 bg-white px-3 py-2 text-xs font-medium text-ink transition hover:border-emeraldHeritage-300"
                >
                  <input
                    type="checkbox"
                    checked={editDraft.roles.includes(role)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...editDraft.roles, role]
                        : editDraft.roles.filter((r) => r !== role);
                      setEditDraft({ ...editDraft, roles: next });
                    }}
                    className="h-4 w-4 rounded border-sand-300 accent-emeraldHeritage-700"
                  />
                  <span>{ROLE_LABELS_UZ[role]}</span>
                </label>
              ))}
            </div>
          </MetaGroup>
        </div>
      </AdminModal>

      {/* Registered Users Table matching reference */}
      <Card className="overflow-hidden border-sand-300 bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-sand-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-emeraldHeritage-700" />
            <h3 className="font-serif text-2xl font-bold text-emeraldHeritage-800">
              Ro‘yxatdan o‘tgan foydalanuvchilar
            </h3>
          </div>
          <span className="text-sm font-medium text-ink-muted">Jami: {usersList.length} ta</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sand-200 bg-sand-50/70 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              <tr>
                <th className="px-6 py-3.5">F.I.Sh.</th>
                <th className="px-4 py-3.5">Telefon</th>
                <th className="px-4 py-3.5">Rol</th>
                <th className="px-4 py-3.5">Holat</th>
                <th className="px-4 py-3.5">Ro‘yxatdan o‘tgan</th>
                <th className="px-6 py-3.5 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {usersList.map((u) => {
                const isAdmin = u.roles.length > 0;
                const isSelf = currentUser?.id === u.id;
                return (
                  <tr key={u.id} className="transition-colors hover:bg-sand-50/60">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-emeraldHeritage-900">{u.full_name}</div>
                      {!u.email.endsWith('@users.lazgi-avesto.local') && (
                        <div className="text-xs text-ink-subtle">{u.email}</div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-ink-muted">
                      {u.phone || '—'}
                    </td>
                    <td className="px-4 py-4">
                      {isAdmin ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emeraldHeritage-200 bg-emeraldHeritage-50 px-3 py-0.5 text-xs font-semibold text-emeraldHeritage-800">
                          <Shield className="h-3 w-3" />
                          {u.roles.includes('super_admin')
                            ? 'ADMIN'
                            : u.roles.map((r) => ROLE_LABELS_UZ[r] || r).join(', ')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-sand-300 bg-sand-100 px-3 py-0.5 text-xs font-semibold text-ink-muted">
                          USER
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.is_active
                            ? 'bg-emeraldHeritage-50 text-emeraldHeritage-800'
                            : 'bg-sand-200 text-ink-muted'
                        }`}
                      >
                        {u.is_active ? 'Faol' : 'Nofaol'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-ink-muted">
                      {formatShortDate(u.created_at)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emeraldHeritage-200 bg-emeraldHeritage-50/70 px-3 py-1.5 text-xs font-semibold text-emeraldHeritage-800 transition hover:bg-emeraldHeritage-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Tahrirlash
                        </button>
                        <button
                          type="button"
                          disabled={isSelf || deleteMutation.isPending}
                          onClick={() => {
                            if (window.confirm(`${u.full_name} foydalanuvchisini o‘chirmoqchimisiz?`)) {
                              deleteMutation.mutate(u.id);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/70 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          O‘chirish
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {usersList.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-ink-muted">
                    Hozircha ro‘yxatdan o‘tgan foydalanuvchilar yo‘q.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ============================================================================
// 2. SITE SETTINGS & HOMEPAGE BLOCKS (/admin/settings)
// ============================================================================
export function AdminSettingsView() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['public-settings'],
    queryFn: adminService.getPublicSettings,
  });

  const [draft, setDraft] = useState<SiteSettingsMap | null>(null);
  const settings: SiteSettingsMap = draft ?? data?.settings ?? {};

  const saveMutation = useMutation({
    mutationFn: ({
      key,
      value,
    }: {
      key: 'homepage_blocks' | 'contact' | 'hero' | 'management';
      value: Record<string, unknown>;
    }) => adminService.updateSettings(key, value),
    onSuccess: () => {
      toast.success('Muvaffaqiyatli saqlandi');
      setDraft(null);
      void qc.invalidateQueries({ queryKey: ['public-settings'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const blocks = settings.homepage_blocks ?? {};
  const hero = settings.hero ?? {};
  const contact = settings.contact ?? {};
  const members: StaffMember[] = settings.management?.members ?? [];

  const updateMember = (idx: number, patch: Partial<StaffMember>) => {
    const next = members.map((m, i) => (i === idx ? { ...m, ...patch } : m));
    setDraft({ ...settings, management: { members: next } });
  };

  const addMember = (roleType: 'director' | 'staff') => {
    const next: StaffMember[] = [
      ...members,
      {
        id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        roleType,
        fullName: '',
        position_uz: roleType === 'director' ? 'Muzey direktori' : '',
        phone: '',
        email: '',
        workingDays_uz: 'Dushanba – Shanba',
        workingHours: '09:00 – 18:00',
        photoUrl: '',
      },
    ];
    setDraft({ ...settings, management: { members: next } });
  };

  const removeMember = (idx: number) => {
    const next = members.filter((_, i) => i !== idx);
    setDraft({ ...settings, management: { members: next } });
  };

  return (
    <div className="space-y-6">
      <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Sayt sozlamalari</h2>

      {/* Homepage Block Toggles */}
      <Card className="space-y-4 p-6">
        <h3 className="font-serif text-xl font-bold text-emeraldHeritage-800">
          Bosh sahifa bo‘limlari ko‘rinishi
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {(
            [
              ['showHero', 'Asosiy banner'],
              ['showAbout', 'Muzey haqida'],
              ['showLazgi', 'Lazgi merosi'],
              ['showAvesto', 'Avesto merosi'],
              ['showFeaturedArtifacts', 'Tanlangan eksponatlar'],
              ['showExhibitions', 'Ko‘rgazmalar'],
              ['showLatestJournal', 'So‘nggi jurnal'],
              ['showFeaturedTours', 'Turistik paketlar'],
              ['showGallery', 'Foto galereya'],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={blocks[k] !== false}
                onChange={(e) =>
                  setDraft({
                    ...settings,
                    homepage_blocks: { ...blocks, [k]: e.target.checked },
                  })
                }
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <Button
          onClick={() =>
            saveMutation.mutate({
              key: 'homepage_blocks',
              value: (settings.homepage_blocks ?? {}) as Record<string, unknown>,
            })
          }
        >
          Bosh sahifa tuzilmasini saqlash
        </Button>
      </Card>

      {/* Hero Settings */}
      <Card className="space-y-4 p-6">
        <h3 className="font-serif text-xl font-bold text-emeraldHeritage-800">Asosiy banner matni</h3>
        <div className="grid gap-4 md:grid-cols-3">
          <Input
            placeholder="Banner sarlavhasi (UZ)"
            value={hero.title_uz || ''}
            onChange={(e) => setDraft({ ...settings, hero: { ...hero, title_uz: e.target.value } })}
          />
          <Input
            placeholder="Banner sarlavhasi (RU)"
            value={hero.title_ru || ''}
            onChange={(e) => setDraft({ ...settings, hero: { ...hero, title_ru: e.target.value } })}
          />
          <Input
            placeholder="Banner sarlavhasi (EN)"
            value={hero.title_en || ''}
            onChange={(e) => setDraft({ ...settings, hero: { ...hero, title_en: e.target.value } })}
          />
          <Input
            placeholder="Taglavha (UZ)"
            value={hero.subtitle_uz || ''}
            onChange={(e) =>
              setDraft({ ...settings, hero: { ...hero, subtitle_uz: e.target.value } })
            }
          />
          <Input
            placeholder="Taglavha (RU)"
            value={hero.subtitle_ru || ''}
            onChange={(e) =>
              setDraft({ ...settings, hero: { ...hero, subtitle_ru: e.target.value } })
            }
          />
          <Input
            placeholder="Taglavha (EN)"
            value={hero.subtitle_en || ''}
            onChange={(e) =>
              setDraft({ ...settings, hero: { ...hero, subtitle_en: e.target.value } })
            }
          />
        </div>
        <FileUploader
          bucket="museum-media"
          accept="image/*"
          label="Yangi banner fon rasmini yuklash"
          onUploaded={(url) => setDraft({ ...settings, hero: { ...hero, cover_image: url } })}
        />
        <Button
          onClick={() =>
            saveMutation.mutate({
              key: 'hero',
              value: (settings.hero ?? {}) as Record<string, unknown>,
            })
          }
        >
          Banner sozlamalarini saqlash
        </Button>
      </Card>

      {/* Official Contact Settings */}
      <Card className="space-y-4 p-6">
        <h3 className="font-serif text-xl font-bold text-emeraldHeritage-800">
          Aloqa va ish vaqti
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            placeholder="Telefon"
            value={contact.phone || ''}
            onChange={(e) =>
              setDraft({ ...settings, contact: { ...contact, phone: e.target.value } })
            }
          />
          <Input
            placeholder="Rasmiy elektron pochta"
            value={contact.email || ''}
            onChange={(e) =>
              setDraft({ ...settings, contact: { ...contact, email: e.target.value } })
            }
          />
          <Input
            placeholder="Manzil (UZ)"
            value={contact.address_uz || ''}
            onChange={(e) =>
              setDraft({ ...settings, contact: { ...contact, address_uz: e.target.value } })
            }
          />
          <Input
            placeholder="Ish vaqti (UZ)"
            value={contact.working_hours_uz || ''}
            onChange={(e) =>
              setDraft({ ...settings, contact: { ...contact, working_hours_uz: e.target.value } })
            }
          />
          <Input
            placeholder="Telegram Admin (masalan: t.me/username)"
            value={contact.social_telegram || ''}
            onChange={(e) =>
              setDraft({ ...settings, contact: { ...contact, social_telegram: e.target.value } })
            }
          />
          <Input
            placeholder="Telegram Bot (masalan: @bot_username)"
            value={contact.telegram_bot || ''}
            onChange={(e) =>
              setDraft({ ...settings, contact: { ...contact, telegram_bot: e.target.value } })
            }
          />
        </div>
        <Button
          onClick={() =>
            saveMutation.mutate({
              key: 'contact',
              value: (settings.contact ?? {}) as Record<string, unknown>,
            })
          }
        >
          Aloqa ma’lumotlarini saqlash
        </Button>
      </Card>

      {/* Management (Director & Staff) Settings */}
      <Card className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-xl font-bold text-emeraldHeritage-800">
            Boshqaruv (Direktor va xodimlar)
          </h3>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => addMember('director')}>
              <Plus className="h-3.5 w-3.5" /> Direktor qo‘shish
            </Button>
            <Button variant="outline" size="sm" onClick={() => addMember('staff')}>
              <Plus className="h-3.5 w-3.5" /> Xodim qo‘shish
            </Button>
          </div>
        </div>

        {members.length === 0 ? (
          <p className="text-sm text-ink-muted">
            Hozircha direktor yoki xodim qo‘shilmagan. Yuqoridagi tugmalar orqali ma’lumotlarni
            kiriting.
          </p>
        ) : (
          <div className="space-y-4">
            {members.map((member, idx) => (
              <div
                key={member.id}
                className="space-y-3 rounded-xl border border-sand-300 bg-sand-50/60 p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <select
                    value={member.roleType}
                    onChange={(e) =>
                      updateMember(idx, {
                        roleType: e.target.value as 'director' | 'staff',
                      })
                    }
                    className="rounded-lg border border-sand-300 bg-white px-3 py-1.5 text-sm font-medium text-emeraldHeritage-900"
                  >
                    <option value="director">Direktor</option>
                    <option value="staff">Xodim</option>
                  </select>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removeMember(idx)}
                    className="text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> O‘chirish
                  </Button>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <Input
                    placeholder="F.I.Sh."
                    value={member.fullName}
                    onChange={(e) => updateMember(idx, { fullName: e.target.value })}
                  />
                  <Input
                    placeholder="Lavozimi (UZ)"
                    value={member.position_uz || ''}
                    onChange={(e) => updateMember(idx, { position_uz: e.target.value })}
                  />
                  <Input
                    placeholder="Telefon raqami"
                    value={member.phone || ''}
                    onChange={(e) => updateMember(idx, { phone: e.target.value })}
                  />
                  <Input
                    placeholder="Email (ixtiyoriy)"
                    value={member.email || ''}
                    onChange={(e) => updateMember(idx, { email: e.target.value })}
                  />
                  <Input
                    placeholder="Ish kunlari (masalan: Dushanba – Shanba)"
                    value={member.workingDays_uz || ''}
                    onChange={(e) => updateMember(idx, { workingDays_uz: e.target.value })}
                  />
                  <Input
                    placeholder="Ish vaqti (masalan: 09:00 – 18:00)"
                    value={member.workingHours || ''}
                    onChange={(e) => updateMember(idx, { workingHours: e.target.value })}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        <Button
          onClick={() =>
            saveMutation.mutate({
              key: 'management',
              value: { members } as Record<string, unknown>,
            })
          }
        >
          Boshqaruv ma’lumotlarini saqlash
        </Button>
      </Card>
    </div>
  );
}

// ============================================================================
// 3. AUDIT ACTIVITY LOGS (/admin/activity-logs)
// ============================================================================
export function AdminActivityLogsView() {
  const { data } = useQuery({
    queryKey: ['admin-activity-logs'],
    queryFn: () => adminService.getActivityLogs(100),
  });

  return (
    <div className="space-y-6">
      <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Faoliyat audit jurnali</h2>
      <Card className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
            <tr>
              <th className="py-2.5 pr-4">Vaqt</th>
              <th className="py-2.5 pr-4">Amal</th>
              <th className="py-2.5 pr-4">Obyekt</th>
              <th className="py-2.5 pr-4">Bajaruvchi</th>
              <th className="py-2.5">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((log) => (
              <tr key={log.id}>
                <td className="py-2.5 pr-4 text-xs text-ink-subtle">
                  {formatLocalizedDate(log.created_at, 'uz')}
                </td>
                <td className="py-2.5 pr-4 font-mono text-xs font-semibold text-emeraldHeritage-800">
                  {log.action}
                </td>
                <td className="py-2.5 pr-4 text-ink-muted">
                  {log.entity_type} {log.entity_id ? `(${log.entity_id.slice(0, 8)})` : ''}
                </td>
                <td className="py-2.5 pr-4 text-ink-muted">
                  {log.actor_name || log.actor_email || 'Tizim'}
                </td>
                <td className="py-2.5 font-mono text-xs text-ink-subtle">
                  {log.ip_address || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
