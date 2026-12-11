import fs from 'fs';
import { Router } from 'express';
import { z } from 'zod';
import { query, withDbContext } from '../../db/pool.js';
import { optionalAuth, requireAuth, requireRoles } from '../../middleware/auth.js';
import { publicSubmitLimiter } from '../../middleware/rateLimit.js';
import { classifyFileType, createBucketUploader } from '../../middleware/upload.js';
import { validateBody } from '../../middleware/validate.js';
import { logActivity } from '../../utils/audit.js';
import { generateCode, slugify } from '../../utils/codes.js';
import { badRequest, notFound } from '../../utils/errors.js';
import { dispatchNotification } from '../../utils/notifications.js';
import { buildSignedDownloadUrl } from '../../utils/signedUrl.js';

export const journalRouter = Router();

const canManageJournal = (roles?: string[]) =>
  !!roles?.some((r) => ['super_admin', 'journal_editor', 'content_editor'].includes(r));

// --- SCHEMAS ---
const journalSettingsSchema = z.object({
  title_uz: z.string().min(2).max(300),
  title_ru: z.string().max(300).default(''),
  title_en: z.string().max(300).default(''),
  description_uz: z.string().default(''),
  description_ru: z.string().default(''),
  description_en: z.string().default(''),
  aims_scope_uz: z.string().default(''),
  aims_scope_ru: z.string().default(''),
  aims_scope_en: z.string().default(''),
  author_guidelines_uz: z.string().default(''),
  author_guidelines_ru: z.string().default(''),
  author_guidelines_en: z.string().default(''),
  ethics_uz: z.string().default(''),
  ethics_ru: z.string().default(''),
  ethics_en: z.string().default(''),
  editorial_board: z
    .array(
      z.object({
        name: z.string().min(2),
        role_uz: z.string().default(''),
        role_ru: z.string().default(''),
        role_en: z.string().default(''),
        affiliation: z.string().default(''),
        orcid: z.string().optional(),
      })
    )
    .default([]),
  issn: z.string().max(60).optional().nullable(),
  frequency: z.string().max(120).default(''),
  website_url: z.string().optional().nullable(),
});

const issueSchema = z.object({
  slug: z.string().min(2).max(180).optional(),
  volume: z.string().min(1).max(40),
  issue_number: z.string().min(1).max(40),
  publication_year: z.coerce.number().int().min(1900).max(2100),
  publication_date: z.string().optional().nullable(),
  title_uz: z.string().min(2).max(300),
  title_ru: z.string().max(300).default(''),
  title_en: z.string().max(300).default(''),
  description_uz: z.string().default(''),
  description_ru: z.string().default(''),
  description_en: z.string().default(''),
  cover_image: z.string().optional().nullable(),
  pdf_url: z.string().optional().nullable(),
  is_demo: z.boolean().default(false),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
});

const articleSchema = z.object({
  issue_id: z.string().uuid().optional().nullable(),
  slug: z.string().min(2).max(200).optional(),
  title_uz: z.string().min(2).max(400),
  title_ru: z.string().max(400).default(''),
  title_en: z.string().max(400).default(''),
  abstract_uz: z.string().default(''),
  abstract_ru: z.string().default(''),
  abstract_en: z.string().default(''),
  keywords_uz: z.string().default(''),
  keywords_ru: z.string().default(''),
  keywords_en: z.string().default(''),
  language: z.enum(['uz', 'ru', 'en']).default('uz'),
  full_text: z.string().default(''),
  pdf_url: z.string().optional().nullable(),
  doi: z.string().max(160).optional().nullable(),
  start_page: z.coerce.number().int().positive().optional().nullable(),
  end_page: z.coerce.number().int().positive().optional().nullable(),
  publication_date: z.string().optional().nullable(),
  citation_text: z.string().optional().nullable(),
  is_demo: z.boolean().default(false),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  authors: z
    .array(
      z.object({
        full_name: z.string().min(2).max(220),
        affiliation: z.string().max(300).default(''),
        email: z.string().email().optional().or(z.literal('')),
        orcid: z.string().max(80).optional().or(z.literal('')),
      })
    )
    .default([]),
});

