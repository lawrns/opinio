// Pure rules for the public category pages (/directorio/<categoria>). Kept free
// of database imports so the URL contract can be unit tested on its own.
import { DIRECTORY_PAGE_SIZE } from '@/lib/directory-pagination';

/** Below this, a category page says no more than the shop pages themselves. */
export const MIN_CATEGORY_SHOPS = 5;

/** URL slug of a category: "Moda, Calzado y Accesorios" -> "moda-calzado-y-accesorios". */
export function categorySlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' y ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface CategorySummary {
  name: string;
  slug: string;
  /** Shops listed on the category page. */
  count: number;
  /** Of those, how many have a recorded legal name. */
  withLegalName: number;
  /** Of those, how many have a recorded phone. */
  withPhone: number;
  totalPages: number;
}

export interface CategoryCountRow {
  category: string;
  count: number | string;
  with_legal_name: number | string;
  with_phone: number | string;
}

/**
 * Category pages built from the catalogue counts. Small categories get no page.
 * Two names that share a slug keep the larger one, so a URL has one meaning.
 */
export function buildCategorySummaries(rows: CategoryCountRow[]): CategorySummary[] {
  const bySlug = new Map<string, CategorySummary>();
  for (const row of rows) {
    const slug = categorySlug(row.category);
    const count = Number(row.count);
    if (!slug || !(count >= MIN_CATEGORY_SHOPS) || (bySlug.get(slug)?.count ?? 0) >= count) continue;
    bySlug.set(slug, {
      name: row.category,
      slug,
      count,
      withLegalName: Number(row.with_legal_name),
      withPhone: Number(row.with_phone),
      totalPages: Math.ceil(count / DIRECTORY_PAGE_SIZE),
    });
  }
  return [...bySlug.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es'));
}

/** Canonical path of a category page (`page=1` is the bare category). */
export function categoryPageHref(slug: string, page = 1): string {
  return page > 1 ? `/directorio/${slug}?page=${page}` : `/directorio/${slug}`;
}

/** The catch-all category gets its own heading; names that already say "tiendas" are not doubled. */
export function categoryHeading(name: string): string {
  if (/^comercio electr[oó]nico/i.test(name) || /^general$/i.test(name)) return 'Otras tiendas en línea de México';
  return /tiendas|marketplace/i.test(name) ? `${name} de México` : `Tiendas en línea de ${name} en México`;
}

export function categoryTitle(name: string, page = 1): string {
  return `${categoryHeading(name)}${page > 1 ? ` — página ${page}` : ''} | Opinio`;
}

export function categoryDescription(summary: CategorySummary): string {
  const facts = summary.withLegalName > 0
    ? ` ${summary.withLegalName} tienen razón social registrada${summary.withPhone > 0 ? ` y ${summary.withPhone}, teléfono` : ''}.`
    : '';
  return `${summary.count} comercios en la categoría ${summary.name}.${facts} Revisa quién vende antes de comprar.`;
}
