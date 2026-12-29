import { describe, expect, it } from 'vitest';
import {
  CATEGORY_GROUPS,
  categoryGroupQuery,
  categoryGroupSlug,
  categorySearchPatterns,
  findCategoryGroup,
  groupCategory,
} from './category-groups';

describe('category groups', () => {
  it('defines a compact canonical list of Mexican e-commerce groups with unique slugs', () => {
    expect(CATEGORY_GROUPS.length).toBe(14);
    const slugs = new Set(CATEGORY_GROUPS.map((group) => group.slug));
    expect(slugs.size).toBe(CATEGORY_GROUPS.length);
  });

  it('maps raw accented and mixed-case categories to the right group', () => {
    expect(groupCategory('Moda, Calzado y Accesorios').slug).toBe('moda-y-calzado');
    expect(groupCategory('Farmacias, Ópticas y Salud').slug).toBe('salud-y-farmacias');
    expect(groupCategory('Restaurantes & Delivery').slug).toBe('alimentos-y-restaurantes');
    expect(groupCategory('Muebles y Colchones').slug).toBe('hogar-y-muebles');
    expect(groupCategory('Software & IA').slug).toBe('electronica-y-tecnologia');
    expect(groupCategory('Comercio Electrónico Especializado').slug).toBe('comercio-electronico');
    expect(categoryGroupSlug('  JOYERÍA Y RELOJES  ')).toBe('joyeria-y-relojes');
  });

  it('prioritizes exact group labels and specific matches over overlapping terms', () => {
    expect(groupCategory('Comercio electrónico').slug).toBe('comercio-electronico');
    expect(groupCategory('Farmacias, Ópticas y Salud').slug).toBe('salud-y-farmacias');
    expect(groupCategory('Ópticas y lentes').slug).toBe('joyeria-y-relojes');
    expect(groupCategory('Café y tecnología').slug).toBe('alimentos-y-restaurantes');
    expect(groupCategory('  ').slug).toBe('comercio-electronico');
    expect(groupCategory('Categoría sin clasificación').slug).toBe('servicios-y-otros');
  });

  it('falls back cleanly for blank or unknown categories', () => {
    expect(groupCategory('').slug).toBe('comercio-electronico');
    expect(groupCategory(null).slug).toBe('comercio-electronico');
    expect(groupCategory('Categoría inesperada').slug).toBe('servicios-y-otros');
  });

  it('builds group links and expands search patterns without losing raw categories', () => {
    const group = findCategoryGroup('hogar y muebles');
    expect(group?.slug).toBe('hogar-y-muebles');
    expect(categoryGroupQuery(group!)).toBe('/verificar?categoria=Hogar%20y%20muebles');
    expect(categorySearchPatterns('Hogar y muebles')).toContain('%mueble%');
    expect(categorySearchPatterns('Hogar y muebles')).toContain('%hogar%');
    expect(categorySearchPatterns('Categoría puntual')).toEqual(['%categoria puntual%']);
  });
});