const submissionFieldsSchema = z.object({
  title: z.string().min(5).max(400),
  corresponding_author_name: z.string().min(2).max(220),
  co_authors: z.string().max(500).optional().default(''),
  affiliation: z.string().min(2).max(300),
  email: z.string().email(),
  phone: z.string().max(50).optional().default(''),
  language: z.enum(['uz', 'ru', 'en']).default('uz'),
  abstract: z.string().min(30).max(5000),
  keywords: z.string().min(3).max(500),
  scientific_field: z.string().min(2).max(200),
  additional_note: z.string().max(2000).optional().default(''),
  ethics_accepted: z.union([z.literal('true'), z.literal(true)]),
});

const reviewSubmissionSchema = z.object({
  status: z.enum([
    'pending',
    'under_review',
    'revision_requested',
    'accepted',
    'rejected',
    'published',
  ]),
  comments: z.string().max(3000).default(''),
  editor_note: z.string().max(3000).optional(),
});

const publishSubmissionSchema = z.object({
  issue_id: z.string().uuid(),
  doi: z.string().max(160).optional().nullable(),
  start_page: z.coerce.number().int().positive().optional().nullable(),
  end_page: z.coerce.number().int().positive().optional().nullable(),
  pdf_url: z.string().optional().nullable(),
  full_text: z.string().optional().default(''),
});

// ============================================================================
// JOURNAL INFO & SETTINGS
// ============================================================================
journalRouter.get('/info', async (_req, res, next) => {
  try {
    const jRes = await query('SELECT * FROM journals ORDER BY created_at ASC LIMIT 1');
    const latestIssueRes = await query(
      `SELECT * FROM journal_issues WHERE status = 'published'
       ORDER BY publication_year DESC, publication_date DESC NULLS LAST, created_at DESC LIMIT 1`
    );
    const latestArticlesRes = await query(
      `SELECT a.*, ji.slug AS issue_slug, ji.volume, ji.issue_number, ji.publication_year,
              COALESCE(
                (SELECT json_agg(json_build_object('id', au.id, 'full_name', au.full_name, 'affiliation', au.affiliation, 'orcid', au.orcid) ORDER BY aa.author_order)
                 FROM article_authors aa JOIN authors au ON au.id = aa.author_id WHERE aa.article_id = a.id),
                '[]'::json
              ) AS authors
       FROM articles a
       LEFT JOIN journal_issues ji ON ji.id = a.issue_id
       WHERE a.status = 'published'
       ORDER BY a.publication_date DESC NULLS LAST, a.created_at DESC
       LIMIT 6`
    );

    res.json({
      journal: jRes.rows[0] ?? null,
      currentIssue: latestIssueRes.rows[0] ?? null,
      latestArticles: latestArticlesRes.rows,
    });
  } catch (err) {
    next(err);
  }
});

