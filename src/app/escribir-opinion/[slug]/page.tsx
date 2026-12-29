import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PenLine } from 'lucide-react';
import { query } from '@/lib/db';
import { sharePreview } from '@/lib/share-preview';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { BrandLogo } from '@/components/BrandLogo';
import { ReviewFormWizard } from './ReviewFormWizard';

interface BusinessRow {
  id: number;
  slug: string;
  brand_name: string;
  legal_name: string | null;
  category: string;
  logo_url: string | null;
  domain: string | null;
  whatsapp: string | null;
  trust_score: string | number;
  coverage_percentage: string | number;
  observed_orders_count: number;
}

interface BusinessMetaRow {
  slug: string;
  brand_name: string;
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

function siteBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const baseUrl = envUrl && !envUrl.includes('fertilitylistings') ? envUrl : 'https://opinio.mx';
  return baseUrl.replace(/\/+$/, '');
}

// The opinion-entry page is a utility form, one near-identical copy per
// merchant, so it follows the same policy as /verificar and /caso/nuevo:
// noindex, still crawlable (never blocked in robots.txt, or the directive could
// not be read) and still passing discovery to the /b/<slug> passport, which is
// the page meant for search. The self-canonical keeps incidental parameters on
// the form URL normalized to the merchant path.
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;

  const res = await query<BusinessMetaRow>(
    'SELECT slug, brand_name FROM businesses WHERE slug = $1 LIMIT 1',
    [slug]
  );

  if (res.rows.length === 0) {
    return {
      title: 'Comercio no encontrado | Opinio México',
      description: 'Este comercio no está registrado en Opinio México.',
    };
  }

  const business = res.rows[0];
  const title = `Escribir una opinión sobre ${business.brand_name} | Opinio México`;
  const description = `Comparte tu experiencia con ${business.brand_name}: qué compraste, cómo respondió y cómo resolvió. Tu opinión ayuda a otros compradores en México a decidir con evidencia.`;
  const canonical = `${siteBaseUrl()}/escribir-opinion/${business.slug}`;

  return {
    title,
    description,
    robots: {
      index: false,
      follow: true,
    },
    alternates: {
      canonical,
    },
    // The share preview reuses the merchant identity and the self-canonical, so
    // incidental parameters on the form URL stay out of the share metadata and
    // the preview is never cross-linked to the /b/<slug> passport.
    ...sharePreview({ title, description, url: canonical }),
  };
}

export default async function EscribirOpinionPage({ params }: PageProps) {
  const { slug } = await params;

  const res = await query<BusinessRow>(
    'SELECT id, slug, brand_name, legal_name, category, logo_url, domain, whatsapp, trust_score, coverage_percentage, observed_orders_count FROM businesses WHERE slug = $1 LIMIT 1',
    [slug]
  );

  if (res.rows.length === 0) {
    notFound();
  }

  const business = res.rows[0];

  return (
    <div className="flex min-h-screen flex-col bg-op-canvas font-sans text-op-ink">
      <Navbar />
      <main id="contenido" className="flex-1 pb-16">
        <section className="border-b border-op-border bg-op-sheet py-10 sm:py-12">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-4">
              <BrandLogo name={business.brand_name} src={business.logo_url} category={business.category} sizeClass="size-14 sm:size-16" priority />
              <div>
              <span className="inline-flex min-h-7 items-center gap-1.5 rounded-full border border-op-border bg-op-sheet px-3 py-0.5 text-xs font-bold text-op-ink shadow-flat">
                <PenLine className="size-3.5 text-op-green-dark" />
                  Comparte tu experiencia
                </span>
                <p className="mt-1 font-mono text-xs text-op-muted">
                  {business.domain || business.legal_name || business.category}
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
          <ReviewFormWizard
            businessId={business.id}
            slug={business.slug}
            brandName={business.brand_name}
            legalName={business.legal_name}
            category={business.category}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}
