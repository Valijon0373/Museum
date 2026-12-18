import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { createSignedFileToken, verifySignedFileToken } from '../utils/signedUrl.js';
import { generateCode, slugify } from '../utils/codes.js';

const app = createApp();

describe('Security & Utility Tests', () => {
  it('generates unique prefixed codes and clean slugs', () => {
    const code1 = generateCode('LAZ');
    const code2 = generateCode('LAZ');
    expect(code1).toMatch(/^LAZ-\d{4}-[0-9A-F]{6}$/);
    expect(code1).not.toEqual(code2);
    expect(slugify('Lazgi & Avesto Merosi!')).toBe('lazgi-avesto-merosi');
  });

  it('validates HMAC signed private file tokens and rejects tampering or expiry', () => {
    const path = 'article-submissions/sample-manuscript.pdf';
    const { expires, signature } = createSignedFileToken(path, 300);

    expect(verifySignedFileToken(path, expires, signature)).toBe(true);
    expect(verifySignedFileToken('article-submissions/other.pdf', expires, signature)).toBe(false);
    expect(verifySignedFileToken(path, expires - 1000, signature)).toBe(false);
    expect(verifySignedFileToken(path, expires, 'tampered_signature')).toBe(false);
  });

  it('blocks unauthenticated access to all Admin and Editorial Moderation endpoints', async () => {
    const protectedEndpoints = [
      { method: 'get' as const, path: '/api/admin/dashboard' },
      { method: 'get' as const, path: '/api/admin/users' },
      { method: 'get' as const, path: '/api/admin/activity-logs' },
      { method: 'get' as const, path: '/api/journal/submissions' },
      { method: 'post' as const, path: '/api/journal/issues' },
      { method: 'post' as const, path: '/api/journal/articles' },
    ];

    for (const ep of protectedEndpoints) {
      const res = await request(app)[ep.method](ep.path);
      expect(res.status).toBe(401);
    }
  });

  it('returns 404 for removed museum and tourism API endpoints', async () => {
    const museumRes = await request(app).get('/api/museum/artifacts');
    expect(museumRes.status).toBe(404);

    const tourismRes = await request(app).get('/api/tourism/packages');
    expect(tourismRes.status).toBe(404);

    const bookingRes = await request(app).post('/api/tourism/bookings').send({});
    expect(bookingRes.status).toBe(404);
  });

  it('serves robots.txt disallowing admin and private storage routes', async () => {
    const res = await request(app).get('/robots.txt');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Disallow: /admin');
    expect(res.text).toContain('Disallow: /api/storage/private');
  });
});
