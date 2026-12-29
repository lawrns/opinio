import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, MessageSquarePlus, Scale } from 'lucide-react';
import { TrustGraphHero } from '@/components/home/TrustGraphHero';
import { ConnectedPipeline } from '@/components/home/ConnectedPipeline';
import { ShopRow } from '@/components/ShopRow';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { FeaturedReviews, type FeaturedReview } from '@/components/home/FeaturedReviews';
import { query } from '@/lib/db';
import { sharePreview } from '@/lib/share-preview';

// JSON-LD graph identity (issue #8): the platform's own facts, published on the
// production origin. Metadata URLs are relative and resolve against the root
// `metadataBase`, so a local runtime with a loopback site origin emits
// fetchable URLs without changing the structured-data identity.
const baseUrl = 'https://opinio.mx';

const HOME_TITLE = '¿Es confiable esa tienda? Directorio de México | Opinio';
const HOME_DESCRIPTION =
  'Busca una tienda en línea de México antes de pagar: razón social, teléfono, domicilio y datos registrados de cada comercio.';

// Both featured lists come from live database state and must not be cached from
// a build that may run without a configured database.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  alternates: {
    canonical: '/',
  },
  ...sharePreview({ title: HOME_TITLE, description: HOME_DESCRIPTION, url: '/' }),
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${baseUrl}#organization`,
      name: 'Opinio México',
      alternateName: 'Opinio.mx',
      url: baseUrl,
      logo: `${baseUrl}/opinio.svg`,
      description:
        'Antes de comprar, conoce a quién le compras. Consulta datos registrados y opiniones publicadas de comercios en México.',
    },
    {
      '@type': 'WebSite',
      '@id': `${baseUrl}#website`,
      name: 'Opinio México',
      url: baseUrl,
      inLanguage: 'es-MX',
      publisher: {
        '@id': `${baseUrl}#organization`,
      },
    },
  ],
};

interface FeaturedShopRow {
  slug: string;
  brand_name: string;
  legal_name: string | null;
  rfc: string | null;
  category: string;
  domain: string | null;
  logo_url: string | null;
  operating_area: string | null;
  review_count: number;
  average_rating: string | number | null;
}

async function getFeaturedReviews(): Promise<FeaturedReview[]> {
  try {
    const result = await query<FeaturedReview>(`
      SELECT
        r.id,
        r.rating,
        r.body,
        r.author_name,
        b.brand_name AS shop_name,
        b.slug AS shop_slug
      FROM reviews r
      INNER JOIN businesses b ON b.id = r.business_id
      WHERE r.status = 'published'
        AND NULLIF(BTRIM(r.body), '') IS NOT NULL
        AND NULLIF(BTRIM(r.author_name), '') IS NOT NULL
      ORDER BY r.created_at DESC, r.id DESC
      LIMIT 3
    `);
    return result.rows;
  } catch {
    return [];
  }
}

async function getFeaturedShops(): Promise<FeaturedShopRow[]> {
  try {
    const result = await query<FeaturedShopRow>(`
      SELECT
        b.slug,
        b.brand_name,
        b.legal_name,
        b.rfc,
        b.category,
        b.domain,
        b.logo_url,
        b.operating_area,
        stats.review_count,
        ROUND(stats.average_rating, 1) AS average_rating
      FROM businesses b
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS review_count, AVG(r.rating) AS average_rating
        FROM reviews r
        WHERE r.business_id = b.id AND r.status = 'published'
      ) stats ON true
      ORDER BY
        (CASE WHEN b.legal_name IS NOT NULL THEN 1 ELSE 0 END
         + CASE WHEN b.rfc IS NOT NULL THEN 1 ELSE 0 END
         + CASE WHEN b.phone IS NOT NULL THEN 1 ELSE 0 END
         + CASE WHEN b.domain IS NOT NULL THEN 1 ELSE 0 END) DESC,
        stats.review_count DESC,
        b.id ASC
      LIMIT 6
    `);
    return result.rows;
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [featuredShops, featuredReviews] = await Promise.all([
    getFeaturedShops(),
    getFeaturedReviews(),
  ]);

  return (
    <div className="min-h-screen bg-op-canvas">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar />
      <main id="contenido">
        <TrustGraphHero />

        <FeaturedReviews reviews={featuredReviews} />

        {featuredShops.length > 0 ? (
          <section className="border-b border-op-border bg-op-sheet py-12 sm:py-16">
            <div className="op-container">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-extrabold tracking-[-0.025em] text-op-ink sm:text-3xl">
                    Perfiles con más datos
                  </h2>
                  <p className="mt-1.5 text-sm text-op-secondary">
                    Comercios en México con información pública registrada y opiniones publicadas.
                  </p>
                </div>
                <Link
                  href="/directorio"
                  className="op-link inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold"
                >
                  Ver directorio <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {featuredShops.map((shop) => (
                  <ShopRow
                    key={shop.slug}
                    slug={shop.slug}
                    name={shop.brand_name}
                    logoUrl={shop.logo_url}
                    category={shop.category}
                    subtitle={shop.domain || shop.operating_area || shop.category}
                    reviewCount={shop.review_count}
                    averageRating={shop.average_rating}
                    mode="profile"
                  />
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <ConnectedPipeline sampleShop={featuredShops[0] ?? null} />

        <section className="border-t border-op-border bg-op-sheet py-12 sm:py-16">
          <div className="op-container">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col justify-between gap-5 rounded-[var(--op-radius-card)] border border-op-border bg-op-canvas p-6">
                <div>
                  <MessageSquarePlus aria-hidden="true" className="size-6 text-op-green-dark" />
                  <h2 className="mt-3 text-xl font-bold tracking-tight text-op-ink">
                    Escribir una opinión
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-op-secondary">
                    Comparte cómo te fue con un pedido para ayudar a otras personas antes de comprar.
                  </p>
                </div>
                <div>
                  <Link href="/verificar?accion=opinar" className="op-button">
                    Escribir una opinión
                  </Link>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-5 rounded-[var(--op-radius-card)] border border-op-border bg-op-canvas p-6">
                <div>
                  <Scale aria-hidden="true" className="size-6 text-op-green-dark" />
                  <h2 className="mt-3 text-xl font-bold tracking-tight text-op-ink">
                    Resolver un problema
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-op-secondary">
                    Si no recibiste tu pedido o hubo un cobro indebido, abre un caso documentado.
                  </p>
                </div>
                <div>
                  <Link href="/caso/nuevo" className="op-button-secondary">
                    Resolver un problema
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
