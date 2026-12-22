import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { query, withDbContext } from '../../db/pool.js';
import { requireAuth, requireRoles } from '../../middleware/auth.js';
import { publicSubmitLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';
import { ALL_ROLES, UserRole } from '../../types/auth.js';
import { logActivity } from '../../utils/audit.js';
import { badRequest, notFound } from '../../utils/errors.js';
import { dispatchNotification } from '../../utils/notifications.js';

export const adminRouter = Router();

const createUserSchema = z.object({
  fullName: z.string().min(2).max(200),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  phone: z.string().max(50).optional().default(''),
  roles: z.array(z.enum(ALL_ROLES as [UserRole, ...UserRole[]])).min(1),
});

const updateRolesSchema = z.object({
  roles: z.array(z.enum(ALL_ROLES as [UserRole, ...UserRole[]])).min(1),
});

const updateStatusSchema = z.object({
  isActive: z.boolean(),
});

const contactInquirySchema = z.object({
  fullName: z.string().trim().max(200).optional().default(''),
  phone: z.string().trim().max(50).optional().default(''),
  message: z.string().trim().min(5).max(2000),
});

// Public contact inquiry submission (rate-limited, logged to activity_logs + optional Telegram alert)
adminRouter.post(
  '/contact-inquiries',
  publicSubmitLimiter,
  validateBody(contactInquirySchema),
  async (req, res, next) => {
    try {
      const { fullName, phone, message } = req.body as z.infer<typeof contactInquirySchema>;
      await logActivity({
        userId: null,
        action: 'PUBLIC_CONTACT_INQUIRY',
        entityType: 'contact_inquiry',
        details: { fullName, phone, message },
        ipAddress: req.ip,
      });
      await dispatchNotification({
        type: 'inquiry_created_admin',
        subject: 'Yangi murojaat (Lazgi & Avesto Museum)',
        message: `F.I.O: ${fullName || '-'}\nTelefon: ${phone || '-'}\n\n${message}`,
      });
      res.status(201).json({ received: true });
    } catch (err) {
      next(err);
    }
  }
);

// Public site settings (hero, homepage block toggles, contact details)
adminRouter.get('/settings/public', async (_req, res, next) => {
  try {
    const result = await query<{ key: string; value: unknown }>(
      `SELECT key, value FROM site_settings WHERE key IN ('homepage_blocks', 'contact', 'hero', 'management')`
    );
    const settings: Record<string, unknown> = {};
    for (const row of result.rows) {
      settings[row.key] = row.value;
    }
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

adminRouter.put(
  '/settings/:key',
  requireAuth,
  requireRoles('super_admin', 'museum_admin'),
  async (req, res, next) => {
    try {
      const allowedKeys = ['homepage_blocks', 'contact', 'hero', 'management'];
      if (!allowedKeys.includes(req.params.key)) {
        return next(badRequest('Invalid settings key'));
      }
      const value = req.body?.value;
      if (typeof value !== 'object' || value === null) {
        return next(badRequest('Settings value must be a JSON object'));
      }
      const upserted = await query(
        `INSERT INTO site_settings (key, value, updated_by, updated_at)
         VALUES ($1, $2::jsonb, $3, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = NOW()
         RETURNING *`,
        [req.params.key, JSON.stringify(value), req.user!.id]
      );
      await logActivity({
        userId: req.user!.id,
        action: 'UPDATE_SITE_SETTINGS',
        entityType: 'site_settings',
        entityId: req.params.key,
        ipAddress: req.ip,
      });
      res.json({ item: upserted.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

// Real Dashboard Statistics (No demo/fake stats — directly queried from PostgreSQL)
adminRouter.get(
  '/dashboard',
  requireAuth,
  requireRoles('super_admin', 'museum_admin', 'journal_editor', 'tourism_manager', 'content_editor'),
  async (req, res, next) => {
    try {
      const stats = await withDbContext(
        { userId: req.user!.id, roles: req.user!.roles },
        async (client) => {
          const [
            artifactsRes,
            exhibitionsRes,
            issuesRes,
            articlesRes,
            submissionsRes,
            packagesRes,
            bookingsRes,
            monthlyBookingsRes,
            recentLogsRes,
          ] = await Promise.all([
            client.query<{ total: string; published: string }>(
              `SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE status = 'published') AS published FROM artifacts`
            ),
            client.query<{ total: string; ongoing: string }>(
              `SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE exhibition_state = 'ongoing' AND status = 'published') AS ongoing FROM exhibitions`
            ),
            client.query<{ total: string; published: string }>(
              `SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE status = 'published') AS published FROM journal_issues`
            ),
            client.query<{ total: string; published: string }>(
              `SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE status = 'published') AS published FROM articles`
            ),
            client.query<{ total: string; pending: string }>(
              `SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE status IN ('pending', 'under_review')) AS pending FROM article_submissions`
            ),
            client.query<{ total: string; published: string }>(
              `SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE status = 'published') AS published FROM tour_packages`
            ),
            client.query<{
              total: string;
              pending: string;
              confirmed: string;
              cancelled: string;
              completed: string;
            }>(
              `SELECT
                COUNT(*) AS total,
                COUNT(*) FILTER (WHERE status = 'pending') AS pending,
                COUNT(*) FILTER (WHERE status = 'confirmed') AS confirmed,
                COUNT(*) FILTER (WHERE status = 'cancelled') AS cancelled,
                COUNT(*) FILTER (WHERE status = 'completed') AS completed
               FROM tour_bookings`
            ),
            client.query<{ month: string; total: string; confirmed: string; cancelled: string }>(
              `SELECT
                TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month,
                COUNT(*) AS total,
                COUNT(*) FILTER (WHERE status = 'confirmed') AS confirmed,
                COUNT(*) FILTER (WHERE status = 'cancelled') AS cancelled
               FROM tour_bookings
               WHERE created_at >= DATE_TRUNC('month', NOW()) - INTERVAL '11 months'
               GROUP BY 1
               ORDER BY 1 ASC`
            ),
            client.query(
              `SELECT l.id, l.action, l.entity_type, l.entity_id, l.details, l.created_at,
                      p.full_name AS actor_name, p.email AS actor_email
               FROM activity_logs l
               LEFT JOIN profiles p ON p.id = l.user_id
               ORDER BY l.created_at DESC
               LIMIT 15`
            ),
          ]);

          return {
            counts: {
              artifactsTotal: Number(artifactsRes.rows[0].total),
              artifactsPublished: Number(artifactsRes.rows[0].published),
              exhibitionsTotal: Number(exhibitionsRes.rows[0].total),
              exhibitionsOngoing: Number(exhibitionsRes.rows[0].ongoing),
              issuesTotal: Number(issuesRes.rows[0].total),
              issuesPublished: Number(issuesRes.rows[0].published),
              articlesTotal: Number(articlesRes.rows[0].total),
              articlesPublished: Number(articlesRes.rows[0].published),
              submissionsTotal: Number(submissionsRes.rows[0].total),
              submissionsPending: Number(submissionsRes.rows[0].pending),
              packagesTotal: Number(packagesRes.rows[0].total),
              packagesPublished: Number(packagesRes.rows[0].published),
              bookingsTotal: Number(bookingsRes.rows[0].total),
              bookingsPending: Number(bookingsRes.rows[0].pending),
              bookingsConfirmed: Number(bookingsRes.rows[0].confirmed),
              bookingsCancelled: Number(bookingsRes.rows[0].cancelled),
              bookingsCompleted: Number(bookingsRes.rows[0].completed),
            },
            monthlyBookings: monthlyBookingsRes.rows.map((r) => ({
              month: r.month,
              total: Number(r.total),
              confirmed: Number(r.confirmed),
              cancelled: Number(r.cancelled),
            })),
            recentActivity: recentLogsRes.rows,
          };
        }
      );

      res.json(stats);
    } catch (err) {
      next(err);
    }
  }
);

// Users & Role Management (Super Admin only)
adminRouter.get('/users', requireAuth, requireRoles('super_admin'), async (_req, res, next) => {
  try {
    const result = await query(
      `SELECT p.id, p.full_name, p.email, p.phone, p.avatar_url, p.is_active, p.created_at,
              COALESCE(
                (SELECT array_agg(ur.role ORDER BY ur.role) FROM user_roles ur WHERE ur.user_id = p.id),
                ARRAY[]::varchar[]
              ) AS roles
       FROM profiles p
       ORDER BY p.created_at DESC`
    );
    res.json({ items: result.rows });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/users',
  requireAuth,
  requireRoles('super_admin'),
  validateBody(createUserSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof createUserSchema>;
      const passwordHash = await bcrypt.hash(d.password, 12);

      const user = await withDbContext(
        { userId: req.user!.id, roles: req.user!.roles },
        async (client) => {
          const ins = await client.query<{
            id: string;
            full_name: string;
            email: string;
            phone: string | null;
            is_active: boolean;
            created_at: string;
          }>(
            `INSERT INTO profiles (full_name, email, password_hash, phone)
             VALUES ($1,$2,$3,$4)
             RETURNING id, full_name, email, phone, is_active, created_at`,
            [d.fullName.trim(), d.email.trim().toLowerCase(), passwordHash, d.phone || null]
          );
          const created = ins.rows[0];
          for (const role of d.roles) {
            await client.query('INSERT INTO user_roles (user_id, role) VALUES ($1,$2)', [
              created.id,
              role,
            ]);
          }
          await logActivity(
            {
              userId: req.user!.id,
              action: 'CREATE_USER',
              entityType: 'profile',
              entityId: created.id,
              details: { email: created.email, roles: d.roles },
              ipAddress: req.ip,
            },
            client
          );
          return { ...created, roles: d.roles };
        }
      );

      res.status(201).json({ item: user });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.put(
  '/users/:id/roles',
  requireAuth,
  requireRoles('super_admin'),
  validateBody(updateRolesSchema),
  async (req, res, next) => {
    try {
      const { roles } = req.body as z.infer<typeof updateRolesSchema>;
      await withDbContext(
        { userId: req.user!.id, roles: req.user!.roles },
        async (client) => {
          const exists = await client.query('SELECT id FROM profiles WHERE id = $1', [
            req.params.id,
          ]);
          if (!exists.rows[0]) throw notFound('User not found');

          await client.query('DELETE FROM user_roles WHERE user_id = $1', [req.params.id]);
          for (const role of roles) {
            await client.query('INSERT INTO user_roles (user_id, role) VALUES ($1,$2)', [
              req.params.id,
              role,
            ]);
          }
          await logActivity(
            {
              userId: req.user!.id,
              action: 'UPDATE_USER_ROLES',
              entityType: 'profile',
              entityId: req.params.id,
              details: { roles },
              ipAddress: req.ip,
            },
            client
          );
        }
      );
      res.json({ updated: true, roles });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.patch(
  '/users/:id/status',
  requireAuth,
  requireRoles('super_admin'),
  validateBody(updateStatusSchema),
  async (req, res, next) => {
    try {
      if (req.params.id === req.user!.id && !req.body.isActive) {
        return next(badRequest('You cannot deactivate your own active account'));
      }
      const upd = await query(
        'UPDATE profiles SET is_active = $1 WHERE id = $2 RETURNING id, is_active',
        [req.body.isActive, req.params.id]
      );
      if (!upd.rows[0]) return next(notFound('User not found'));
      await logActivity({
        userId: req.user!.id,
        action: 'UPDATE_USER_STATUS',
        entityType: 'profile',
        entityId: req.params.id,
        details: { isActive: req.body.isActive },
        ipAddress: req.ip,
      });
      res.json({ item: upd.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

// Activity Audit Logs
adminRouter.get(
  '/activity-logs',
  requireAuth,
  requireRoles('super_admin', 'museum_admin', 'journal_editor', 'tourism_manager'),
  async (req, res, next) => {
    try {
      const limit = Math.min(200, Math.max(10, Number(req.query.limit || 50)));
      const result = await query(
        `SELECT l.*, p.full_name AS actor_name, p.email AS actor_email
         FROM activity_logs l
         LEFT JOIN profiles p ON p.id = l.user_id
         ORDER BY l.created_at DESC
         LIMIT $1`,
        [limit]
      );
      res.json({ items: result.rows });
    } catch (err) {
      next(err);
    }
  }
);
