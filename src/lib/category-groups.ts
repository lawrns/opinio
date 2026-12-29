/**
 * Canonical Mexican e-commerce category groups shared between `/verificar` and
 * `/directorio`. Raw database categories map cleanly into one of these groups
 * via `groupCategory`, keeping existing `/directorio/[categoria]` URLs intact.
 */

export interface CategoryGroup {
  slug: string;
  label: string;
  /** Accent-insensitive lowercase substrings matched against raw DB categories. */
  patterns: readonly string[];
}

export const CATEGORY_GROUPS: readonly CategoryGroup[] = [
  {
    slug: 'comercio-electronico',
    label: 'Comercio electrónico',
    patterns: ['comercio', 'tienda en linea', 'ecommerce', 'e-commerce', 'retail', 'general', 'especializad'],
  },
  {
    slug: 'marketplaces-y-departamentales',
    label: 'Marketplaces y departamentales',
    patterns: ['marketplace', 'departamental', 'supermercado', 'autoservicio', 'mayoreo', 'club de precios'],
  },
  {
    slug: 'moda-y-calzado',
    label: 'Moda y calzado',
    patterns: ['moda', 'ropa', 'calzado', 'tenis', 'zapato', 'accesorio', 'bolsa', 'lenceria', 'vestido', 'streetwear', 'apparel'],
  },
  {
    slug: 'belleza-y-cuidado-personal',
    label: 'Belleza y cuidado personal',
    patterns: ['belleza', 'cosmet', 'skincare', 'perfume', 'maquillaje', 'cuidado personal', 'cabello', 'barber', 'spa'],
  },
  {
    slug: 'alimentos-y-restaurantes',
    label: 'Alimentos y restaurantes',
    patterns: ['alimento', 'restaurante', 'delivery', 'comida', 'cafe', 'bebida', 'vino', 'licor', 'panaderia', 'reposteria', 'gourmet', 'despensa', 'abarrotes', 'snack'],
  },
  {
    slug: 'hogar-y-muebles',
    label: 'Hogar y muebles',
    patterns: ['hogar', 'mueble', 'colchon', 'decoraci', 'cocina', 'jardin', 'iluminaci', 'linea blanca', 'bano', 'textil', 'cortina', 'tapete'],
  },
  {
    slug: 'electronica-y-tecnologia',
    label: 'Electrónica y tecnología',
    patterns: ['electronica', 'tecnologia', 'comput', 'celular', 'telefonia', 'audio', 'video', 'gaming', 'gadget', 'electrodomest', 'software', 'saas', 'inteligencia artificial', 'app', 'internet'],
  },
  {
    slug: 'deportes-y-fitness',
    label: 'Deportes y fitness',
    patterns: ['deporte', 'fitness', 'gimnasio', 'gym', 'ciclismo', 'outdoor', 'camping', 'suplemento', 'nutrici', 'entrenamiento'],
  },
  {
    slug: 'ferreteria-y-automotriz',
    label: 'Ferretería y automotriz',
    patterns: ['ferreter', 'herramienta', 'construcci', 'material', 'automotriz', 'auto', 'llanta', 'refacci', 'moto', 'bicicleta', 'industrial', 'seguridad'],
  },
  {
    slug: 'joyeria-y-relojes',
    label: 'Joyería y relojes',
    patterns: ['joyeria', 'reloj', 'bisuteria', 'artesani', 'optica', 'lente'],
  },
  {
    slug: 'libros-y-papeleria',
    label: 'Libros y papelería',
    patterns: ['libro', 'libreria', 'papeleria', 'oficina', 'educaci', 'curso', 'juguete', 'entretenimiento', 'musica', 'coleccion'],
  },
  {
    slug: 'salud-y-farmacias',
    label: 'Salud y farmacias',
    patterns: ['salud', 'farmacia', 'medic', 'clinica', 'dental', 'hospital', 'telemedicina', 'laboratorio', 'terapia', 'bienestar', 'ortoped', 'maternidad', 'bebe'],
  },
  {
    slug: 'fintech-y-pagos',
    label: 'Fintech y pagos',
    patterns: ['fintech', 'pago', 'banco', 'financ', 'credito', 'prestamo', 'seguro', 'inversion', 'cripto', 'wallet', 'remesa', 'contab'],
  },
  {
    slug: 'servicios-y-otros',
    label: 'Servicios y otros',
    patterns: ['servicio', 'viaje', 'turismo', 'hotel', 'aerolinea', 'transporte', 'envio', 'logistica', 'paqueteria', 'mascota', 'veterinaria', 'floreri', 'regalo', 'evento', 'inmobiliari', 'legal', 'suscripci', 'telecom'],
  },
];

// Specific groups are checked before broad catch-alls so names like
// "Farmacias, Ópticas y Salud" map to Salud y farmacias instead of Joyería.
const MATCH_ORDER_SLUGS: readonly string[] = [
  'marketplaces-y-departamentales',
  'salud-y-farmacias',
  'fintech-y-pagos',
  'alimentos-y-restaurantes',
  'belleza-y-cuidado-personal',
  'moda-y-calzado',
  'hogar-y-muebles',
  'electronica-y-tecnologia',
  'deportes-y-fitness',
  'ferreteria-y-automotriz',
  'joyeria-y-relojes',
  'libros-y-papeleria',
  'servicios-y-otros',
  'comercio-electronico',
];

const BY_SLUG = new Map(CATEGORY_GROUPS.map((group) => [group.slug, group]));
const MATCH_ORDER = MATCH_ORDER_SLUGS
  .map((slug) => BY_SLUG.get(slug))
  .filter((group): group is CategoryGroup => group !== undefined);

const DEFAULT_GROUP = BY_SLUG.get('servicios-y-otros')!;
const COMMERCE_GROUP = BY_SLUG.get('comercio-electronico')!;

function normalizeForMatch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Finds a canonical category group by exact slug or display label (case/accent-insensitive). */
export function findCategoryGroup(value: string | null | undefined): CategoryGroup | undefined {
  if (!value) return undefined;
  const normalized = normalizeForMatch(value);
  return CATEGORY_GROUPS.find(
    (group) => group.slug === normalized || normalizeForMatch(group.label) === normalized,
  );
}

/** Maps any raw database category name to one of the canonical `CATEGORY_GROUPS`. */
export function groupCategory(raw: string | null | undefined): CategoryGroup {
  if (!raw || !raw.trim()) return COMMERCE_GROUP;
  const exact = findCategoryGroup(raw);
  if (exact) return exact;
  const normalized = normalizeForMatch(raw);
  for (const group of MATCH_ORDER) {
    if (group.patterns.some((pattern) => normalized.includes(pattern))) {
      return group;
    }
  }
  return DEFAULT_GROUP;
}

/** Returns the canonical group slug for either a group label or a raw DB category name. */
export function categoryGroupSlug(value: string | null | undefined): string {
  return groupCategory(value).slug;
}

/** Returns the search query value used when linking to `/verificar?categoria=...`. */
export function categoryGroupQuery(group: CategoryGroup): string {
  return `/verificar?categoria=${encodeURIComponent(group.label)}`;
}

/**
 * Expands a `/api/v1/search` `category` parameter into SQL `ILIKE` patterns.
 * Known canonical group labels expand to their underlying category substrings;
 * raw category names stay as a single `%value%` match.
 */
export function categorySearchPatterns(category: string): string[] {
  const group = findCategoryGroup(category);
  if (group) {
    return group.patterns.map((pattern) => `%${normalizeForMatch(pattern)}%`);
  }
  return [`%${normalizeForMatch(category)}%`];
}
