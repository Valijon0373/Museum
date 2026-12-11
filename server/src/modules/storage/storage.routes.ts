import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import { env } from '../../config/env.js';
import { query } from '../../db/pool.js';
import { requireAuth, requireRoles } from '../../middleware/auth.js';
import {
  BUCKET_CONFIG,
  classifyFileType,
  createBucketUploader,
  StorageBucket,
} from '../../middleware/upload.js';
import { logActivity } from '../../utils/audit.js';
import { badRequest, forbidden, notFound } from '../../utils/errors.js';
import { buildSignedDownloadUrl, verifySignedFileToken } from '../../utils/signedUrl.js';

export const storageRouter = Router();

const PUBLIC_BUCKETS: StorageBucket[] = [
  'museum-media',
  'journal-pdfs',
  'journal-covers',
  'tourism-media',
  'user-avatars',
];

const BUCKET_ALLOWED_ROLES: Record<StorageBucket, string[]> = {
  'museum-media': ['super_admin', 'museum_admin', 'content_editor'],
  'journal-covers': ['super_admin', 'journal_editor', 'content_editor'],
  'journal-pdfs': ['super_admin', 'journal_editor'],
  'article-submissions': ['super_admin', 'journal_editor'],
  'tourism-media': ['super_admin', 'tourism_manager', 'content_editor'],
  'user-avatars': ['super_admin', 'museum_admin', 'journal_editor', 'tourism_manager', 'content_editor'],
};

storageRouter.post('/upload/:bucket', requireAuth, (req, res, next) => {
  const bucket = req.params.bucket as StorageBucket;
  if (!(bucket in BUCKET_CONFIG)) {
    return next(badRequest('Invalid storage bucket'));
  }

  const allowed = BUCKET_ALLOWED_ROLES[bucket];
  const hasPermission =
    req.user!.roles.includes('super_admin') ||
    req.user!.roles.some((r) => allowed.includes(r));
  if (!hasPermission) {
    return next(forbidden('You do not have permission to upload to this bucket'));
  }

  const uploader = createBucketUploader(bucket).single('file');
  uploader(req, res, async (err) => {
    if (err) return next(err);
    if (!req.file) return next(badRequest('No file uploaded'));

    try {
      const relativePath = `${bucket}/${req.file.filename}`;
      const cfg = BUCKET_CONFIG[bucket];
      const fileType = classifyFileType(req.file.mimetype);
      const altText = typeof req.body?.altText === 'string' ? req.body.altText.slice(0, 300) : '';
      const category = typeof req.body?.category === 'string' ? req.body.category.slice(0, 80) : 'general';

      const inserted = await query<{ id: string }>(
        `INSERT INTO media (bucket, file_name, file_path, file_type, mime_type, file_size, alt_text, category, is_public, uploaded_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         RETURNING id`,
        [
          bucket,
          req.file.originalname.slice(0, 255),
          relativePath,
          fileType,
          req.file.mimetype,
          req.file.size,
          altText,
          category,
          cfg.isPublic,
          req.user!.id,
        ]
      );

      await logActivity({
        userId: req.user!.id,
        action: 'UPLOAD_MEDIA',
        entityType: 'media',
        entityId: inserted.rows[0].id,
        details: { bucket, fileName: req.file.originalname, mimeType: req.file.mimetype, size: req.file.size },
        ipAddress: req.ip,
      });

      const url = cfg.isPublic
        ? `/uploads/${relativePath}`
        : buildSignedDownloadUrl(inserted.rows[0].id, relativePath);

      res.status(201).json({
        id: inserted.rows[0].id,
        bucket,
        fileName: req.file.originalname,
        filePath: relativePath,
        fileType,
        mimeType: req.file.mimetype,
        fileSize: req.file.size,
        url,
      });
    } catch (dbErr) {
      // Remove orphan file on DB error
      fs.unlink(req.file.path, () => {});
      next(dbErr);
    }
  });
});

