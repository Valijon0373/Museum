import { Router } from 'express';
import { z } from 'zod';
import { query, withDbContext } from '../../db/pool.js';
import { optionalAuth, requireAuth, requireRoles } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { logActivity } from '../../utils/audit.js';
import { slugify } from '../../utils/codes.js';
import { notFound } from '../../utils/errors.js';

export const museumRouter = Router();

const canManageMuseum = (roles?: string[]) =>
  !!roles?.some((r) => ['super_admin', 'museum_admin', 'content_editor'].includes(r));

// --- SCHEMAS ---
const museumPageSchema = z.object({
  slug: z.string().min(2).max(160).optional(),
  title_uz: z.string().min(2).max(300),
  title_ru: z.string().max(300).default(''),
  title_en: z.string().max(300).default(''),
  content_uz: z.string().default(''),
  content_ru: z.string().default(''),
  content_en: z.string().default(''),
  seo_title_uz: z.string().max(300).optional().nullable(),
  seo_title_ru: z.string().max(300).optional().nullable(),
  seo_title_en: z.string().max(300).optional().nullable(),
  seo_description_uz: z.string().optional().nullable(),
  seo_description_ru: z.string().optional().nullable(),
  seo_description_en: z.string().optional().nullable(),
  cover_image: z.string().optional().nullable(),
  is_demo: z.boolean().default(false),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
});

const categorySchema = z.object({
  name_uz: z.string().min(2).max(180),
  name_ru: z.string().max(180).default(''),
  name_en: z.string().max(180).default(''),
  slug: z.string().min(2).max(160).optional(),
});

const artifactSchema = z.object({
  category_id: z.string().uuid().optional().nullable(),
  slug: z.string().min(2).max(180).optional(),
  title_uz: z.string().min(2).max(300),
  title_ru: z.string().max(300).default(''),
  title_en: z.string().max(300).default(''),
  short_description_uz: z.string().default(''),
  short_description_ru: z.string().default(''),
  short_description_en: z.string().default(''),
  description_uz: z.string().default(''),
  description_ru: z.string().default(''),
  description_en: z.string().default(''),
  historical_period: z.string().max(180).default(''),
  origin: z.string().max(240).default(''),
  material: z.string().max(180).default(''),
  cover_image: z.string().optional().nullable(),
  video_url: z.string().optional().nullable(),
  is_featured: z.boolean().default(false),
  is_demo: z.boolean().default(false),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  media: z
    .array(
      z.object({
        media_url: z.string().min(1),
        media_type: z.enum(['image', 'video']).default('image'),
        alt_uz: z.string().default(''),
        alt_ru: z.string().default(''),
        alt_en: z.string().default(''),
        sort_order: z.number().int().default(0),
      })
    )
    .optional(),
});

const exhibitionSchema = z.object({
  slug: z.string().min(2).max(180).optional(),
  title_uz: z.string().min(2).max(300),
  title_ru: z.string().max(300).default(''),
  title_en: z.string().max(300).default(''),
  description_uz: z.string().default(''),
  description_ru: z.string().default(''),
  description_en: z.string().default(''),
  start_date: z.string().optional().nullable(),
  end_date: z.string().optional().nullable(),
  location: z.string().max(255).default(''),
  cover_image: z.string().optional().nullable(),
  gallery_urls: z.array(z.string()).default([]),
  exhibition_state: z.enum(['planned', 'ongoing', 'completed']).default('planned'),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  is_demo: z.boolean().default(false),
});

// ============================================================================
// PAGES
// ============================================================================
museumRouter.get('/pages', optionalAuth, async (req, res, next) => {
  try {
    const includeAll = req.query.all === 'true' && canManageMuseum(req.user?.roles);
    const result = await withDbContext(
      { userId: req.user?.id, roles: req.user?.roles },
      (client) =>
        client.query(
          `SELECT * FROM museum_pages ${includeAll ? '' : "WHERE status = 'published'"} ORDER BY created_at ASC`
        )
    );
    res.json({ items: result.rows });
  } catch (err) {
    next(err);
  }
});

