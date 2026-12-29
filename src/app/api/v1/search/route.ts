import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { categoryGroupSql, findCategoryGroup, normalizeCategorySearch, normalizedCategorySql } from '@/lib/category-groups';

interface BusinessSearchRow {
  id: number;
  slug: string;
  brand_name: string;
  legal_name: string | null;
  category: string;
  domain: string | null;
  logo_url: string | null;
  operating_area: string | null;
  claimed: boolean;
  total_count: number;
  review_count: number;
  average_rating: string | number | null;
}

// Mexican RFC: 3-4 letters (incl. Ñ and &), 6-digit date, 3-char homoclave.
const RFC_PATTERN = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/;

export function normalizeRfcQuery(q: string): string | null {
  const normalized = q.replace(/[\s-]/g, '').toUpperCase();
  return RFC_PATTERN.test(normalized) ? normalized : null;
}

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const q = (params.get('q') || '').trim().slice(0, 200);
    const category = params.get('category')?.trim();
    const minimum = Number(params.get('rating') || 0);
    const minRating = Number.isFinite(minimum) && minimum >= 0 && minimum <= 5 ? minimum : 0;
    const connected = params.get('connected') === '1';
    const exactSlug = params.get('slug')?.trim().toLowerCase() || null;
    const sort = params.get('sort');
    const order = sort === 'rating'
      ? 'stats.average_rating DESC NULLS LAST, stats.review_count DESC'
      : 'stats.review_count DESC, stats.average_rating DESC NULLS LAST';
    const rawLimit = params.get('limit');
    const parsedLimit = rawLimit === null ? 50 : Number.parseInt(rawLimit, 10);
    const limit = Number.isFinite(parsedLimit) && parsedLimit >= 1 ? Math.min(50, parsedLimit) : 50;
    const rawOffset = params.get('offset');
    const parsedOffset = rawOffset === null ? 0 : Number.parseInt(rawOffset, 10);
    const offset = Number.isFinite(parsedOffset) && parsedOffset >= 0 ? parsedOffset : 0;
    const categoryFilter = category && category !== 'Todos' ? category : null;
    const categoryGroup = findCategoryGroup(categoryFilter);
    const categoryValue = categoryFilter ? categoryGroup?.slug ?? normalizeCategorySearch(categoryFilter) : null;
    const cleanDomain = q.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/.*$/, '').toLowerCase();
    const phoneDigits = q.replace(/\D/g, '');
    const cleanPhone = phoneDigits.length >= 7 ? phoneDigits.replace(/^52(?=\d{10}$)/, '') : '';
    // RFC-shaped queries match exactly (normalized), never fuzzily: a seller's RFC
    // must not surface an unrelated business via phone/ILIKE substring overlap.
    const exactRfc = normalizeRfcQuery(q);
    const textFilter = exactRfc
      ? `(UPPER(b.rfc) = $9::text AND $1::text IS NOT NULL AND $2::text IS NOT NULL AND $3::text IS NOT NULL
        AND $4::text IS NOT NULL AND $5::text IS NOT NULL)`
      : `($1 = '' OR b.brand_name ILIKE $2 OR b.slug ILIKE $2 OR b.legal_name ILIKE $2
        OR b.category ILIKE $2 OR b.domain ILIKE $3 OR b.rfc ILIKE $2
        OR ($4 != '' AND (regexp_replace(b.phone, '[^0-9]', '', 'g') LIKE $5
          OR regexp_replace(b.whatsapp, '[^0-9]', '', 'g') LIKE $5))
        OR EXISTS (SELECT 1 FROM identities i WHERE i.business_id = b.id AND i.identifier ILIKE $2))
        AND $9::text IS NULL`;
    const result = await query<BusinessSearchRow>(`
      SELECT b.id, b.slug, b.brand_name, b.legal_name, b.category, b.domain, b.logo_url,
             b.operating_area, b.claimed,
             stats.review_count, ROUND(stats.average_rating, 1) AS average_rating,
             COUNT(*) OVER()::int AS total_count
      FROM businesses b
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS review_count, AVG(r.rating) AS average_rating
        FROM reviews r
        WHERE r.business_id = b.id AND r.status = 'published'
      ) stats ON true
      WHERE ${textFilter}
      AND ($6::text IS NULL OR CASE WHEN $13::boolean THEN ${categoryGroupSql('b.category')} = $6
        ELSE strpos(${normalizedCategorySql('b.category')}, $6) > 0 END)
      AND ($7::numeric = 0 OR stats.average_rating >= $7)
      AND ($8::boolean = false OR b.observed_orders_count > 0)
      AND ($12::text IS NULL OR lower(b.slug) = $12)
      ORDER BY ${order}, b.id ASC
      LIMIT $10 OFFSET $11`, [q, `%${q}%`, `%${cleanDomain}%`, cleanPhone, `%${cleanPhone}%`, categoryValue, minRating, connected, exactRfc, limit, offset, exactSlug, Boolean(categoryGroup)]);
    const results = result.rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      brand_name: row.brand_name,
      legal_name: row.legal_name,
      category: row.category,
      domain: row.domain,
      logo_url: row.logo_url,
      operating_area: row.operating_area,
      claimed: row.claimed,
      review_count: row.review_count,
      average_rating: row.average_rating === null ? null : Number(row.average_rating),
    }));
    return NextResponse.json({
      success: true,
      query: q,
      total_results: result.rows[0]?.total_count || 0,
      results,
    });
  } catch (error) {
    console.error('[api/v1/search] Error:', error);
    return NextResponse.json({ success: false, error: 'No pudimos cargar los comercios. Intenta de nuevo.', results: [] }, { status: 500 });
  }
}
