import { describe, expect, it } from 'vitest';
import {
  buildCategorySummaries,
  categoryDescription,
  categoryHeading,
  categoryPageHref,
  categorySlug,
  categoryTitle,
} from './directory-categories';

const row = (category: string, count: number, legal = 0, phone = 0) => ({ category, count, with_legal_name: legal, with_phone: phone });

describe('category pages', () => {
  it('builds readable URLs without accents or punctuation', () => {
    expect(categorySlug('Moda, Calzado y Accesorios')).toBe('moda-calzado-y-accesorios');
    expect(categorySlug('Farmacias, Ópticas y Salud')).toBe('farmacias-opticas-y-salud');
    expect(categorySlug('Restaurantes & Delivery')).toBe('restaurantes-y-delivery');
    expect(categoryPageHref('moda')).toBe('/directorio/moda');
    expect(categoryPageHref('moda', 3)).toBe('/directorio/moda?page=3');
  });

  it('gives no page to small categories and one meaning to each URL', () => {
    const summaries = buildCategorySummaries([row('Viajes', 2), row('Hogar', 61, 30, 10), row('hogar', 5), row('Joyería', 21)]);
    expect(summaries.map((s) => [s.name, s.slug, s.count, s.totalPages])).toEqual([
      ['Hogar', 'hogar', 61, 2],
      ['Joyería', 'joyeria', 21, 1],
    ]);
  });

  it('states only counted facts', () => {
    const [hogar] = buildCategorySummaries([row('Hogar', 42, 30, 10)]);
    expect(categoryDescription(hogar)).toBe(
      '42 comercios en la categoría Hogar. 30 tienen razón social registrada y 10, teléfono. Revisa quién vende antes de comprar.',
    );
    expect(categoryDescription({ ...hogar, withLegalName: 0 })).toBe('42 comercios en la categoría Hogar. Revisa quién vende antes de comprar.');
    expect(categoryDescription(hogar)).not.toMatch(/opini|verificad|confiable/i);
  });

  it('does not present the catch-all category as a product', () => {
    expect(categoryHeading('Marketplaces y Tiendas Departamentales')).toBe('Marketplaces y Tiendas Departamentales de México');
    expect(categoryHeading('Comercio Electrónico Especializado')).toBe('Otras tiendas en línea de México');
    expect(categoryTitle('Joyería, Relojes y Artesanías', 2)).toBe('Tiendas en línea de Joyería, Relojes y Artesanías en México — página 2 | Opinio');
  });
});