museumRouter.get('/pages/:slug', optionalAuth, async (req, res, next) => {
  try {
    const includeAll = canManageMuseum(req.user?.roles);
    const result = await withDbContext(
      { userId: req.user?.id, roles: req.user?.roles },
      (client) =>
        client.query(
          `SELECT * FROM museum_pages WHERE slug = $1 ${includeAll ? '' : "AND status = 'published'"}`,
          [req.params.slug]
        )
    );
    if (!result.rows[0]) return next(notFound('Museum page not found'));
    res.json({ item: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

museumRouter.post(
  '/pages',
  requireAuth,
  requireRoles('super_admin', 'museum_admin', 'content_editor'),
  validateBody(museumPageSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof museumPageSchema>;
      const slug = d.slug ? slugify(d.slug) : slugify(d.title_uz);
      const inserted = await query(
        `INSERT INTO museum_pages (
          slug, title_uz, title_ru, title_en, content_uz, content_ru, content_en,
          seo_title_uz, seo_title_ru, seo_title_en,
          seo_description_uz, seo_description_ru, seo_description_en,
          cover_image, is_demo, status, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
        RETURNING *`,
        [
          slug,
          d.title_uz,
          d.title_ru,
          d.title_en,
          d.content_uz,
          d.content_ru,
          d.content_en,
          d.seo_title_uz ?? null,
          d.seo_title_ru ?? null,
          d.seo_title_en ?? null,
          d.seo_description_uz ?? null,
          d.seo_description_ru ?? null,
          d.seo_description_en ?? null,
          d.cover_image ?? null,
          d.is_demo,
          d.status,
          req.user!.id,
        ]
      );
      await logActivity({
        userId: req.user!.id,
        action: 'CREATE_MUSEUM_PAGE',
        entityType: 'museum_page',
        entityId: inserted.rows[0].id,
        details: { slug },
        ipAddress: req.ip,
      });
      res.status(201).json({ item: inserted.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

museumRouter.put(
  '/pages/:id',
  requireAuth,
  requireRoles('super_admin', 'museum_admin', 'content_editor'),
  validateBody(museumPageSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof museumPageSchema>;
      const updated = await query(
        `UPDATE museum_pages SET
          slug = COALESCE($1, slug),
          title_uz = $2, title_ru = $3, title_en = $4,
          content_uz = $5, content_ru = $6, content_en = $7,
          seo_title_uz = $8, seo_title_ru = $9, seo_title_en = $10,
          seo_description_uz = $11, seo_description_ru = $12, seo_description_en = $13,
          cover_image = $14, is_demo = $15, status = $16
         WHERE id = $17 RETURNING *`,
        [
          d.slug ? slugify(d.slug) : null,
          d.title_uz,
          d.title_ru,
          d.title_en,
          d.content_uz,
          d.content_ru,
          d.content_en,
          d.seo_title_uz ?? null,
          d.seo_title_ru ?? null,
          d.seo_title_en ?? null,
          d.seo_description_uz ?? null,
          d.seo_description_ru ?? null,
          d.seo_description_en ?? null,
          d.cover_image ?? null,
          d.is_demo,
          d.status,
          req.params.id,
        ]
      );
      if (!updated.rows[0]) return next(notFound('Museum page not found'));
      await logActivity({
        userId: req.user!.id,
        action: 'UPDATE_MUSEUM_PAGE',
        entityType: 'museum_page',
        entityId: req.params.id,
        ipAddress: req.ip,
      });
      res.json({ item: updated.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

museumRouter.delete(
  '/pages/:id',
  requireAuth,
  requireRoles('super_admin', 'museum_admin'),
  async (req, res, next) => {
    try {
      const del = await query('DELETE FROM museum_pages WHERE id = $1 RETURNING id', [
        req.params.id,
      ]);
      if (!del.rows[0]) return next(notFound('Museum page not found'));
      await logActivity({
        userId: req.user!.id,
        action: 'DELETE_MUSEUM_PAGE',
        entityType: 'museum_page',
        entityId: req.params.id,
        ipAddress: req.ip,
      });
      res.json({ deleted: true });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// CATEGORIES
// ============================================================================
museumRouter.get('/categories', async (_req, res, next) => {
  try {
    const result = await query('SELECT * FROM museum_categories ORDER BY name_uz ASC');
    res.json({ items: result.rows });
  } catch (err) {
    next(err);
  }
});

museumRouter.post(
  '/categories',
  requireAuth,
  requireRoles('super_admin', 'museum_admin'),
  validateBody(categorySchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof categorySchema>;
      const slug = d.slug ? slugify(d.slug) : slugify(d.name_uz);
      const inserted = await query(
        `INSERT INTO museum_categories (name_uz, name_ru, name_en, slug)
         VALUES ($1,$2,$3,$4) RETURNING *`,
        [d.name_uz, d.name_ru, d.name_en, slug]
      );
      await logActivity({
        userId: req.user!.id,
        action: 'CREATE_MUSEUM_CATEGORY',
        entityType: 'museum_category',
        entityId: inserted.rows[0].id,
        ipAddress: req.ip,
      });
      res.status(201).json({ item: inserted.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

museumRouter.delete(
  '/categories/:id',
  requireAuth,
  requireRoles('super_admin', 'museum_admin'),
  async (req, res, next) => {
    try {
      const del = await query('DELETE FROM museum_categories WHERE id = $1 RETURNING id', [
        req.params.id,
      ]);
      if (!del.rows[0]) return next(notFound('Category not found'));
      res.json({ deleted: true });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// ARTIFACTS
// ============================================================================
museumRouter.get('/artifacts', optionalAuth, async (req, res, next) => {
  try {
    const includeAll = req.query.all === 'true' && canManageMuseum(req.user?.roles);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const period = typeof req.query.period === 'string' ? req.query.period.trim() : '';
    const featured = req.query.featured === 'true';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!includeAll) {
      conditions.push(`a.status = 'published'`);
    }
    if (featured) {
      conditions.push(`a.is_featured = TRUE`);
    }
    if (category && category !== 'all') {
      params.push(category);
      conditions.push(`(c.slug = $${params.length} OR a.category_id::text = $${params.length})`);
    }
    if (period) {
      params.push(`%${period}%`);
      conditions.push(`a.historical_period ILIKE $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(a.title_uz ILIKE ${p} OR a.title_ru ILIKE ${p} OR a.title_en ILIKE ${p} OR a.description_uz ILIKE ${p} OR a.description_ru ILIKE ${p} OR a.description_en ILIKE ${p} OR a.material ILIKE ${p})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [itemsRes, countRes] = await withDbContext(
      { userId: req.user?.id, roles: req.user?.roles },
      async (client) => {
        const list = await client.query(
          `SELECT a.*, c.slug AS category_slug, c.name_uz AS category_name_uz, c.name_ru AS category_name_ru, c.name_en AS category_name_en
           FROM artifacts a
           LEFT JOIN museum_categories c ON c.id = a.category_id
           ${whereClause}
           ORDER BY a.is_featured DESC, a.created_at DESC
           LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        );
        const total = await client.query<{ count: string }>(
          `SELECT COUNT(*) AS count
           FROM artifacts a
           LEFT JOIN museum_categories c ON c.id = a.category_id
           ${whereClause}`,
          params
        );
        return [list, total] as const;
      }
    );

    res.json({
      items: itemsRes.rows,
      pagination: {
        page,
        limit,
        total: Number(countRes.rows[0].count),
        totalPages: Math.ceil(Number(countRes.rows[0].count) / limit),
      },
    });
  } catch (err) {
    next(err);
  }
});

museumRouter.get('/artifacts/:slug', optionalAuth, async (req, res, next) => {
  try {
    const includeAll = canManageMuseum(req.user?.roles);
    const data = await withDbContext(
      { userId: req.user?.id, roles: req.user?.roles },
      async (client) => {
        const artifactRes = await client.query(
          `SELECT a.*, c.slug AS category_slug, c.name_uz AS category_name_uz, c.name_ru AS category_name_ru, c.name_en AS category_name_en
           FROM artifacts a
           LEFT JOIN museum_categories c ON c.id = a.category_id
           WHERE a.slug = $1 ${includeAll ? '' : "AND a.status = 'published'"}`,
          [req.params.slug]
        );
        const artifact = artifactRes.rows[0];
        if (!artifact) return null;

        const mediaRes = await client.query(
          'SELECT * FROM artifact_media WHERE artifact_id = $1 ORDER BY sort_order ASC, created_at ASC',
          [artifact.id]
        );

        const relatedRes = await client.query(
          `SELECT a.id, a.slug, a.title_uz, a.title_ru, a.title_en, a.short_description_uz, a.short_description_ru, a.short_description_en,
                  a.historical_period, a.cover_image, a.is_demo,
                  c.name_uz AS category_name_uz, c.name_ru AS category_name_ru, c.name_en AS category_name_en
           FROM artifacts a
           LEFT JOIN museum_categories c ON c.id = a.category_id
           WHERE a.id <> $1 AND a.status = 'published'
           ORDER BY (a.category_id = $2) DESC, a.created_at DESC
           LIMIT 3`,
          [artifact.id, artifact.category_id]
        );

        return { artifact, media: mediaRes.rows, related: relatedRes.rows };
      }
    );

    if (!data) return next(notFound('Artifact not found'));
    res.json({ item: data.artifact, media: data.media, related: data.related });
  } catch (err) {
    next(err);
  }
});

museumRouter.post(
  '/artifacts',
  requireAuth,
  requireRoles('super_admin', 'museum_admin', 'content_editor'),
  validateBody(artifactSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof artifactSchema>;
      const slug = d.slug ? slugify(d.slug) : slugify(d.title_uz);

      const created = await withDbContext(
        { userId: req.user!.id, roles: req.user!.roles },
        async (client) => {
          const ins = await client.query(
            `INSERT INTO artifacts (
              category_id, slug, title_uz, title_ru, title_en,
              short_description_uz, short_description_ru, short_description_en,
              description_uz, description_ru, description_en,
              historical_period, origin, material, cover_image, video_url,
              is_featured, is_demo, status, created_by
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
            RETURNING *`,
            [
              d.category_id ?? null,
              slug,
              d.title_uz,
              d.title_ru,
              d.title_en,
              d.short_description_uz,
              d.short_description_ru,
              d.short_description_en,
              d.description_uz,
              d.description_ru,
              d.description_en,
              d.historical_period,
              d.origin,
              d.material,
              d.cover_image ?? null,
              d.video_url ?? null,
              d.is_featured,
              d.is_demo,
              d.status,
              req.user!.id,
            ]
          );
          const artifact = ins.rows[0];
          if (d.media?.length) {
            for (const m of d.media) {
              await client.query(
                `INSERT INTO artifact_media (artifact_id, media_url, media_type, alt_uz, alt_ru, alt_en, sort_order)
                 VALUES ($1,$2,$3,$4,$5,$6,$7)`,
                [artifact.id, m.media_url, m.media_type, m.alt_uz, m.alt_ru, m.alt_en, m.sort_order]
              );
            }
          }
          await logActivity(
            {
              userId: req.user!.id,
              action: 'CREATE_ARTIFACT',
              entityType: 'artifact',
              entityId: artifact.id,
              details: { slug, status: d.status },
              ipAddress: req.ip,
            },
            client
          );
          return artifact;
        }
      );

      res.status(201).json({ item: created });
    } catch (err) {
      next(err);
    }
  }
);

museumRouter.put(
  '/artifacts/:id',
  requireAuth,
  requireRoles('super_admin', 'museum_admin', 'content_editor'),
  validateBody(artifactSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof artifactSchema>;
      const updated = await withDbContext(
        { userId: req.user!.id, roles: req.user!.roles },
        async (client) => {
          const upd = await client.query(
            `UPDATE artifacts SET
              category_id = $1,
              slug = COALESCE($2, slug),
              title_uz = $3, title_ru = $4, title_en = $5,
              short_description_uz = $6, short_description_ru = $7, short_description_en = $8,
              description_uz = $9, description_ru = $10, description_en = $11,
              historical_period = $12, origin = $13, material = $14,
              cover_image = $15, video_url = $16,
              is_featured = $17, is_demo = $18, status = $19
             WHERE id = $20 RETURNING *`,
            [
              d.category_id ?? null,
              d.slug ? slugify(d.slug) : null,
              d.title_uz,
              d.title_ru,
              d.title_en,
              d.short_description_uz,
              d.short_description_ru,
              d.short_description_en,
              d.description_uz,
              d.description_ru,
              d.description_en,
              d.historical_period,
              d.origin,
              d.material,
              d.cover_image ?? null,
              d.video_url ?? null,
              d.is_featured,
              d.is_demo,
              d.status,
              req.params.id,
            ]
          );
          if (!upd.rows[0]) return null;
          if (d.media) {
            await client.query('DELETE FROM artifact_media WHERE artifact_id = $1', [req.params.id]);
            for (const m of d.media) {
              await client.query(
                `INSERT INTO artifact_media (artifact_id, media_url, media_type, alt_uz, alt_ru, alt_en, sort_order)
                 VALUES ($1,$2,$3,$4,$5,$6,$7)`,
                [req.params.id, m.media_url, m.media_type, m.alt_uz, m.alt_ru, m.alt_en, m.sort_order]
              );
            }
          }
          await logActivity(
            {
              userId: req.user!.id,
              action: 'UPDATE_ARTIFACT',
              entityType: 'artifact',
              entityId: req.params.id,
              details: { status: d.status },
              ipAddress: req.ip,
            },
            client
          );
          return upd.rows[0];
        }
      );

      if (!updated) return next(notFound('Artifact not found'));
      res.json({ item: updated });
    } catch (err) {
      next(err);
    }
  }
);

museumRouter.delete(
  '/artifacts/:id',
  requireAuth,
  requireRoles('super_admin', 'museum_admin'),
  async (req, res, next) => {
    try {
      const del = await query('DELETE FROM artifacts WHERE id = $1 RETURNING id', [req.params.id]);
      if (!del.rows[0]) return next(notFound('Artifact not found'));
      await logActivity({
        userId: req.user!.id,
        action: 'DELETE_ARTIFACT',
        entityType: 'artifact',
        entityId: req.params.id,
        ipAddress: req.ip,
      });
      res.json({ deleted: true });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// EXHIBITIONS
// ============================================================================
museumRouter.get('/exhibitions', optionalAuth, async (req, res, next) => {
  try {
    const includeAll = req.query.all === 'true' && canManageMuseum(req.user?.roles);
    const state = typeof req.query.state === 'string' ? req.query.state : '';

    const params: unknown[] = [];
    const conds: string[] = [];
    if (!includeAll) conds.push(`status = 'published'`);
    if (state && ['planned', 'ongoing', 'completed'].includes(state)) {
      params.push(state);
      conds.push(`exhibition_state = $${params.length}`);
    }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const result = await withDbContext(
      { userId: req.user?.id, roles: req.user?.roles },
      (client) =>
        client.query(`SELECT * FROM exhibitions ${where} ORDER BY start_date DESC NULLS LAST, created_at DESC`, params)
    );
    res.json({ items: result.rows });
  } catch (err) {
    next(err);
  }
});

museumRouter.post(
  '/exhibitions',
  requireAuth,
  requireRoles('super_admin', 'museum_admin', 'content_editor'),
  validateBody(exhibitionSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof exhibitionSchema>;
      const slug = d.slug ? slugify(d.slug) : slugify(d.title_uz);
      const ins = await query(
        `INSERT INTO exhibitions (
          slug, title_uz, title_ru, title_en,
          description_uz, description_ru, description_en,
          start_date, end_date, location, cover_image, gallery_urls,
          exhibition_state, status, is_demo, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14,$15,$16)
        RETURNING *`,
        [
          slug,
          d.title_uz,
          d.title_ru,
          d.title_en,
          d.description_uz,
          d.description_ru,
          d.description_en,
          d.start_date || null,
          d.end_date || null,
          d.location,
          d.cover_image ?? null,
          JSON.stringify(d.gallery_urls),
          d.exhibition_state,
          d.status,
          d.is_demo,
          req.user!.id,
        ]
      );
      await logActivity({
        userId: req.user!.id,
        action: 'CREATE_EXHIBITION',
        entityType: 'exhibition',
        entityId: ins.rows[0].id,
        ipAddress: req.ip,
      });
      res.status(201).json({ item: ins.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

museumRouter.put(
  '/exhibitions/:id',
  requireAuth,
  requireRoles('super_admin', 'museum_admin', 'content_editor'),
  validateBody(exhibitionSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof exhibitionSchema>;
      const upd = await query(
        `UPDATE exhibitions SET
          slug = COALESCE($1, slug),
          title_uz = $2, title_ru = $3, title_en = $4,
          description_uz = $5, description_ru = $6, description_en = $7,
          start_date = $8, end_date = $9, location = $10,
          cover_image = $11, gallery_urls = $12::jsonb,
          exhibition_state = $13, status = $14, is_demo = $15
         WHERE id = $16 RETURNING *`,
        [
          d.slug ? slugify(d.slug) : null,
          d.title_uz,
          d.title_ru,
          d.title_en,
          d.description_uz,
          d.description_ru,
          d.description_en,
          d.start_date || null,
          d.end_date || null,
          d.location,
          d.cover_image ?? null,
          JSON.stringify(d.gallery_urls),
          d.exhibition_state,
          d.status,
          d.is_demo,
          req.params.id,
        ]
      );
      if (!upd.rows[0]) return next(notFound('Exhibition not found'));
      await logActivity({
        userId: req.user!.id,
        action: 'UPDATE_EXHIBITION',
        entityType: 'exhibition',
        entityId: req.params.id,
        ipAddress: req.ip,
      });
      res.json({ item: upd.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

museumRouter.delete(
  '/exhibitions/:id',
  requireAuth,
  requireRoles('super_admin', 'museum_admin'),
  async (req, res, next) => {
    try {
      const del = await query('DELETE FROM exhibitions WHERE id = $1 RETURNING id', [req.params.id]);
      if (!del.rows[0]) return next(notFound('Exhibition not found'));
      await logActivity({
        userId: req.user!.id,
        action: 'DELETE_EXHIBITION',
        entityType: 'exhibition',
        entityId: req.params.id,
        ipAddress: req.ip,
      });
      res.json({ deleted: true });
    } catch (err) {
      next(err);
    }
  }
);
