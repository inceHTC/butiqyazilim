import { useEffect } from 'react';

export const SITE_NAME = 'Butiq Yazılım';
export const SITE_URL = 'https://butiqyazilim.com.tr';
const DEFAULT_IMAGE = `${SITE_URL}/kurumsal1.jpg`;

const DEFAULT_DESCRIPTION =
  'Kurumsal web sitesi, e-ticaret sitesi ve özel yazılım geliştirme. İşletmenize özel, hızlı ve mobil uyumlu web siteleri uygun fiyatlarla.';

interface SEOOptions {
  title: string;
  description?: string;
  path?: string;
  image?: string;
  /** Arama motorlarının sayfayı dizine eklememesi için (ör. 404). */
  noindex?: boolean;
}

export interface ResolvedSEO {
  title: string;
  description: string;
  url: string;
  image: string;
  noindex: boolean;
}

/**
 * Derleme sırasındaki ön render (scripts/prerender.mjs) için: sunucuda render
 * edilen sayfanın SEO bilgileri buraya yazılır ve HTML <head>'ine işlenir.
 */
export const ssrHead: { current: ResolvedSEO | null } = { current: null };

function resolve({ title, description = DEFAULT_DESCRIPTION, path = '', image = DEFAULT_IMAGE, noindex = false }: SEOOptions): ResolvedSEO {
  return {
    title: `${title} | ${SITE_NAME}`,
    description,
    url: `${SITE_URL}${path}`,
    image,
    noindex,
  };
}

function updateMeta(selector: string, content: string) {
  const el = document.querySelector<HTMLMetaElement>(selector);
  if (el) el.setAttribute('content', content);
}

function updateLink(rel: string, href: string) {
  const el = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (el) el.setAttribute('href', href);
}

export function useSEO(options: SEOOptions) {
  const seo = resolve(options);

  if (typeof window === 'undefined') {
    ssrHead.current = seo;
  }

  const { title, description, url, image, noindex } = seo;

  useEffect(() => {
    document.title = title;

    updateMeta('meta[name="description"]', description);
    updateMeta('meta[name="title"]', title);
    updateMeta('meta[name="robots"]', noindex ? 'noindex, follow' : 'index, follow');

    updateMeta('meta[property="og:title"]', title);
    updateMeta('meta[property="og:description"]', description);
    updateMeta('meta[property="og:url"]', url);
    updateMeta('meta[property="og:image"]', image);

    updateMeta('meta[name="twitter:title"]', title);
    updateMeta('meta[name="twitter:description"]', description);
    updateMeta('meta[name="twitter:image"]', image);
    updateMeta('meta[name="twitter:url"]', url);

    updateLink('canonical', url);
  }, [title, description, url, image, noindex]);
}
