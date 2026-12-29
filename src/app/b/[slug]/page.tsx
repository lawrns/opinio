import React from 'react';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronDown,
  Globe,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { BrandLogo } from '@/components/BrandLogo';
import { PassportReviewsList, ReviewItem } from '@/components/passport/PassportReviewsList';
import { StarRating, ratingSentimentLabel } from '@/components/StarRating';
import { PassportActionButtons } from '@/components/passport/PassportActionButtons';
import { RegisteredFacts } from '@/components/passport/RegisteredFacts';
import { query } from '@/lib/db';
import { getRelatedShops } from '@/lib/featured-shops';
import { isIndexablePassport } from '@/lib/passport-facts';
import { passportMetadata } from '@/lib/passport-metadata';
import { buildBuyerFaq } from '@/lib/passport-buyer-faq';
import { factStatus, type IdentityEvidenceRow } from '@/lib/passport-evidence';
import { publicCaseColumnsSql } from '@/lib/case-access';
import { toPublicReview } from '@/lib/public-reviews';

interface BusinessDbRow {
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

interface CaseDbRow {
  id: number;
  case_number: string;
  issue_category: string;
  customer_requested_remedy: string;
  status: string;
  is_consumer_confirmed: boolean;
  remedy_offered: string | null;
  resolution_summary: string | null;
  median_first_response_minutes: number;
  total_resolution_hours: number | null;
  created_at: string;
  resolved_at: string | null;
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const revalidate = 60; // Refresh every minute

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const baseUrl = envUrl && !envUrl.includes('fertilitylistings') ? envUrl : 'https://opinio.mx';

