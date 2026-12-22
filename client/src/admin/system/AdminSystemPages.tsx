import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Lock, Mail, Plus, Shield, Trash2, User, Users } from 'lucide-react';
import { adminService, SiteSettingsMap, StaffMember } from '@/services/adminService';
import { UserRole } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AdminModal } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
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

// ============================================================================
// 1. USERS & ROLES (/admin/users — Super Admin Only)
// ============================================================================
export function AdminUsersView() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-users'],
    queryFn: adminService.getUsers,
  });

  const [showNew, setShowNew] = useState(false);
  const [newUser, setNewUser] = useState({
    fullName: '',
    email: '',
    password: '',
    roles: ['content_editor'] as UserRole[],
  });

  const createMutation = useMutation({
    mutationFn: adminService.createUser,
    onSuccess: () => {
      toast.success('Muvaffaqiyatli saqlandi');
      setShowNew(false);
      setNewUser({ fullName: '', email: '', password: '', roles: ['content_editor'] });
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateRolesMutation = useMutation({
    mutationFn: ({ id, roles }: { id: string; roles: UserRole[] }) =>
      adminService.updateUserRole(id, roles),
    onSuccess: () => {
      toast.success('Muvaffaqiyatli tahrirlandi');
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminService.updateUserStatus(id, isActive),
    onSuccess: () => {
      toast.success('Muvaffaqiyatli tahrirlandi');
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">
          Foydalanuvchilar va rollar boshqaruvi
        </h2>
        <Button variant="gold" onClick={() => setShowNew((v) => !v)}>
          <Plus className="h-4 w-4" /> Yangi foydalanuvchi
        </Button>
      </div>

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

      <Card className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
            <tr>
              <th className="py-2.5 pr-4">Foydalanuvchi</th>
              <th className="py-2.5 pr-4">Biriktirilgan rollar</th>
              <th className="py-2.5 text-right">Holat</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((u) => (
              <tr key={u.id}>
                <td className="py-3 pr-4">
                  <div className="font-medium">{u.full_name}</div>
                  <div className="text-xs text-ink-muted">{u.email}</div>
                </td>
                <td className="py-3 pr-4">
                  <div className="flex flex-wrap gap-2">
                    {ALL_ROLES.map((role) => {
                      const active = u.roles.includes(role);
                      return (
                        <button
                          key={role}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? u.roles.filter((r) => r !== role)
                              : [...u.roles, role];
                            if (!next.length) {
                              toast.error('Foydalanuvchida kamida bitta rol bo‘lishi kerak');
                              return;
                            }
                            updateRolesMutation.mutate({ id: u.id, roles: next });
                          }}
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            active
                              ? 'border-emeraldHeritage-700 bg-emeraldHeritage-700 text-goldAccent-300'
                              : 'border-sand-300 bg-sand-50 text-ink-muted'
                          }`}
                        >
                          {ROLE_LABELS_UZ[role]}
                        </button>
                      );
                    })}
                  </div>
                </td>
                <td className="py-3 text-right">
                  <Button
                    variant={u.is_active ? 'outline' : 'secondary'}
                    size="sm"
                    onClick={() =>
                      toggleStatusMutation.mutate({ id: u.id, isActive: !u.is_active })
                    }
                  >
                    {u.is_active ? 'Faol' : 'Nofaol'}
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
