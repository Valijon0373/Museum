import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { env } from '../config/env.js';
import { badRequest } from '../utils/errors.js';

export type StorageBucket =
  | 'museum-media'
  | 'journal-pdfs'
  | 'journal-covers'
  | 'article-submissions'
  | 'tourism-media'
  | 'user-avatars';

export const BUCKET_CONFIG: Record<
  StorageBucket,
  { isPublic: boolean; allowedMimes: string[]; maxSizeMb: number }
> = {
  'museum-media': {
    isPublic: true,
    allowedMimes: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'],
    maxSizeMb: env.maxImageSizeMb,
  },
  'journal-covers': {
    isPublic: true,
    allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSizeMb: env.maxImageSizeMb,
  },
  'journal-pdfs': {
    isPublic: true,
    allowedMimes: ['application/pdf'],
    maxSizeMb: env.maxPdfSizeMb,
  },
  'article-submissions': {
    isPublic: false, // Private bucket — requires authorized role or signed URL
    allowedMimes: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
    maxSizeMb: env.maxSubmissionSizeMb,
  },
  'tourism-media': {
    isPublic: true,
    allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSizeMb: env.maxImageSizeMb,
  },
  'user-avatars': {
    isPublic: true,
    allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSizeMb: 5,
  },
};

export function ensureUploadDirs() {
  for (const bucket of Object.keys(BUCKET_CONFIG)) {
    const dir = path.join(env.uploadDir, bucket);
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function createBucketUploader(bucket: StorageBucket) {
  const cfg = BUCKET_CONFIG[bucket];
  const destDir = path.join(env.uploadDir, bucket);
  fs.mkdirSync(destDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, destDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
      const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
      cb(null, uniqueName);
    },
  });

  return multer({
    storage,
    limits: {
      fileSize: cfg.maxSizeMb * 1024 * 1024,
      files: 1,
    },
    fileFilter: (_req, file, cb) => {
      if (!cfg.allowedMimes.includes(file.mimetype)) {
        return cb(
          badRequest(
            `Unsupported file type (${file.mimetype}). Allowed: ${cfg.allowedMimes.join(', ')}`
          )
        );
      }
      cb(null, true);
    },
  });
}

export function classifyFileType(mime: string): 'image' | 'video' | 'pdf' | 'document' {
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime === 'application/pdf') return 'pdf';
  return 'document';
}
