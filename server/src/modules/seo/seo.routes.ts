import { Router } from 'express';
import { env } from '../../config/env.js';
import { query } from '../../db/pool.js';

export const seoRouter = Router();

const LANGS = ['uz', 'ru', 'en'];

seoRouter.get('/robots.txt', (_req, res) => {
  res.type('text/plain');
  res.send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/admin',
      'Disallow: /api/storage/private',
      `Sitemap: ${env.apiBaseUrl}/sitemap.xml`,
    ].join('\n')
  );
});

seoRouter.get('/sitemap.xml', async (_req, res, next) => {
  try {
    const base = env.clientUrl.replace(/\/$/, '');
    const staticPaths = [
      '',
      '/museum',
      '/museum/lazgi',
      '/museum/avesto',
      '/museum/exhibitions',
      '/museum/artifacts',
      '/museum/gallery',
      '/museum/virtual-tour',
      '/journal',
      '/journal/about',
      '/journal/editorial-board',
      '/journal/issues',
      '/journal/articles',
      '/journal/submit',
      '/journal/publishing-ethics',
      '/tourism',
      '/tourism/packages',
      '/tourism/booking',
    ];

    const [artifactsRes, issuesRes, articlesRes, packagesRes] = await Promise.all([
      query<{ slug: string; updated_at: string }>(
        `SELECT slug, updated_at FROM artifacts WHERE status = 'published'`
      ),
      query<{ slug: string; updated_at: string }>(
        `SELECT slug, updated_at FROM journal_issues WHERE status = 'published'`
      ),
      query<{ slug: string; updated_at: string }>(
        `SELECT slug, updated_at FROM articles WHERE status = 'published'`
      ),
      query<{ slug: string; updated_at: string }>(
        `SELECT slug, updated_at FROM tour_packages WHERE status = 'published'`
      ),
    ]);

    const urls: string[] = [];

    const addLocalizedUrl = (pathSuffix: string, lastmod?: string) => {
      for (const lang of LANGS) {
        const loc = `${base}/${lang}${pathSuffix}`;
        const alternates = LANGS.map(
          (l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${base}/${l}${pathSuffix}" />`
        ).join('\n');
        urls.push(
          `  <url>\n    <loc>${loc}</loc>\n${lastmod ? `    <lastmod>${new Date(lastmod).toISOString()}</lastmod>\n` : ''}${alternates}\n  </url>`
        );
      }
    };

    for (const p of staticPaths) addLocalizedUrl(p);
    for (const a of artifactsRes.rows) addLocalizedUrl(`/museum/artifacts/${a.slug}`, a.updated_at);
    for (const i of issuesRes.rows) addLocalizedUrl(`/journal/issues/${i.slug}`, i.updated_at);
    for (const ar of articlesRes.rows) addLocalizedUrl(`/journal/articles/${ar.slug}`, ar.updated_at);
    for (const pk of packagesRes.rows) addLocalizedUrl(`/tourism/packages/${pk.slug}`, pk.updated_at);

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  } catch (err) {
    next(err);
  }
});
