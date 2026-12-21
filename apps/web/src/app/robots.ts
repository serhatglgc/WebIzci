import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/history', '/scans/'],
    },
    sitemap: 'https://webizci.com/sitemap.xml',
    host: 'https://webizci.com',
  };
}
