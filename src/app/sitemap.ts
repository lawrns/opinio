import type { MetadataRoute } from 'next';
import { query } from '@/lib/db';
import { directoryPageHref } from '@/lib/directory-pagination';
import { getCategorySummaries, getDirectoryIndex } from '@/lib/directory-catalogue';
import { categoryPageHref } from '@/lib/directory-categories';
import { isIndexablePassport } from '@/lib/passport-facts';
import { blogSitemapEntries } from '@/lib/blog/sitemap-entries';

interface BusinessSitemapRow {
  slug: string;
  updated_at: Date | null;
  legal_name: string | null;
  rfc: string | null;
  phone: string | null;
  operating_area: string | null;
  published_reviews_count: number;
}

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const baseUrl = (envUrl && !envUrl.includes('fertilitylistings') ? envUrl : 'https://opinio.mx')
    .replace(/\/+$/, '');
  const businesses = await query<BusinessSitemapRow>(
    `SELECT b.slug, b.updated_at, b.legal_name, b.rfc, b.phone, b.operating_area,
            (SELECT COUNT(*)::int FROM reviews r WHERE r.business_id = b.id AND r.status = 'published') AS published_reviews_count
     FROM businesses b
     WHERE b.slug IS NOT NULL
       AND BTRIM(b.slug) <> ''
       AND b.slug <> 'locomotion'
     ORDER BY b.slug ASC`
  );
  const [{ totalPages }, categories] = await Promise.all([getDirectoryIndex(), getCategorySummaries()]);

  return [
    { url: baseUrl },
    { url: `${baseUrl}/directorio` },
    // GEO answer page for business-owner reviews/reputation prompts (issue #17).
    { url: `${baseUrl}/resenas-y-reputacion` },
    // Every real directory page, so crawlers can traverse the whole public
    // catalogue through the paginated directory as well as through /b/ links.
    ...Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) => ({
      url: `${baseUrl}${directoryPageHref(index + 2)}`,
    })),
    ...categories.flatMap(({ slug, totalPages: pages }) =>
      Array.from({ length: pages }, (_, index) => ({ url: `${baseUrl}${categoryPageHref(slug, index + 1)}` })),
    ),
    ...blogSitemapEntries(baseUrl),
    // Same rule as the passport's robots tag: a page without any identifying
    // fact or review is noindexed, so it is not declared here either.
    ...businesses.rows
      .filter((business) => isIndexablePassport(business, business.published_reviews_count))
      .map(({ slug, updated_at }) => ({
        url: `${baseUrl}/b/${slug}`,
        ...(updated_at ? { lastModified: updated_at } : {}),
      })),
  ];
}
