import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { SUPPORTED_LANGS } from '@/lib/utils';

interface SeoProps {
  title: string;
  description?: string;
  image?: string;
  type?: 'website' | 'article';
  jsonLd?: Record<string, unknown>;
}

const SITE_URL = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '');

export function useSeo({ title, description, image, type = 'website', jsonLd }: SeoProps) {
  const location = useLocation();

  useEffect(() => {
    const fullTitle = `${title} | LAZGI & AVESTO MUSEUM`;
    document.title = fullTitle;

    const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    if (description) {
      setMeta('name', 'description', description);
      setMeta('property', 'og:description', description);
    }
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:url', `${SITE_URL}${location.pathname}`);
    if (image) {
      const absImage = image.startsWith('http') ? image : `${SITE_URL}${image}`;
      setMeta('property', 'og:image', absImage);
    }

    // Canonical URL
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', `${SITE_URL}${location.pathname}`);

    // hreflang alternates for multilingual SEO (/uz/..., /ru/..., /en/...)
    document.querySelectorAll('link[data-seo-hreflang="true"]').forEach((n) => n.remove());
    const stripped = location.pathname.replace(/^\/(uz|ru|en)(?=\/|$)/, '');
    for (const lang of SUPPORTED_LANGS) {
      const link = document.createElement('link');
      link.setAttribute('rel', 'alternate');
      link.setAttribute('hreflang', lang);
      link.setAttribute('href', `${SITE_URL}/${lang}${stripped}`);
      link.setAttribute('data-seo-hreflang', 'true');
      document.head.appendChild(link);
    }

    // Optional Schema.org JSON-LD
    const existingScript = document.getElementById('seo-json-ld');
    if (existingScript) existingScript.remove();
    if (jsonLd) {
      const script = document.createElement('script');
      script.id = 'seo-json-ld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
  }, [title, description, image, type, location.pathname, jsonLd]);
}
