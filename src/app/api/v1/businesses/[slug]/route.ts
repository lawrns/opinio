import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { publicCaseColumnsSql, toPublicCase, toPublicMessages } from '@/lib/case-access';
import {
  PUBLIC_REVIEW_STATUS,
  isPublicReview,
  publicReviewColumnsSql,
  toPublicReview,
} from '@/lib/public-reviews';

interface BusinessRow {
  id: number;
  slug: string;
  brand_name: string;
  legal_name: string | null;
  category: string;
  description: string | null;
  rfc: string | null;
  clee: string | null;
  phone: string | null;
  whatsapp: string | null;
  domain: string | null;
  logo_url: string | null;
  banner_url: string | null;
  operating_area: string | null;
  claimed: boolean;
  verified_level: string;
  trust_score: string | number;
  confidence_level: string;
  coverage_percentage: string | number;
  observed_orders_count: number;
  invited_orders_count: number;
  issues_per_thousand: string | number;
  resolution_rate: string | number;
  median_response_hours: string | number;
  reopen_rate: string | number;
  effective_reviews_count: number;
  created_at: string;
  updated_at: string;
}

interface IdentityRow {
  id: number;
  business_id: number;
  type: string;
  identifier: string;
  status: string;
  source: string | null;
  verified_at: string | null;
  metadata: Record<string, unknown>;
}

interface OfficialRecordRow {
  id: number;
  business_id: number;
  source_name: string;
  fact_title: string;
  fact_detail: string;
  record_date: string;
  source_url: string | null;
  retrieved_at: string;
}

interface ReviewRow {
  id: number;
  business_id: number;
  rating: number;
  title: string | null;
  body: string;
  author_name: string;
  verification_level: 'confirmed_payment' | 'confirmed_store_order' | 'reviewed_proof' | 'unverified_experience';
  score_weight: string | number;
  integrity_factor: string | number;
  product_name: string | null;
  status: string;
  upvotes: number;
  helpful_count: number;
  created_at: string;
  updated_at: string;
}

interface ReviewResponseRow {
  id: number;
  review_id: number;
  business_id: number;
  responder_name: string;
  response_text: string;
  created_at: string;
}

interface CaseRow {
  id: number;
  business_id: number;
  review_id: number | null;
  order_id: number | null;
  case_number: string;
  issue_category: string;
  customer_requested_remedy: string;
  status: string;
  is_consumer_confirmed: boolean;
  remedy_offered: string | null;
  resolution_summary: string | null;
  median_first_response_minutes: number;
  total_resolution_hours: string | number | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

interface CaseMessageRow {
  id: number;
  case_id: number;
  sender_type: 'consumer' | 'merchant' | 'mediator';
  sender_name: string;
  message: string;
  is_private: boolean;
  created_at: string;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  try {
    if (!slug) {
      return NextResponse.json(
        { success: false, error: 'Slug parameter is required' },
        { status: 400 }
      );
    }

    // 1. Fetch Business
    const bizRes = await query<BusinessRow>(
      'SELECT * FROM businesses WHERE slug = $1 LIMIT 1',
      [slug]
    );

    if (bizRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: `Negocio no encontrado con slug: ${slug}` },
        { status: 404 }
      );
    }

    const business = bizRes.rows[0];
    const businessId = business.id;

    // 2. Fetch parallel sub-resources
    const [identitiesRes, recordsRes, reviewsRes, responsesRes, casesRes, messagesRes] =
      await Promise.all([
        query<IdentityRow>(
          'SELECT * FROM identities WHERE business_id = $1 ORDER BY id ASC',
          [businessId]
        ),
        query<OfficialRecordRow>(
          'SELECT * FROM official_records WHERE business_id = $1 ORDER BY record_date DESC, id DESC',
          [businessId]
        ),
        // Public endpoint: published reviews only, without reviewer contact.
        query<ReviewRow>(
          `SELECT ${publicReviewColumnsSql()} FROM reviews WHERE business_id = $1 AND status = $2 ORDER BY created_at DESC`,
          [businessId, PUBLIC_REVIEW_STATUS]
        ),
        query<ReviewResponseRow>(
          'SELECT * FROM review_responses WHERE business_id = $1 ORDER BY created_at ASC',
          [businessId]
        ),
        query<CaseRow>(
          `SELECT ${publicCaseColumnsSql()} FROM resolution_cases WHERE business_id = $1 ORDER BY created_at DESC`,
          [businessId]
        ),
        query<CaseMessageRow>(
          `SELECT m.* FROM case_messages m
           INNER JOIN resolution_cases c ON c.id = m.case_id
           WHERE c.business_id = $1 AND m.is_private = false
           ORDER BY m.created_at ASC`,
          [businessId]
        ),
      ]);

    // Attach responses to reviews
    const responsesByReviewId = new Map<number, ReviewResponseRow[]>();
    for (const resp of responsesRes.rows) {
      const arr = responsesByReviewId.get(resp.review_id) || [];
      arr.push(resp);
      responsesByReviewId.set(resp.review_id, arr);
    }

    const publishedReviews = reviewsRes.rows.filter(isPublicReview);

    const reviewsWithResponses = publishedReviews.map((rev) => ({
      ...toPublicReview(rev),
      responses: responsesByReviewId.get(rev.id) || [],
    }));

    // Attach messages to cases
    const messagesByCaseId = new Map<number, CaseMessageRow[]>();
    for (const msg of messagesRes.rows) {
      const arr = messagesByCaseId.get(msg.case_id) || [];
      arr.push(msg);
      messagesByCaseId.set(msg.case_id, arr);
    }

    // Public endpoint: case projection without buyer contact fields, and only
    // non-private messages with buyer names replaced (see lib/case-access).
    const casesWithMessages = casesRes.rows.map((c) => ({
      ...toPublicCase(c),
      messages: toPublicMessages(messagesByCaseId.get(c.id) || []),
    }));

    const {
      trust_score: _trustScore,
      confidence_level: _confidenceLevel,
      coverage_percentage: _coveragePercentage,
      observed_orders_count: _observedOrdersCount,
      invited_orders_count: _invitedOrdersCount,
      issues_per_thousand: _issuesPerThousand,
      resolution_rate: _resolutionRate,
      median_response_hours: _medianResponseHours,
      reopen_rate: _reopenRate,
      effective_reviews_count: _effectiveReviewsCount,
      verified_level: _verifiedLevel,
      ...publicBusiness
    } = business;

    return NextResponse.json({
      success: true,
      business: publicBusiness,
      identities: identitiesRes.rows,
      official_records: recordsRes.rows,
      reviews: reviewsWithResponses,
      cases: casesWithMessages,
    });
  } catch (error) {
    console.error('[api/v1/businesses/[slug]] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Error al obtener los detalles del negocio' },
      { status: 500 }
    );
  }
}
