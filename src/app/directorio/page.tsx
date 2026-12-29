import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Store } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ShopRow } from '@/components/ShopRow';
import { CATEGORY_GROUPS, categoryGroupQuery } from '@/lib/category-groups';
import {
  getCategorySummaries,
  getDirectoryBusinesses,
  getDirectoryIndex,
  type DirectoryBusiness,
} from '@/lib/directory-catalogue';
import { categoryPageHref } from '@/lib/directory-categories';
import {
  DIRECTORY_PAGE_SIZE,
  categorySectionId,
  directoryPageHref,
  directoryPageWindow,
  normalizeCategory,
  selectDirectoryPage,
} from '@/lib/directory-pagination';
import { sharePreview } from '@/lib/share-preview';

interface PageProps {
  searchParams: Promise<{ page?: string | string[] }>;
}

/**
 * The directory renders one bounded catalogue page per request: pagination is a
 * public query parameter, so the route is request-rendered by design and the
 * expensive catalogue reads are cached in `@/lib/directory-catalogue` instead
 * of relying on route-level revalidation.
 */
export const dynamic = 'force-dynamic';

function baseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL;
  return envUrl && !envUrl.includes('fertilitylistings') ? envUrl : 'https://opinio.mx';
}

// Approved directory identity (issue #4): states the page's purpose without a
// hardcoded catalogue count or a verification claim, and stays page-scoped for
// real catalogue pages. Head metadata and the in-body CollectionPage node share
// the same strings.
const DIRECTORY_IDENTITY = 'Directorio de tiendas en línea y comercios de México';
const DIRECTORY_TITLE = `${DIRECTORY_IDENTITY} | Opinio México`;
const DIRECTORY_DESCRIPTION = 'Consulta el directorio de tiendas en línea y comercios de México: revisa si una marca es confiable, opiniones de compradores, quejas y datos registrados.';
const directoryPageIdentity = (page: number) => `${DIRECTORY_IDENTITY} — página ${page} | Opinio México`;

function directoryCanonicalUrl(rawPage: string | string[] | undefined): string {
  const selection = selectDirectoryPage(rawPage);
  return selection && selection.page > 1
    ? `${baseUrl()}/directorio?page=${selection.page}`
    : `${baseUrl()}/directorio`;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { page } = await searchParams;
  const canonical = directoryCanonicalUrl(page);
  const selection = selectDirectoryPage(page);
  const title = selection && selection.page > 1 ? directoryPageIdentity(selection.page) : DIRECTORY_TITLE;

  return {
    title,
    description: DIRECTORY_DESCRIPTION,
    keywords: [
      'directorio de empresas mexico',
      'tiendas en linea confiables mexico',
      'opiniones de comercios mexico',
      'verificar tienda en linea mexico',
      'quejas de tiendas en linea',
      'opinio mexico',
    ],
    alternates: {
      canonical,
    },
    ...sharePreview({ title, description: DIRECTORY_DESCRIPTION, url: canonical }),
  };
}

