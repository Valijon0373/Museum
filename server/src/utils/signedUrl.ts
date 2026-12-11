import crypto from 'crypto';
import { env } from '../config/env.js';

/**
 * Generates an HMAC-signed expiring URL for private storage files
 * (e.g., `article-submissions` manuscripts) so unauthorized users cannot access them.
 */
export function createSignedFileToken(filePath: string, expiresInSeconds = 900): {
  expires: number;
  signature: string;
} {
  const expires = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const payload = `${filePath}:${expires}`;
  const signature = crypto
    .createHmac('sha256', env.fileSigningSecret)
    .update(payload)
    .digest('hex');
  return { expires, signature };
}

export function verifySignedFileToken(
  filePath: string,
  expires: number,
  signature: string
): boolean {
  if (!Number.isFinite(expires) || expires < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const payload = `${filePath}:${expires}`;
  const expected = crypto
    .createHmac('sha256', env.fileSigningSecret)
    .update(payload)
    .digest('hex');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function buildSignedDownloadUrl(mediaId: string, filePath: string, expiresInSeconds = 900) {
  const { expires, signature } = createSignedFileToken(filePath, expiresInSeconds);
  return `${env.apiBaseUrl}/api/storage/private/${mediaId}?expires=${expires}&sig=${signature}`;
}
