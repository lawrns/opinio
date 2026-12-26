import React, { cache } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { BrandLogo } from '@/components/BrandLogo';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { getCategoryShops, getCategorySummaries } from '@/lib/directory-catalogue';
import {
  categoryDescription,
  categoryHeading,
  categoryPageHref,
  categoryTitle,
  type CategorySummary,
} from '@/lib/directory-categories';
import { DIRECTORY_PAGE_SIZE, selectDirectoryPage } from '@/lib/directory-pagination';
import { recordedValue } from '@/lib/passport-facts';
import { resolveCanonicalBase } from '@/lib/resenas-reputacion';
import { sharePreview } from '@/lib/share-preview';

interface PageProps {
  params: Promise<{ categoria: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
}

export const dynamic = 'force-dynamic';

const SITE_URL = resolveCanonicalBase(process.env.NEXT_PUBLIC_SITE_URL);

interface Selection {
  summary: CategorySummary;
  page: number;
  categories: CategorySummary[];
}

const selectCategory = cache(async (slug: string, rawPage: string | undefined): Promise<Selection | null> => {
  const selection = selectDirectoryPage(rawPage);
  if (!selection) return null;
  const categories = await getCategorySummaries();
  const summary = categories.find((category) => category.slug === slug);
  return summary && selection.page <= summary.totalPages ? { summary, page: selection.page, categories } : null;
});

async function readSelection({ params, searchParams }: PageProps): Promise<Selection | null> {
  const [{ categoria }, { page }] = await Promise.all([params, searchParams]);
  return selectCategory(categoria, Array.isArray(page) ? page[0] : page);
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const selection = await readSelection(props);
  if (!selection) return { title: 'Categoría no encontrada | Opinio' };
  const { summary, page } = selection;
  const title = categoryTitle(summary.name, page);
  const description = categoryDescription(summary);
  const canonical = `${SITE_URL}${categoryPageHref(summary.slug, page)}`;
  return { title, description, alternates: { canonical }, ...sharePreview({ title, description, url: canonical }) };
}

const linkClass =
  'inline-flex min-h-10 items-center rounded-full border border-op-border bg-white px-4 text-sm font-semibold text-op-secondary transition-colors hover:border-op-strong hover:text-op-green-dark';

export default async function DirectoryCategoryPage(props: PageProps) {
  const selection = await readSelection(props);
  if (!selection) notFound();
  const { summary, page, categories } = selection;
  const shops = await getCategoryShops(summary.name, page);
  const heading = categoryHeading(summary.name);
  const pageUrl = `${SITE_URL}${categoryPageHref(summary.slug, page)}`;
  const firstPosition = (page - 1) * DIRECTORY_PAGE_SIZE + 1;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${pageUrl}#collection`,
    url: pageUrl,
    name: categoryTitle(summary.name, page),
    description: categoryDescription(summary),
    inLanguage: 'es-MX',
    isPartOf: { '@id': `${SITE_URL}#website` },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: shops.length,
      itemListElement: shops.map((shop, index) => ({
        '@type': 'ListItem',
        position: firstPosition + index,
        name: shop.brand_name,
        url: `${SITE_URL}/b/${encodeURIComponent(shop.slug)}`,
      })),
    },
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#1b1a1b] text-op-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <Navbar />
      <main id="contenido" tabIndex={-1} className="flex-1 overflow-hidden rounded-b-[32px] bg-op-canvas">
        <header className="border-b border-op-border bg-[#fcfbf3] py-10 sm:py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Breadcrumbs
              siteUrl={SITE_URL}
              items={[
                { name: 'Inicio', href: '/' },
                { name: 'Directorio', href: '/directorio' },
                { name: summary.name, href: categoryPageHref(summary.slug) },
              ]}
            />
            <h1 className="mt-4 max-w-3xl text-3xl font-extrabold tracking-[-0.03em] text-op-ink sm:text-5xl">{heading}</h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-op-secondary">
              Esta lista reúne {summary.count} comercios.{' '}
              {summary.withLegalName > 0 && `${summary.withLegalName} tienen razón social registrada en Opinio. `}
              Abre el perfil de una tienda para revisar quién vende y cómo contactarla antes de pagar.
            </p>
            {summary.totalPages > 1 && (
              <p className="mt-3 font-mono text-xs font-medium text-op-muted">
                Página {page} de {summary.totalPages}
              </p>
            )}
          </div>
        </header>

        <section aria-label="Tiendas de esta categoría" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shops.map((shop) => {
              const legalName = recordedValue(shop.legal_name);
              return (
                <li key={shop.slug}>
                  <Link
                    href={`/b/${encodeURIComponent(shop.slug)}`}
                    data-cta="directory_open_passport"
                    className="group flex h-full items-start gap-3 rounded-2xl border border-op-border bg-white p-4.5 shadow-flat transition-colors hover:border-[#00b67a]"
                  >
                    <BrandLogo name={shop.brand_name} src={shop.logo_url} category={shop.category} sizeClass="size-10" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-op-ink group-hover:text-op-green-dark">
                        {shop.brand_name}
                      </span>
                      {shop.domain && <span className="block truncate font-mono text-xs text-op-secondary">{shop.domain}</span>}
                      <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-op-muted">
                        {legalName ?? 'Sin razón social registrada'}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          {summary.totalPages > 1 && (
            <nav aria-label="Paginación de la categoría" className="mt-10 flex flex-wrap items-center gap-2 border-t border-op-border pt-6">
              {Array.from({ length: summary.totalPages }, (_, index) => index + 1).map((value) =>
                value === page ? (
                  <span
                    key={value}
                    aria-current="page"
                    className="inline-flex size-10 items-center justify-center rounded-full bg-[#1b1a1b] text-sm font-bold text-white"
                  >
                    {value}
                  </span>
                ) : (
                  <Link key={value} href={categoryPageHref(summary.slug, value)} aria-label={`Página ${value}`} className={linkClass}>
                    {value}
                  </Link>
                ),
              )}
            </nav>
          )}
        </section>

        <nav aria-label="Otras categorías" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <h2 className="text-xl font-bold tracking-tight text-op-ink">Otras categorías</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {categories
              .filter((category) => category.slug !== summary.slug)
              .map((category) => (
                <li key={category.slug}>
                  <Link href={categoryPageHref(category.slug)} className={linkClass}>
                    {category.name}
                  </Link>
                </li>
              ))}
          </ul>
        </nav>
      </main>
      <Footer />
    </div>
  );
}