// Generate a short-lived signed URL for an authorized editor to download a private manuscript
storageRouter.post(
  '/signed-url/:mediaId',
  requireAuth,
  requireRoles('super_admin', 'journal_editor'),
  async (req, res, next) => {
    try {
      const m = await query<{ id: string; file_path: string; file_name: string }>(
        'SELECT id, file_path, file_name FROM media WHERE id = $1',
        [req.params.mediaId]
      );
      if (!m.rows[0]) return next(notFound('File not found'));
      const url = buildSignedDownloadUrl(m.rows[0].id, m.rows[0].file_path, 900);
      res.json({ url, expiresInSeconds: 900, fileName: m.rows[0].file_name });
    } catch (err) {
      next(err);
    }
  }
);

// Serve private files ONLY via valid HMAC signature (expires in 15m)
storageRouter.get('/private/:mediaId', async (req, res, next) => {
  try {
    const expires = Number(req.query.expires);
    const sig = String(req.query.sig || '');
    const m = await query<{ file_path: string; file_name: string; mime_type: string }>(
      'SELECT file_path, file_name, mime_type FROM media WHERE id = $1',
      [req.params.mediaId]
    );
    if (!m.rows[0]) return next(notFound('File not found'));

    const valid = verifySignedFileToken(m.rows[0].file_path, expires, sig);
    if (!valid) return next(forbidden('Invalid or expired download signature'));

    const absPath = path.resolve(env.uploadDir, m.rows[0].file_path);
    if (!absPath.startsWith(path.resolve(env.uploadDir)) || !fs.existsSync(absPath)) {
      return next(notFound('File missing on storage'));
    }

    res.setHeader('Content-Type', m.rows[0].mime_type);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${m.rows[0].file_name.replace(/["\r\n]/g, '')}"`
    );
    fs.createReadStream(absPath).pipe(res);
  } catch (err) {
    next(err);
  }
});

// List public gallery media (never exposes private `article-submissions`)
storageRouter.get('/gallery', async (req, res, next) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const fileType = typeof req.query.fileType === 'string' ? req.query.fileType : undefined;

    const params: unknown[] = [];
    const conditions = [`is_public = TRUE`, `bucket = 'museum-media'`];

    if (category && category !== 'all') {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }
    if (fileType && fileType !== 'all') {
      params.push(fileType);
      conditions.push(`file_type = $${params.length}`);
    }

    const result = await query(
      `SELECT id, bucket, file_name, file_path, file_type, mime_type, file_size, alt_text, category, created_at
       FROM media
       WHERE ${conditions.join(' AND ')}
       ORDER BY created_at DESC
       LIMIT 120`,
      params
    );

    const items = result.rows.map((r) => ({
      ...r,
      url: `/uploads/${r.file_path}`,
    }));

    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// Delete media (Admin only)
storageRouter.delete(
  '/:id',
  requireAuth,
  requireRoles('super_admin', 'museum_admin', 'journal_editor', 'tourism_manager'),
  async (req, res, next) => {
    try {
      const m = await query<{ id: string; file_path: string; bucket: string }>(
        'DELETE FROM media WHERE id = $1 RETURNING id, file_path, bucket',
        [req.params.id]
      );
      if (!m.rows[0]) return next(notFound('Media not found'));

      const absPath = path.resolve(env.uploadDir, m.rows[0].file_path);
      if (absPath.startsWith(path.resolve(env.uploadDir)) && fs.existsSync(absPath)) {
        fs.unlinkSync(absPath);
      }

      await logActivity({
        userId: req.user!.id,
        action: 'DELETE_MEDIA',
        entityType: 'media',
        entityId: m.rows[0].id,
        details: { bucket: m.rows[0].bucket },
        ipAddress: req.ip,
      });

      res.json({ deleted: true });
    } catch (err) {
      next(err);
    }
  }
);

export { PUBLIC_BUCKETS };
