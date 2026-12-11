import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { adminService, SiteSettingsMap } from '@/services/adminService';
import { UserRole } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { FileUploader } from '@/components/common/FileUploader';
import { formatLocalizedDate } from '@/lib/utils';

const ALL_ROLES: UserRole[] = [
  'super_admin',
  'museum_admin',
  'journal_editor',
  'tourism_manager',
  'content_editor',
];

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
      toast.success('User created');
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
      toast.success('Roles updated');
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminService.updateUserStatus(id, isActive),
    onSuccess: () => {
      toast.success('Account status updated');
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">
          Users &amp; Role-Based Access Control
        </h2>
        <Button variant="gold" onClick={() => setShowNew((v) => !v)}>
          <Plus className="h-4 w-4" /> New User
        </Button>
      </div>

      {showNew && (
        <Card className="space-y-4 p-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Input
              placeholder="Full Name"
              value={newUser.fullName}
              onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
            />
            <Input
              type="email"
              placeholder="Email"
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            />
            <Input
              type="password"
              placeholder="Password (min 8 chars)"
              value={newUser.password}
              onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
            />
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            {ALL_ROLES.map((role) => (
              <label key={role} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={newUser.roles.includes(role)}
                  onChange={(e) => {
                    const next = e.target.checked
                      ? [...newUser.roles, role]
                      : newUser.roles.filter((r) => r !== role);
                    setNewUser({ ...newUser, roles: next });
                  }}
                />
                <span>{role}</span>
              </label>
            ))}
          </div>
          <Button
            onClick={() => createMutation.mutate(newUser)}
            disabled={createMutation.isPending || newUser.roles.length === 0}
          >
            Create Account
          </Button>
        </Card>
      )}

      <Card className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
            <tr>
              <th className="py-2.5 pr-4">User</th>
              <th className="py-2.5 pr-4">Assigned Roles</th>
              <th className="py-2.5 text-right">Status</th>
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
                              toast.error('User must have at least one role');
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
                          {role}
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
                    {u.is_active ? 'Active' : 'Inactive'}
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
      key: 'homepage_blocks' | 'contact' | 'hero';
      value: Record<string, unknown>;
    }) => adminService.updateSettings(key, value),
    onSuccess: () => {
      toast.success('Settings saved');
      setDraft(null);
      void qc.invalidateQueries({ queryKey: ['public-settings'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const blocks = settings.homepage_blocks ?? {};
  const hero = settings.hero ?? {};
  const contact = settings.contact ?? {};

  return (
    <div className="space-y-6">
      <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Site Settings</h2>

      {/* Homepage Block Toggles */}
      <Card className="space-y-4 p-6">
        <h3 className="font-serif text-xl font-bold text-emeraldHeritage-800">
          Homepage Sections Visibility
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {(
            [
              ['showHero', 'Hero Banner'],
              ['showAbout', 'About Museum'],
              ['showLazgi', 'Lazgi Heritage'],
              ['showAvesto', 'Avesto Heritage'],
              ['showFeaturedArtifacts', 'Featured Artifacts'],
              ['showExhibitions', 'Exhibitions'],
              ['showLatestJournal', 'Latest Journal'],
              ['showFeaturedTours', 'Tour Packages'],
              ['showGallery', 'Photo Gallery'],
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
          Save Homepage Layout
        </Button>
      </Card>

      {/* Hero Settings */}
      <Card className="space-y-4 p-6">
        <h3 className="font-serif text-xl font-bold text-emeraldHeritage-800">Hero Content</h3>
        <div className="grid gap-4 md:grid-cols-3">
          <Input
            placeholder="Hero Title (UZ)"
            value={hero.title_uz || ''}
            onChange={(e) => setDraft({ ...settings, hero: { ...hero, title_uz: e.target.value } })}
          />
          <Input
            placeholder="Hero Title (RU)"
            value={hero.title_ru || ''}
            onChange={(e) => setDraft({ ...settings, hero: { ...hero, title_ru: e.target.value } })}
          />
          <Input
            placeholder="Hero Title (EN)"
            value={hero.title_en || ''}
            onChange={(e) => setDraft({ ...settings, hero: { ...hero, title_en: e.target.value } })}
          />
          <Input
            placeholder="Subtitle (UZ)"
            value={hero.subtitle_uz || ''}
            onChange={(e) =>
              setDraft({ ...settings, hero: { ...hero, subtitle_uz: e.target.value } })
            }
          />
          <Input
            placeholder="Subtitle (RU)"
            value={hero.subtitle_ru || ''}
            onChange={(e) =>
              setDraft({ ...settings, hero: { ...hero, subtitle_ru: e.target.value } })
            }
          />
          <Input
            placeholder="Subtitle (EN)"
            value={hero.subtitle_en || ''}
            onChange={(e) =>
              setDraft({ ...settings, hero: { ...hero, subtitle_en: e.target.value } })
            }
          />
        </div>
        <FileUploader
          bucket="museum-media"
          accept="image/*"
          label="Upload New Hero Background"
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
          Save Hero Settings
        </Button>
      </Card>

      {/* Official Contact Settings */}
      <Card className="space-y-4 p-6">
        <h3 className="font-serif text-xl font-bold text-emeraldHeritage-800">
          Contact &amp; Working Hours
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            placeholder="Phone"
            value={contact.phone || ''}
            onChange={(e) =>
              setDraft({ ...settings, contact: { ...contact, phone: e.target.value } })
            }
          />
          <Input
            placeholder="Official Email"
            value={contact.email || ''}
            onChange={(e) =>
              setDraft({ ...settings, contact: { ...contact, email: e.target.value } })
            }
          />
          <Input
            placeholder="Address (UZ)"
            value={contact.address_uz || ''}
            onChange={(e) =>
              setDraft({ ...settings, contact: { ...contact, address_uz: e.target.value } })
            }
          />
          <Input
            placeholder="Working Hours (UZ)"
            value={contact.working_hours_uz || ''}
            onChange={(e) =>
              setDraft({ ...settings, contact: { ...contact, working_hours_uz: e.target.value } })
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
          Save Contact Info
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
      <h2 className="font-serif text-3xl font-bold text-emeraldHeritage-800">Activity Audit Logs</h2>
      <Card className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand-200 text-xs uppercase text-ink-subtle">
            <tr>
              <th className="py-2.5 pr-4">Timestamp</th>
              <th className="py-2.5 pr-4">Action</th>
              <th className="py-2.5 pr-4">Entity</th>
              <th className="py-2.5 pr-4">Actor</th>
              <th className="py-2.5">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {data?.items.map((log) => (
              <tr key={log.id}>
                <td className="py-2.5 pr-4 text-xs text-ink-subtle">
                  {formatLocalizedDate(log.created_at, 'en')}
                </td>
                <td className="py-2.5 pr-4 font-mono text-xs font-semibold text-emeraldHeritage-800">
                  {log.action}
                </td>
                <td className="py-2.5 pr-4 text-ink-muted">
                  {log.entity_type} {log.entity_id ? `(${log.entity_id.slice(0, 8)})` : ''}
                </td>
                <td className="py-2.5 pr-4 text-ink-muted">
                  {log.actor_name || log.actor_email || 'System'}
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
