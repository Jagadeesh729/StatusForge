import { MetadataRoute } from 'next';
import { db } from '@/lib/db';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const orgs = await db.organization.findMany({
    select: { slug: true, updatedAt: true },
  });

  const orgUrls = orgs.map((org) => ({
    url: `https://statusforge.com/org/${org.slug}`,
    lastModified: org.updatedAt,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  return [
    {
      url: 'https://statusforge.com',
      lastModified: new Date(),
      changeFrequency: 'yearly' as const,
      priority: 1.0,
    },
    ...orgUrls,
  ];
}