export default async function DirectorioPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const selection = selectDirectoryPage(params.page);
  if (!selection) notFound();

  const index = await getDirectoryIndex();
  if (selection.page > index.totalPages) notFound();

  const page = selection.page;
  const [businesses, categoryPages] = await Promise.all([getDirectoryBusinesses(page), getCategorySummaries()]);
  const categoryPageSlugs = new Map(categoryPages.map((category) => [category.name, category.slug]));
  const pageUrl = directoryCanonicalUrl(params.page);

  // Group the bounded page slice by category, keeping the catalogue's category
  // popularity order and per-category brand ordering.
  const itemsByCategory = new Map<string, DirectoryBusiness[]>();
  for (const business of businesses) {
    const category = normalizeCategory(business.category);
    const items = itemsByCategory.get(category);
    if (items) {
      items.push(business);
    } else {
      itemsByCategory.set(category, [business]);
    }
  }

  const sections = index.categories
    .map((category) => ({ category, items: itemsByCategory.get(category.name) ?? [] }))
    .filter((section) => section.items.length > 0);

  const firstResult = businesses.length > 0 ? (page - 1) * DIRECTORY_PAGE_SIZE + 1 : 0;
  const lastResult = firstResult + businesses.length - 1;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#collection`,
        url: pageUrl,
        name: page > 1 ? directoryPageIdentity(page) : DIRECTORY_TITLE,
        description: DIRECTORY_DESCRIPTION,
        inLanguage: 'es-MX',
        isPartOf: {
          '@type': 'WebSite',
          '@id': `${baseUrl()}#website`,
          name: 'Opinio México',
          url: baseUrl(),
        },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: businesses.length,
          itemListElement: businesses.map((b, idx) => ({
            '@type': 'ListItem',
            position: firstResult + idx,
            name: b.brand_name,
            url: `${baseUrl()}/b/${encodeURIComponent(b.slug)}`,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Inicio',
            item: baseUrl(),
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Directorio Completo',
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <div className="flex min-h-screen flex-col bg-op-canvas text-op-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar />

      <main id="contenido" tabIndex={-1} className="flex-1 bg-op-canvas">
        <header className="border-b border-op-border bg-op-sheet py-8 sm:py-12">
          <div className="op-container">
            <div className="max-w-3xl">
              <p className="op-eyebrow">Catálogo público en México</p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-op-ink sm:text-4xl">
                Directorio de Comercios y Tiendas en Línea en México
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-op-secondary sm:text-base">
                Índice de <strong>{index.totalBusinesses.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}</strong> comercios con pasaportes públicos. Revisa los datos registrados, las fuentes oficiales y las opiniones de compradores en cada perfil.
              </p>
              <p className="mt-2 text-xs font-medium text-op-muted">
                {businesses.length > 0
                  ? `Mostrando los comercios ${firstResult.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')} a ${lastResult.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')} de ${index.totalBusinesses.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')} · Página ${page} de ${index.totalPages}`
                  : `Página ${page} de ${index.totalPages}`}
              </p>
            </div>

            <nav aria-label="Categorías principales" className="mt-6 flex flex-wrap gap-2">
              {CATEGORY_GROUPS.map((group) => (
                <Link
                  key={group.slug}
                  href={categoryGroupQuery(group)}
                  className="inline-flex min-h-11 items-center rounded-full border border-op-border bg-op-canvas px-4 text-xs font-semibold text-op-secondary transition-colors hover:border-op-strong hover:bg-op-shaded hover:text-op-ink"
                >
                  {group.label}
                </Link>
              ))}
            </nav>

            <details className="mt-5">
              <summary className="inline-flex min-h-11 cursor-pointer items-center text-xs font-semibold text-op-green-dark underline underline-offset-4">
                Ver las {index.categories.length} categorías del índice completo
              </summary>
              <nav aria-label="Categorías del directorio" className="mt-3 flex flex-wrap gap-2">
                {index.categories.map((category) => {
                  const sectionId = categorySectionId(category.name);
                  return (
                    <a
                      key={category.name}
                      href={
                        category.firstPage === page
                          ? `#${sectionId}`
                          : `${directoryPageHref(category.firstPage)}#${sectionId}`
                      }
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-op-border bg-op-sheet px-3.5 text-xs font-semibold text-op-secondary transition-colors hover:border-op-strong hover:bg-op-shaded hover:text-op-ink"
                    >
                      <span>{category.name}</span>
                      <span className="rounded-full bg-op-shaded px-2 py-0.5 text-xs font-semibold tabular-nums text-op-ink">
                        {category.count}
                      </span>
                    </a>
                  );
                })}
              </nav>
            </details>
          </div>
        </header>

        <div className="op-container space-y-12 py-10 sm:py-12">
          {sections.map(({ category, items }) => {
            const sectionId = categorySectionId(category.name);
            const isPartial = items.length < category.count;
            return (
              <section key={category.name} id={sectionId} className="scroll-mt-24">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-op-border pb-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--op-radius-control)] bg-op-shaded text-op-green-dark">
                      <Store className="size-4" aria-hidden="true" />
                    </span>
                    <h2 className="text-xl font-bold tracking-tight text-op-ink sm:text-2xl">
                      {categoryPageSlugs.has(category.name) ? (
                        <Link
                          href={categoryPageHref(categoryPageSlugs.get(category.name)!)}
                          className="hover:text-op-green-dark hover:underline"
                        >
                          {category.name}
                        </Link>
                      ) : (
                        category.name
                      )}
                    </h2>
                  </div>
                  <span className="rounded-full border border-op-border bg-op-sheet px-3 py-1 text-xs font-semibold tabular-nums text-op-secondary">
                    {isPartial
                      ? `${items.length} de ${category.count} comercios`
                      : `${category.count} ${category.count === 1 ? 'comercio' : 'comercios'}`}
                  </span>
                </div>

                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {items.map((b) => (
                    <ShopRow
                      key={b.id}
                      slug={b.slug}
                      name={b.brand_name}
                      logoUrl={b.logo_url}
                      category={b.category}
                      subtitle={b.operating_area || 'México'}
                      reviewCount={Number(b.review_count)}
                      averageRating={b.average_rating}
                      dataCta="directory_open_passport"
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        {index.totalPages > 1 && (
          <nav
            aria-label="Paginación del directorio"
            className="op-container pb-16"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-op-border pt-6">
              {page > 1 ? (
                <Link
                  href={directoryPageHref(page - 1)}
                  rel="prev"
                  className="inline-flex min-h-11 items-center rounded-[var(--op-radius-control)] border border-op-border bg-op-sheet px-4 text-sm font-medium text-op-secondary transition-colors hover:border-op-strong hover:text-op-ink"
                >
                  Anterior
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex min-h-11 items-center rounded-[var(--op-radius-control)] border border-op-border px-4 text-sm font-medium text-op-muted"
                >
                  Anterior
                </span>
              )}

              <ol className="flex flex-wrap items-center gap-1.5">
                {directoryPageWindow(page, index.totalPages).map((value, position) =>
                  value === null ? (
                    <li key={`gap-${position}`} aria-hidden="true" className="px-1 text-sm text-op-muted">
                      …
                    </li>
                  ) : value === page ? (
                    <li key={value}>
                      <span
                        aria-current="page"
                        className="inline-flex size-11 items-center justify-center rounded-[var(--op-radius-control)] border border-op-ink bg-op-ink text-sm font-semibold text-white"
                      >
                        {value}
                      </span>
                    </li>
                  ) : (
                    <li key={value}>
                      <Link
                        href={directoryPageHref(value)}
                        aria-label={`Página ${value} del directorio`}
                        className="inline-flex size-11 items-center justify-center rounded-[var(--op-radius-control)] border border-op-border bg-op-sheet text-sm font-medium text-op-secondary transition-colors hover:border-op-strong hover:text-op-ink"
                      >
                        {value}
                      </Link>
                    </li>
                  )
                )}
              </ol>

              {page < index.totalPages ? (
                <Link
                  href={directoryPageHref(page + 1)}
                  rel="next"
                  className="inline-flex min-h-11 items-center rounded-[var(--op-radius-control)] border border-op-border bg-op-sheet px-4 text-sm font-medium text-op-secondary transition-colors hover:border-op-strong hover:text-op-ink"
                >
                  Siguiente
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex min-h-11 items-center rounded-[var(--op-radius-control)] border border-op-border px-4 text-sm font-medium text-op-muted"
                >
                  Siguiente
                </span>
              )}
            </div>
          </nav>
        )}
      </main>

      <Footer />
    </div>
  );
}