  try {
    const res = await query<BusinessDbRow & { published_reviews_count: number }>(
      `SELECT b.*, (SELECT COUNT(*)::int FROM reviews r WHERE r.business_id = b.id AND r.status = 'published') AS published_reviews_count
       FROM businesses b WHERE b.slug = $1 LIMIT 1`,
      [slug]
    );

    if (res.rows.length === 0) {
      return {
        title: 'Comercio no encontrado | Opinio México',
        description: 'Este comercio no está registrado en Opinio México.',
      };
    }

    const b = res.rows[0];
    const { title, description } = passportMetadata(b);
    const canonicalUrl = `${baseUrl}/b/${slug}`;
    const ogImageUrl = `${baseUrl}/b/${slug}/opengraph-image`;

    return {
      title,
      description,
      // An empty record answers no search: it stays public, out of the index.
      ...(isIndexablePassport(b, b.published_reviews_count) ? {} : { robots: { index: false, follow: true } }),
      keywords: [
        `${b.brand_name} es confiable`,
        `es confiable ${b.brand_name}`,
        `opiniones ${b.brand_name}`,
        `quejas ${b.brand_name}`,
        `quejas ${b.brand_name} profeco`,
        `es seguro comprar en ${b.brand_name}`,
        `rfc ${b.brand_name}`,
        `opinio mexico`,
        b.brand_name,
      ],
      alternates: {
        canonical: canonicalUrl,
      },
      openGraph: {
        title,
        description,
        url: canonicalUrl,
        siteName: 'Opinio.mx',
        locale: 'es_MX',
        type: 'website',
        images: [
          {
            url: ogImageUrl,
            width: 1200,
            height: 630,
            alt: `Opiniones sobre ${b.brand_name} en Opinio México`,
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [ogImageUrl],
      },
    };
  } catch (error) {
    console.error('[generateMetadata] Error querying business:', error);
    return {
      title: 'Comercio no disponible | Opinio México',
      description: 'No pudimos cargar la información de este comercio en Opinio México.',
    };
  }
}

export default async function BusinessPassportPage({ params }: PageProps) {
  const { slug } = await params;

  if (slug === 'locomotion') {
    redirect('/b/locomotion-is');
  }

  // 1. Fetch Business Details
  const bRes = await query<BusinessDbRow>(
    `SELECT * FROM businesses WHERE slug = $1 LIMIT 1`,
    [slug]
  );

  if (bRes.rows.length === 0) {
    notFound();
  }

  const business = bRes.rows[0];

  // 2. Fetch Published Reviews, Identities & Resolution Cases for truthful buyer FAQ
  const [idRes, revRes, caseRes] = await Promise.all([
    query<IdentityEvidenceRow>(
      `SELECT type, identifier, status, source FROM identities WHERE business_id = $1 ORDER BY id ASC`,
      [business.id]
    ),
    query<ReviewItem>(
      `SELECT
        r.id, r.rating, r.title, r.body, r.author_name,
        r.verification_level, r.product_name, r.created_at,
        COALESCE(ac.author_review_count, 1)::int AS author_review_count,
        rr.responder_name, rr.response_text, rr.created_at as response_created_at
       FROM reviews r
       LEFT JOIN LATERAL (
         SELECT COUNT(*)::int AS author_review_count
         FROM reviews r2
         WHERE (
           (r.author_masked_contact IS NOT NULL AND r2.author_masked_contact = r.author_masked_contact)
           OR (r.author_masked_contact IS NULL AND r2.author_name = r.author_name)
         )
         AND r2.status = 'published'
       ) ac ON true
       LEFT JOIN LATERAL (
         SELECT responder_name, response_text, created_at
         FROM review_responses
         WHERE review_id = r.id
         ORDER BY created_at DESC, id DESC
         LIMIT 1
       ) rr ON true
       WHERE r.business_id = $1 AND r.status = 'published'
       ORDER BY r.created_at DESC, r.id DESC`,
      [business.id]
    ),
    query<CaseDbRow>(
      `SELECT ${publicCaseColumnsSql()} FROM resolution_cases WHERE business_id = $1 ORDER BY created_at DESC`,
      [business.id]
    ),
  ]);

  // Defense in depth: the query selects no contact column; strip it anyway.
  const reviews = revRes.rows.map(toPublicReview);
  const cases = caseRes.rows;
  const averageRating = reviews.length
    ? reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length
    : null;
  // Profiles with reviews keep their page as it is.
  const relatedShops = reviews.length === 0 ? await getRelatedShops(business) : [];
  const rfcEvidence = factStatus({ type: 'rfc', value: business.rfc }, idRes.rows);

  const envPageUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const baseUrl = envPageUrl && !envPageUrl.includes('fertilitylistings') ? envPageUrl : 'https://opinio.mx';
  const canonicalUrl = `${baseUrl}/b/${business.slug}`;
  const logoAbsoluteUrl = business.logo_url ? `${baseUrl}${business.logo_url}` : undefined;
  const { title: pageMetaTitle, description: pageMetaDescription } = passportMetadata(business);

  // Single source for visible buyer Q&A and FAQPage JSON-LD (SEO-GEO-001 / JEV-001).
  const buyerFaq = buildBuyerFaq({
    brandName: business.brand_name,
    legalName: business.legal_name,
    rfc: business.rfc,
    rfcLabel: rfcEvidence.label,
    domain: business.domain,
    reviewsCount: reviews.length,
    averageRating,
    casesCount: cases.length,
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${canonicalUrl}#organization`,
        name: business.brand_name,
        ...(business.legal_name ? { legalName: business.legal_name } : {}),
        url: business.domain
          ? business.domain.startsWith('http')
            ? business.domain
            : `https://${business.domain}`
          : canonicalUrl,
        logo: logoAbsoluteUrl,
        taxID: business.rfc || undefined,
        telephone: business.phone && /\d/.test(business.phone) ? business.phone : undefined,
        description: `Opiniones publicadas, quejas y datos registrados sobre ${business.brand_name} en Opinio México; categoría: ${business.category}.`,
        ...(averageRating !== null && reviews.length > 0
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: averageRating.toFixed(1),
                reviewCount: reviews.length,
                bestRating: '5',
                worstRating: '1',
              },
              review: reviews.slice(0, 10).map((r) => ({
                '@type': 'Review',
                ...(r.author_name && r.author_name.trim()
                  ? {
                      author: {
                        '@type': 'Person',
                        name: r.author_name,
                      },
                    }
                  : {}),
                datePublished: r.created_at
                  ? new Date(r.created_at).toISOString().split('T')[0]
                  : undefined,
                reviewRating: {
                  '@type': 'Rating',
                  ratingValue: r.rating,
                  bestRating: '5',
                  worstRating: '1',
                },
                reviewBody: r.body,
              })),
            }
          : {}),
      },
      {
        '@type': 'WebPage',
        '@id': canonicalUrl,
        url: canonicalUrl,
        name: pageMetaTitle,
        description: pageMetaDescription,
        inLanguage: 'es-MX',
        isPartOf: {
          '@type': 'WebSite',
          '@id': `${baseUrl}#website`,
          name: 'Opinio México',
          url: baseUrl,
        },
        about: {
          '@id': `${canonicalUrl}#organization`,
        },
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['#preguntas-comprador', '#opiniones'],
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Inicio',
            item: baseUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Directorio de Empresas',
            item: `${baseUrl}/directorio`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: business.brand_name,
            item: canonicalUrl,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#faq`,
        mainEntity: buyerFaq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  };

  const formattedReviewCount = reviews.length.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  return (
    <div className="flex min-h-screen flex-col bg-op-canvas font-sans text-op-ink selection:bg-op-green-border selection:text-op-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <Navbar />

      <main id="contenido" tabIndex={-1} className="flex-1 bg-op-canvas pb-16">
        {/* 1. Header: Logo, name, category, domain + one-line status */}
        <header className="border-b border-op-border bg-op-sheet py-6 sm:py-8">
          <div className="op-container space-y-4">
            <div className="flex items-start gap-3.5 sm:gap-4">
              <BrandLogo
                name={business.brand_name}
                src={business.logo_url}
                category={business.category}
                sizeClass="size-14 sm:size-16"
                priority
              />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-op-secondary">
                  <span className="rounded-full border border-op-border bg-op-shaded px-2.5 py-0.5 font-semibold">
                    {business.category}
                  </span>
                  {business.domain && (
                    <span className="inline-flex items-center gap-1 break-all">
                      <Globe className="size-3.5 shrink-0 text-op-green-dark" aria-hidden="true" />
                      {business.domain}
                    </span>
                  )}
                </div>
                <h1 className="text-2xl font-extrabold tracking-tight text-op-ink sm:text-3xl lg:text-4xl">
                  {business.brand_name}
                </h1>
              </div>
            </div>

            {/* 2. One-line status */}
            <div className="text-sm text-op-ink">
              {reviews.length === 0 ? (
                <p className="font-medium text-op-secondary">Sin opiniones todavía</p>
              ) : averageRating !== null ? (
                <a
                  href="#opiniones"
                  className="inline-flex min-h-11 flex-wrap items-center gap-2 text-sm text-op-ink hover:text-op-green-dark"
                >
                  <StarRating rating={averageRating} size="sm" />
                  <span className="font-bold tabular-nums">{averageRating.toFixed(1)} de 5</span>
                  <span aria-hidden="true" className="text-op-muted">·</span>
                  <span className="font-medium text-op-secondary underline underline-offset-4 tabular-nums">
                    {formattedReviewCount} {reviews.length === 1 ? 'opinión' : 'opiniones'}
                  </span>
                  <span className="rounded-full border border-op-border bg-op-shaded px-2.5 py-0.5 text-xs font-semibold text-op-ink">
                    {ratingSentimentLabel(averageRating)}
                  </span>
                </a>
              ) : (
                <p className="font-medium text-op-secondary">Sin calificación</p>
              )}
            </div>

            {business.description && (
              <p className="max-w-2xl text-sm leading-relaxed text-op-secondary">
                {business.description}
              </p>
            )}

            {/* 4. Actions on passports with reviews */}
            {reviews.length > 0 && (
              <div className="pt-1">
                <PassportActionButtons slug={business.slug} brandName={business.brand_name} />
              </div>
            )}
          </div>
        </header>

        <div className="op-container space-y-8 pt-6 sm:space-y-10 sm:pt-8">
          {/* 3. What Opinio knows (ALWAYS rendered) */}
          <RegisteredFacts
            brandName={business.brand_name}
            category={business.category}
            facts={business}
            rfcLabel={rfcEvidence.label}
            relatedShops={[]}
          />

          {reviews.length === 0 ? (
            <>
              {/* 4. Empty state: Qué revisar antes de pagar */}
              <section
                className="rounded-[var(--op-radius-card)] border border-op-border bg-op-sheet p-5 sm:p-6"
                aria-labelledby="que-revisar-heading"
              >
                <h2 id="que-revisar-heading" className="text-lg font-bold tracking-tight text-op-ink">
                  Qué revisar antes de pagar
                </h2>
                <ul className="mt-4 space-y-3 text-sm leading-relaxed text-op-secondary">
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-op-green-dark" aria-hidden="true" />
                    <span>
                      Compara la razón social y el RFC que aparecen en el sitio web con los de tu factura o comprobante.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-op-green-dark" aria-hidden="true" />
                    <span>
                      Confirma que estás en el dominio oficial y usa un método de pago con protección al comprador.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-op-green-dark" aria-hidden="true" />
                    <span>
                      Guarda comprobantes, capturas del pedido y conversaciones antes de realizar la compra.
                    </span>
                  </li>
                </ul>
              </section>

              {/* 5. Empty state: Sé la primera persona en opinar */}
              <section
                className="rounded-[var(--op-radius-card)] border border-op-border bg-op-sheet p-5 sm:p-6"
                aria-labelledby="primera-opinion-heading"
              >
                <h2 id="primera-opinion-heading" className="text-lg font-bold tracking-tight text-op-ink">
                  Sé la primera persona en opinar
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-op-secondary">
                  Tu experiencia con {business.brand_name} ayuda a que otros compradores decidan con información real.
                </p>
                <div className="mt-4">
                  <PassportActionButtons slug={business.slug} brandName={business.brand_name} />
                </div>
              </section>

              {/* 6. Related shops */}
              {relatedShops.length > 0 && (
                <section aria-labelledby="otras-tiendas-heading" className="space-y-3">
                  <h2 id="otras-tiendas-heading" className="text-lg font-bold tracking-tight text-op-ink">
                    Otras tiendas de {business.category}
                  </h2>
                  <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {relatedShops.map((shop) => (
                      <li key={shop.slug}>
                        <Link
                          href={`/b/${encodeURIComponent(shop.slug)}`}
                          className="flex min-h-12 items-center gap-3 rounded-[var(--op-radius-control)] border border-op-border bg-op-sheet px-3.5 py-2.5 text-sm font-semibold text-op-ink transition-colors hover:border-op-strong hover:text-op-green-dark"
                        >
                          <BrandLogo name={shop.brand_name} src={shop.logo_url} category={shop.category} sizeClass="size-8" />
                          <span className="min-w-0 truncate">{shop.brand_name}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          ) : (
            /* 5. Published reviews */
            <section className="scroll-mt-24 space-y-4" id="opiniones">
              <div className="flex items-center justify-between gap-3 border-b border-op-border pb-3">
                <h2 className="text-xl font-extrabold tracking-tight text-op-ink sm:text-2xl">
                  Opiniones publicadas ({reviews.length})
                </h2>
              </div>

              <PassportReviewsList reviews={reviews} brandName={business.brand_name} />
            </section>
          )}

          {/* 6 / 7. Buyer FAQ section (collapsed details/summary, mirrors FAQPage JSON-LD) */}
          <section className="scroll-mt-24 space-y-4" id="preguntas-comprador">
            <div className="flex items-center gap-2.5 border-b border-op-border pb-3">
              <HelpCircle className="size-5 shrink-0 text-op-green-dark" aria-hidden="true" />
              <h2 className="text-lg font-extrabold tracking-tight text-op-ink sm:text-xl">
                ¿Es confiable {business.brand_name}? Dudas frecuentes
              </h2>
            </div>

            <div className="divide-y divide-op-border overflow-hidden rounded-[var(--op-radius-card)] border border-op-border bg-op-sheet">
              {buyerFaq.map((item) => (
                <details key={item.question} className="group">
                  <summary className="flex min-h-12 list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-op-ink transition-colors hover:bg-op-shaded sm:px-5 [&::-webkit-details-marker]:hidden">
                    <span>{item.question}</span>
                    <ChevronDown
                      className="size-4 shrink-0 text-op-muted transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="px-4 pb-4 text-sm leading-relaxed text-op-secondary sm:px-5">
                    {item.answer}
                  </div>
                </details>
              ))}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
