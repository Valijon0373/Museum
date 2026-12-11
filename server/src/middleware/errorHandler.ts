import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { AppError } from '../utils/errors.js';
import { env } from '../config/env.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      details: err.details,
    });
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds maximum allowed size.'
        : err.message;
    return res.status(400).json({ error: message, code: 'UPLOAD_ERROR' });
  }

  // PostgreSQL unique/constraint errors without leaking internal schema details
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const pgCode = (err as { code?: string }).code;
    if (pgCode === '23505') {
      return res.status(409).json({
        error: 'A record with the same unique identifier already exists.',
        code: 'DUPLICATE_RECORD',
      });
    }
    if (pgCode === '23503') {
      return res.status(400).json({
        error: 'Referenced record does not exist or cannot be removed while in use.',
        code: 'REFERENCE_ERROR',
      });
    }
    if (pgCode === '23514') {
      return res.status(400).json({
        error: 'Data violates a database integrity constraint.',
        code: 'CONSTRAINT_ERROR',
      });
    }
  }

  console.error('[ServerError]', err);
  return res.status(500).json({
    error:
      env.nodeEnv === 'development' && err instanceof Error
        ? err.message
        : 'An unexpected server error occurred.',
    code: 'INTERNAL_SERVER_ERROR',
  });
}
