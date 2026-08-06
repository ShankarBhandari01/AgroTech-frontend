import type { MetadataRoute } from 'next';

const BASE_URL = 'https://farmerxential.com';

// Crawlers may index the public marketing pages; the authenticated app and the proxy are off-limits.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/dashboard/', '/api/'],
    },
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}