journalRouter.put(
  '/info',
  requireAuth,
  requireRoles('super_admin', 'journal_editor'),
  validateBody(journalSettingsSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof journalSettingsSchema>;
      const existing = await query<{ id: string }>('SELECT id FROM journals LIMIT 1');
      let result;
      if (existing.rows[0]) {
        result = await query(
          `UPDATE journals SET
            title_uz=$1, title_ru=$2, title_en=$3,
            description_uz=$4, description_ru=$5, description_en=$6,
            aims_scope_uz=$7, aims_scope_ru=$8, aims_scope_en=$9,
            author_guidelines_uz=$10, author_guidelines_ru=$11, author_guidelines_en=$12,
            ethics_uz=$13, ethics_ru=$14, ethics_en=$15,
            editorial_board=$16::jsonb, issn=$17, frequency=$18, website_url=$19
           WHERE id = $20 RETURNING *`,
          [
            d.title_uz,
            d.title_ru,
            d.title_en,
            d.description_uz,
            d.description_ru,
            d.description_en,
            d.aims_scope_uz,
            d.aims_scope_ru,
            d.aims_scope_en,
            d.author_guidelines_uz,
            d.author_guidelines_ru,
            d.author_guidelines_en,
            d.ethics_uz,
            d.ethics_ru,
            d.ethics_en,
            JSON.stringify(d.editorial_board),
            d.issn || null,
            d.frequency,
            d.website_url || null,
            existing.rows[0].id,
          ]
        );
      } else {
        result = await query(
          `INSERT INTO journals (
            title_uz, title_ru, title_en, description_uz, description_ru, description_en,
            aims_scope_uz, aims_scope_ru, aims_scope_en,
            author_guidelines_uz, author_guidelines_ru, author_guidelines_en,
            ethics_uz, ethics_ru, ethics_en, editorial_board, issn, frequency, website_url
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16::jsonb,$17,$18,$19)
          RETURNING *`,
          [
            d.title_uz,
            d.title_ru,
            d.title_en,
            d.description_uz,
            d.description_ru,
            d.description_en,
            d.aims_scope_uz,
            d.aims_scope_ru,
            d.aims_scope_en,
            d.author_guidelines_uz,
            d.author_guidelines_ru,
            d.author_guidelines_en,
            d.ethics_uz,
            d.ethics_ru,
            d.ethics_en,
            JSON.stringify(d.editorial_board),
            d.issn || null,
            d.frequency,
            d.website_url || null,
          ]
        );
      }

      await logActivity({
        userId: req.user!.id,
        action: 'UPDATE_JOURNAL_SETTINGS',
        entityType: 'journal',
        entityId: result.rows[0].id,
        ipAddress: req.ip,
      });
      res.json({ item: result.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// ISSUES
// ============================================================================
journalRouter.get('/issues', optionalAuth, async (req, res, next) => {
  try {
    const includeAll = req.query.all === 'true' && canManageJournal(req.user?.roles);
    const year = req.query.year ? Number(req.query.year) : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const conds: string[] = [];
    const params: unknown[] = [];

    if (!includeAll) conds.push(`ji.status = 'published'`);
    if (year && Number.isFinite(year)) {
      params.push(year);
      conds.push(`ji.publication_year = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      conds.push(
        `(ji.title_uz ILIKE ${p} OR ji.title_ru ILIKE ${p} OR ji.title_en ILIKE ${p} OR ji.volume ILIKE ${p})`
      );
    }

    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const result = await withDbContext(
      { userId: req.user?.id, roles: req.user?.roles },
      (client) =>
        client.query(
          `SELECT ji.*,
                  (SELECT COUNT(*)::int FROM articles a WHERE a.issue_id = ji.id ${includeAll ? '' : "AND a.status = 'published'"}) AS article_count
           FROM journal_issues ji
           ${where}
           ORDER BY ji.publication_year DESC, ji.publication_date DESC NULLS LAST, ji.created_at DESC`,
          params
        )
    );
    res.json({ items: result.rows });
  } catch (err) {
    next(err);
  }
});

journalRouter.get('/issues/:slug', optionalAuth, async (req, res, next) => {
  try {
    const includeAll = canManageJournal(req.user?.roles);
    const data = await withDbContext(
      { userId: req.user?.id, roles: req.user?.roles },
      async (client) => {
        const issueRes = await client.query(
          `SELECT * FROM journal_issues WHERE slug = $1 ${includeAll ? '' : "AND status = 'published'"}`,
          [req.params.slug]
        );
        const issue = issueRes.rows[0];
        if (!issue) return null;

        const articlesRes = await client.query(
          `SELECT a.*,
                  COALESCE(
                    (SELECT json_agg(json_build_object('id', au.id, 'full_name', au.full_name, 'affiliation', au.affiliation, 'orcid', au.orcid) ORDER BY aa.author_order)
                     FROM article_authors aa JOIN authors au ON au.id = aa.author_id WHERE aa.article_id = a.id),
                    '[]'::json
                  ) AS authors
           FROM articles a
           WHERE a.issue_id = $1 ${includeAll ? '' : "AND a.status = 'published'"}
           ORDER BY a.start_page ASC NULLS LAST, a.created_at ASC`,
          [issue.id]
        );
        return { issue, articles: articlesRes.rows };
      }
    );

    if (!data) return next(notFound('Journal issue not found'));
    res.json({ item: data.issue, articles: data.articles });
  } catch (err) {
    next(err);
  }
});

journalRouter.post(
  '/issues',
  requireAuth,
  requireRoles('super_admin', 'journal_editor'),
  validateBody(issueSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof issueSchema>;
      const jRes = await query<{ id: string }>('SELECT id FROM journals LIMIT 1');
      if (!jRes.rows[0]) return next(badRequest('Journal profile must be configured first'));

      const slug = d.slug
        ? slugify(d.slug)
        : slugify(`vol-${d.volume}-issue-${d.issue_number}-${d.publication_year}`);

      const ins = await query(
        `INSERT INTO journal_issues (
          journal_id, slug, volume, issue_number, publication_year, publication_date,
          title_uz, title_ru, title_en, description_uz, description_ru, description_en,
          cover_image, pdf_url, is_demo, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
        RETURNING *`,
        [
          jRes.rows[0].id,
          slug,
          d.volume,
          d.issue_number,
          d.publication_year,
          d.publication_date || null,
          d.title_uz,
          d.title_ru,
          d.title_en,
          d.description_uz,
          d.description_ru,
          d.description_en,
          d.cover_image ?? null,
          d.pdf_url ?? null,
          d.is_demo,
          d.status,
        ]
      );

      await logActivity({
        userId: req.user!.id,
        action: 'CREATE_JOURNAL_ISSUE',
        entityType: 'journal_issue',
        entityId: ins.rows[0].id,
        details: { slug, status: d.status },
        ipAddress: req.ip,
      });
      res.status(201).json({ item: ins.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

journalRouter.put(
  '/issues/:id',
  requireAuth,
  requireRoles('super_admin', 'journal_editor'),
  validateBody(issueSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof issueSchema>;
      const upd = await query(
        `UPDATE journal_issues SET
          slug = COALESCE($1, slug),
          volume=$2, issue_number=$3, publication_year=$4, publication_date=$5,
          title_uz=$6, title_ru=$7, title_en=$8,
          description_uz=$9, description_ru=$10, description_en=$11,
          cover_image=$12, pdf_url=$13, is_demo=$14, status=$15
         WHERE id = $16 RETURNING *`,
        [
          d.slug ? slugify(d.slug) : null,
          d.volume,
          d.issue_number,
          d.publication_year,
          d.publication_date || null,
          d.title_uz,
          d.title_ru,
          d.title_en,
          d.description_uz,
          d.description_ru,
          d.description_en,
          d.cover_image ?? null,
          d.pdf_url ?? null,
          d.is_demo,
          d.status,
          req.params.id,
        ]
      );
      if (!upd.rows[0]) return next(notFound('Journal issue not found'));
      await logActivity({
        userId: req.user!.id,
        action: 'UPDATE_JOURNAL_ISSUE',
        entityType: 'journal_issue',
        entityId: req.params.id,
        ipAddress: req.ip,
      });
      res.json({ item: upd.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

journalRouter.delete(
  '/issues/:id',
  requireAuth,
  requireRoles('super_admin', 'journal_editor'),
  async (req, res, next) => {
    try {
      const del = await query('DELETE FROM journal_issues WHERE id = $1 RETURNING id', [
        req.params.id,
      ]);
      if (!del.rows[0]) return next(notFound('Journal issue not found'));
      await logActivity({
        userId: req.user!.id,
        action: 'DELETE_JOURNAL_ISSUE',
        entityType: 'journal_issue',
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
// ARTICLES
// ============================================================================
journalRouter.get('/articles', optionalAuth, async (req, res, next) => {
  try {
    const includeAll = req.query.all === 'true' && canManageJournal(req.user?.roles);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const language = typeof req.query.language === 'string' ? req.query.language : '';
    const issueId = typeof req.query.issueId === 'string' ? req.query.issueId : '';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));
    const offset = (page - 1) * limit;

    const conds: string[] = [];
    const params: unknown[] = [];

    if (!includeAll) conds.push(`a.status = 'published'`);
    if (language && ['uz', 'ru', 'en'].includes(language)) {
      params.push(language);
      conds.push(`a.language = $${params.length}`);
    }
    if (issueId) {
      params.push(issueId);
      conds.push(`a.issue_id = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      conds.push(
        `(a.title_uz ILIKE ${p} OR a.title_ru ILIKE ${p} OR a.title_en ILIKE ${p} OR a.keywords_uz ILIKE ${p} OR a.keywords_ru ILIKE ${p} OR a.keywords_en ILIKE ${p} OR a.abstract_uz ILIKE ${p})`
      );
    }

    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';

    const [itemsRes, countRes] = await withDbContext(
      { userId: req.user?.id, roles: req.user?.roles },
      async (client) => {
        const list = await client.query(
          `SELECT a.*, ji.slug AS issue_slug, ji.volume, ji.issue_number, ji.publication_year,
                  COALESCE(
                    (SELECT json_agg(json_build_object('id', au.id, 'full_name', au.full_name, 'affiliation', au.affiliation, 'orcid', au.orcid) ORDER BY aa.author_order)
                     FROM article_authors aa JOIN authors au ON au.id = aa.author_id WHERE aa.article_id = a.id),
                    '[]'::json
                  ) AS authors
           FROM articles a
           LEFT JOIN journal_issues ji ON ji.id = a.issue_id
           ${where}
           ORDER BY a.publication_date DESC NULLS LAST, a.created_at DESC
           LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        );
        const total = await client.query<{ count: string }>(
          `SELECT COUNT(*) AS count FROM articles a ${where}`,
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

journalRouter.get('/articles/:slug', optionalAuth, async (req, res, next) => {
  try {
    const includeAll = canManageJournal(req.user?.roles);
    const data = await withDbContext(
      { userId: req.user?.id, roles: req.user?.roles },
      async (client) => {
        const artRes = await client.query(
          `SELECT a.*, ji.slug AS issue_slug, ji.volume, ji.issue_number, ji.publication_year, ji.title_uz AS issue_title_uz, ji.title_ru AS issue_title_ru, ji.title_en AS issue_title_en,
                  COALESCE(
                    (SELECT json_agg(json_build_object('id', au.id, 'full_name', au.full_name, 'affiliation', au.affiliation, 'email', au.email, 'orcid', au.orcid) ORDER BY aa.author_order)
                     FROM article_authors aa JOIN authors au ON au.id = aa.author_id WHERE aa.article_id = a.id),
                    '[]'::json
                  ) AS authors
           FROM articles a
           LEFT JOIN journal_issues ji ON ji.id = a.issue_id
           WHERE a.slug = $1 ${includeAll ? '' : "AND a.status = 'published'"}`,
          [req.params.slug]
        );
        const article = artRes.rows[0];
        if (!article) return null;

        const relatedRes = await client.query(
          `SELECT a.id, a.slug, a.title_uz, a.title_ru, a.title_en, a.language, a.publication_date, a.is_demo
           FROM articles a
           WHERE a.id <> $1 AND a.status = 'published'
           ORDER BY (a.issue_id = $2) DESC, a.publication_date DESC NULLS LAST
           LIMIT 3`,
          [article.id, article.issue_id]
        );
        return { article, related: relatedRes.rows };
      }
    );
    if (!data) return next(notFound('Article not found'));
    res.json({ item: data.article, related: data.related });
  } catch (err) {
    next(err);
  }
});

journalRouter.post(
  '/articles',
  requireAuth,
  requireRoles('super_admin', 'journal_editor'),
  validateBody(articleSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof articleSchema>;
      const slug = d.slug ? slugify(d.slug) : slugify(d.title_uz);

      const created = await withDbContext(
        { userId: req.user!.id, roles: req.user!.roles },
        async (client) => {
          const ins = await client.query(
            `INSERT INTO articles (
              issue_id, slug, title_uz, title_ru, title_en,
              abstract_uz, abstract_ru, abstract_en,
              keywords_uz, keywords_ru, keywords_en,
              language, full_text, pdf_url, doi, start_page, end_page,
              publication_date, citation_text, is_demo, status
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
            RETURNING *`,
            [
              d.issue_id ?? null,
              slug,
              d.title_uz,
              d.title_ru,
              d.title_en,
              d.abstract_uz,
              d.abstract_ru,
              d.abstract_en,
              d.keywords_uz,
              d.keywords_ru,
              d.keywords_en,
              d.language,
              d.full_text,
              d.pdf_url ?? null,
              d.doi || null,
              d.start_page ?? null,
              d.end_page ?? null,
              d.publication_date || null,
              d.citation_text || null,
              d.is_demo,
              d.status,
            ]
          );
          const article = ins.rows[0];

          for (let i = 0; i < d.authors.length; i++) {
            const au = d.authors[i];
            const auRes = await client.query<{ id: string }>(
              `INSERT INTO authors (full_name, affiliation, email, orcid)
               VALUES ($1,$2,$3,$4) RETURNING id`,
              [au.full_name, au.affiliation, au.email || null, au.orcid || null]
            );
            await client.query(
              'INSERT INTO article_authors (article_id, author_id, author_order) VALUES ($1,$2,$3)',
              [article.id, auRes.rows[0].id, i + 1]
            );
          }

          await logActivity(
            {
              userId: req.user!.id,
              action: 'CREATE_ARTICLE',
              entityType: 'article',
              entityId: article.id,
              details: { slug, status: d.status },
              ipAddress: req.ip,
            },
            client
          );
          return article;
        }
      );

      res.status(201).json({ item: created });
    } catch (err) {
      next(err);
    }
  }
);

journalRouter.put(
  '/articles/:id',
  requireAuth,
  requireRoles('super_admin', 'journal_editor'),
  validateBody(articleSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof articleSchema>;
      const updated = await withDbContext(
        { userId: req.user!.id, roles: req.user!.roles },
        async (client) => {
          const upd = await client.query(
            `UPDATE articles SET
              issue_id=$1, slug=COALESCE($2, slug),
              title_uz=$3, title_ru=$4, title_en=$5,
              abstract_uz=$6, abstract_ru=$7, abstract_en=$8,
              keywords_uz=$9, keywords_ru=$10, keywords_en=$11,
              language=$12, full_text=$13, pdf_url=$14, doi=$15,
              start_page=$16, end_page=$17, publication_date=$18,
              citation_text=$19, is_demo=$20, status=$21
             WHERE id = $22 RETURNING *`,
            [
              d.issue_id ?? null,
              d.slug ? slugify(d.slug) : null,
              d.title_uz,
              d.title_ru,
              d.title_en,
              d.abstract_uz,
              d.abstract_ru,
              d.abstract_en,
              d.keywords_uz,
              d.keywords_ru,
              d.keywords_en,
              d.language,
              d.full_text,
              d.pdf_url ?? null,
              d.doi || null,
              d.start_page ?? null,
              d.end_page ?? null,
              d.publication_date || null,
              d.citation_text || null,
              d.is_demo,
              d.status,
              req.params.id,
            ]
          );
          if (!upd.rows[0]) return null;

          if (d.authors.length > 0) {
            await client.query('DELETE FROM article_authors WHERE article_id = $1', [req.params.id]);
            for (let i = 0; i < d.authors.length; i++) {
              const au = d.authors[i];
              const auRes = await client.query<{ id: string }>(
                `INSERT INTO authors (full_name, affiliation, email, orcid)
                 VALUES ($1,$2,$3,$4) RETURNING id`,
                [au.full_name, au.affiliation, au.email || null, au.orcid || null]
              );
              await client.query(
                'INSERT INTO article_authors (article_id, author_id, author_order) VALUES ($1,$2,$3)',
                [req.params.id, auRes.rows[0].id, i + 1]
              );
            }
          }

          await logActivity(
            {
              userId: req.user!.id,
              action: 'UPDATE_ARTICLE',
              entityType: 'article',
              entityId: req.params.id,
              details: { status: d.status },
              ipAddress: req.ip,
            },
            client
          );
          return upd.rows[0];
        }
      );

      if (!updated) return next(notFound('Article not found'));
      res.json({ item: updated });
    } catch (err) {
      next(err);
    }
  }
);

journalRouter.delete(
  '/articles/:id',
  requireAuth,
  requireRoles('super_admin', 'journal_editor'),
  async (req, res, next) => {
    try {
      const del = await query('DELETE FROM articles WHERE id = $1 RETURNING id', [req.params.id]);
      if (!del.rows[0]) return next(notFound('Article not found'));
      await logActivity({
        userId: req.user!.id,
        action: 'DELETE_ARTICLE',
        entityType: 'article',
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
// PUBLIC ARTICLE SUBMISSION (Private Storage + Moderation Queue)
// ============================================================================
const submissionUploader = createBucketUploader('article-submissions').single('file');

journalRouter.post('/submissions', publicSubmitLimiter, (req, res, next) => {
  submissionUploader(req, res, async (uploadErr) => {
    if (uploadErr) return next(uploadErr);
    if (!req.file) {
      return next(badRequest('Manuscript file (PDF, DOC, or DOCX) is required'));
    }

    const parsed = submissionFieldsSchema.safeParse(req.body);
    if (!parsed.success) {
      fs.unlink(req.file.path, () => {});
      return next(badRequest('Validation error', parsed.error.flatten().fieldErrors));
    }

    const d = parsed.data;
    const submissionCode = generateCode('SUB');
    const relativePath = `article-submissions/${req.file.filename}`;

    try {
      const result = await withDbContext({}, async (client) => {
        // Store private file metadata
        const mediaRes = await client.query<{ id: string }>(
          `INSERT INTO media (bucket, file_name, file_path, file_type, mime_type, file_size, is_public)
           VALUES ('article-submissions', $1, $2, $3, $4, $5, FALSE) RETURNING id`,
          [
            req.file!.originalname.slice(0, 255),
            relativePath,
            classifyFileType(req.file!.mimetype),
            req.file!.mimetype,
            req.file!.size,
          ]
        );

        const subRes = await client.query(
          `INSERT INTO article_submissions (
            submission_code, title, abstract, keywords, language, scientific_field,
            corresponding_author_name, co_authors, email, phone, affiliation,
            file_url, file_name, additional_note, ethics_accepted, status
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,TRUE,'pending')
          RETURNING id, submission_code, title, status, submitted_at`,
          [
            submissionCode,
            d.title,
            d.abstract,
            d.keywords,
            d.language,
            d.scientific_field,
            d.corresponding_author_name,
            d.co_authors,
            d.email.trim().toLowerCase(),
            d.phone || null,
            d.affiliation,
            mediaRes.rows[0].id, // Store private media ID, never a public direct path
            req.file!.originalname.slice(0, 255),
            d.additional_note,
          ]
        );

        await client.query(
          `INSERT INTO editorial_reviews (submission_id, old_status, decision, comments)
           VALUES ($1, NULL, 'pending', 'Manuscript received via online submission portal')`,
          [subRes.rows[0].id]
        );

        return subRes.rows[0];
      });

      await dispatchNotification({
        type: 'submission_created_admin',
        subject: `New Manuscript Submission: ${result.submission_code}`,
        message: `Title: ${d.title}\nAuthor: ${d.corresponding_author_name} (${d.affiliation})`,
      });

      res.status(201).json({
        submissionCode: result.submission_code,
        status: result.status,
        submittedAt: result.submitted_at,
      });
    } catch (err) {
      fs.unlink(req.file.path, () => {});
      next(err);
    }
  });
});

// ============================================================================
// EDITORIAL MODERATION (Journal Editor & Super Admin ONLY)
// ============================================================================
journalRouter.get(
  '/submissions',
  requireAuth,
  requireRoles('super_admin', 'journal_editor'),
  async (req, res, next) => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status : '';
      const params: unknown[] = [];
      const where =
        status && status !== 'all' ? (params.push(status), `WHERE s.status = $1`) : '';

      const resList = await withDbContext(
        { userId: req.user!.id, roles: req.user!.roles },
        (client) =>
          client.query(
            `SELECT s.*, m.file_path AS private_file_path,
                    p.full_name AS reviewer_name,
                    COALESCE(
                      (SELECT json_agg(
                        json_build_object(
                          'id', er.id, 'old_status', er.old_status, 'decision', er.decision,
                          'comments', er.comments, 'created_at', er.created_at,
                          'reviewer_name', rp.full_name
                        ) ORDER BY er.created_at DESC
                      ) FROM editorial_reviews er LEFT JOIN profiles rp ON rp.id = er.reviewer_id
                        WHERE er.submission_id = s.id),
                      '[]'::json
                    ) AS review_history
             FROM article_submissions s
             LEFT JOIN media m ON m.id::text = s.file_url
             LEFT JOIN profiles p ON p.id = s.reviewed_by
             ${where}
             ORDER BY s.submitted_at DESC`,
            params
          )
      );

      const items = resList.rows.map((row) => ({
        ...row,
        signed_download_url: row.private_file_path
          ? buildSignedDownloadUrl(row.file_url, row.private_file_path, 900)
          : null,
      }));

      res.json({ items });
    } catch (err) {
      next(err);
    }
  }
);

journalRouter.patch(
  '/submissions/:id/review',
  requireAuth,
  requireRoles('super_admin', 'journal_editor'),
  validateBody(reviewSubmissionSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof reviewSubmissionSchema>;
      const updated = await withDbContext(
        { userId: req.user!.id, roles: req.user!.roles },
        async (client) => {
          const cur = await client.query<{ status: string }>(
            'SELECT status FROM article_submissions WHERE id = $1 FOR UPDATE',
            [req.params.id]
          );
          if (!cur.rows[0]) return null;

          const oldStatus = cur.rows[0].status;
          const upd = await client.query(
            `UPDATE article_submissions SET
              status = $1,
              editor_note = COALESCE($2, editor_note),
              reviewed_at = NOW(),
              reviewed_by = $3
             WHERE id = $4 RETURNING *`,
            [d.status, d.editor_note ?? d.comments, req.user!.id, req.params.id]
          );

          await client.query(
            `INSERT INTO editorial_reviews (submission_id, reviewer_id, old_status, decision, comments)
             VALUES ($1, $2, $3, $4, $5)`,
            [req.params.id, req.user!.id, oldStatus, d.status, d.comments]
          );

          await logActivity(
            {
              userId: req.user!.id,
              action: 'REVIEW_SUBMISSION',
              entityType: 'article_submission',
              entityId: req.params.id,
              details: { oldStatus, newStatus: d.status },
              ipAddress: req.ip,
            },
            client
          );

          return upd.rows[0];
        }
      );

      if (!updated) return next(notFound('Submission not found'));
      res.json({ item: updated });
    } catch (err) {
      next(err);
    }
  }
);

journalRouter.post(
  '/submissions/:id/publish',
  requireAuth,
  requireRoles('super_admin', 'journal_editor'),
  validateBody(publishSubmissionSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof publishSubmissionSchema>;

      const published = await withDbContext(
        { userId: req.user!.id, roles: req.user!.roles },
        async (client) => {
          const subRes = await client.query(
            'SELECT * FROM article_submissions WHERE id = $1 FOR UPDATE',
            [req.params.id]
          );
          const sub = subRes.rows[0];
          if (!sub) return null;

          const slug = `${slugify(sub.title)}-${sub.submission_code.toLowerCase()}`;

          const titleUz = sub.language === 'uz' ? sub.title : sub.title;
          const titleRu = sub.language === 'ru' ? sub.title : '';
          const titleEn = sub.language === 'en' ? sub.title : '';

          const artRes = await client.query(
            `INSERT INTO articles (
              issue_id, slug, title_uz, title_ru, title_en,
              abstract_uz, abstract_ru, abstract_en,
              keywords_uz, keywords_ru, keywords_en,
              language, full_text, pdf_url, doi, start_page, end_page,
              publication_date, is_demo, status
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,CURRENT_DATE,FALSE,'published')
            RETURNING *`,
            [
              d.issue_id,
              slug,
              titleUz,
              titleRu,
              titleEn,
              sub.language === 'uz' ? sub.abstract : sub.abstract,
              sub.language === 'ru' ? sub.abstract : '',
              sub.language === 'en' ? sub.abstract : '',
              sub.language === 'uz' ? sub.keywords : sub.keywords,
              sub.language === 'ru' ? sub.keywords : '',
              sub.language === 'en' ? sub.keywords : '',
              sub.language,
              d.full_text || '',
              d.pdf_url || null,
              d.doi || null,
              d.start_page ?? null,
              d.end_page ?? null,
            ]
          );
          const article = artRes.rows[0];

          const auRes = await client.query<{ id: string }>(
            `INSERT INTO authors (full_name, affiliation, email)
             VALUES ($1,$2,$3) RETURNING id`,
            [sub.corresponding_author_name, sub.affiliation, sub.email]
          );
          await client.query(
            'INSERT INTO article_authors (article_id, author_id, author_order) VALUES ($1,$2,1)',
            [article.id, auRes.rows[0].id]
          );

          await client.query(
            `UPDATE article_submissions
             SET status = 'published', published_article_id = $1, reviewed_at = NOW(), reviewed_by = $2
             WHERE id = $3`,
            [article.id, req.user!.id, sub.id]
          );

          await client.query(
            `INSERT INTO editorial_reviews (submission_id, reviewer_id, old_status, decision, comments)
             VALUES ($1,$2,$3,'published',$4)`,
            [sub.id, req.user!.id, sub.status, `Published as article ${article.slug}`]
          );

          await logActivity(
            {
              userId: req.user!.id,
              action: 'PUBLISH_SUBMISSION',
              entityType: 'article',
              entityId: article.id,
              details: { submissionId: sub.id, issueId: d.issue_id },
              ipAddress: req.ip,
            },
            client
          );

          return article;
        }
      );

      if (!published) return next(notFound('Submission not found'));
      res.status(201).json({ article: published });
    } catch (err) {
      next(err);
    }
  }
);
