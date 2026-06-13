import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/api/', '/workspace', '/settings', '/chat'] },
    ],
    sitemap: `${process.env.NEXT_PUBLIC_APP_URL || 'https://ai-workspace-os.vercel.app'}/sitemap.xml`,
  };
}
