import type { MetadataRoute } from 'next';
import { ALL_CUSTOMS, PREFECTURES, isIndexableCustom } from '@/data';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  ).replace(/\/$/, '');

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${baseUrl}/calendar`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/local`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/glossary`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/zokushin`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/sources`, changeFrequency: 'monthly', priority: 0.7 },
  ];

  const prefecturePages: MetadataRoute.Sitemap = PREFECTURES.map((p) => ({
    url: `${baseUrl}/local/${p.code}`,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  const customPages: MetadataRoute.Sitemap = ALL_CUSTOMS.filter(isIndexableCustom).map((c) => ({
    url: `${baseUrl}/customs/${c.slug}`,
    changeFrequency: 'monthly',
    priority: c.tier === 'featured' ? 0.8 : 0.6,
  }));

  return [...staticPages, ...prefecturePages, ...customPages];
}
