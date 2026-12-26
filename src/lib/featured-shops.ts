import { query } from '@/lib/db';

/**
 * Shops that category pages and related-shop links may feature: every shop
 * except those that show reviews whose origin Opinio has not recorded. Those
 * profiles stay in the full directory and in search, unchanged.
 */
export const FEATURED_SHOP_SQL = `b.slug IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM reviews r WHERE r.business_id = b.id AND r.status = 'published'
    AND r.content_origin IS DISTINCT FROM 'customer_submitted')`;

export const FEATURED_SHOP_COLUMNS =
  'b.slug, b.brand_name, b.category, b.legal_name, b.domain, b.phone, b.operating_area, b.logo_url';

export interface FeaturedShop {
  slug: string;
  brand_name: string;
  category: string;
  legal_name: string | null;
  domain: string | null;
  phone: string | null;
  operating_area: string | null;
  logo_url: string | null;
}

/**
 * The next shops of the same category in alphabetical order, wrapping around,
 * so internal links spread over the whole category instead of a fixed top six.
 */
export async function getRelatedShops(shop: { id: number; category: string; brand_name: string }, limit = 6): Promise<FeaturedShop[]> {
  const result = await query<FeaturedShop>(
    `SELECT ${FEATURED_SHOP_COLUMNS} FROM businesses b
     WHERE b.category = $1 AND b.id <> $2 AND ${FEATURED_SHOP_SQL}
     ORDER BY (b.brand_name > $3) DESC, b.brand_name ASC, b.id ASC
     LIMIT $4`,
    [shop.category, shop.id, shop.brand_name, limit]
  );
  return result.rows;
}
