import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { categoryGroupSql, groupCategory } from '../../lib/category-groups';
import { startDatabase, type TestDatabase } from './harness';

let db: TestDatabase;

beforeAll(async () => {
  db = await startDatabase([]);
}, 30_000);

afterAll(async () => {
  if (db) await db.stop();
});

describe('category grouping in PostgreSQL', () => {
  it('agrees with directory grouping for overlaps, exact labels, accents and fallbacks', async () => {
    const categories = [
      null, '', '   ', 'Categoría desconocida', 'Farmacias, Ópticas y Salud',
      'Ópticas y lentes', 'Café y tecnología', 'Comercio electrónico',
      'servicios-y-otros', 'Moda y calzado', 'tienda en línea', 'Cafe\u0301',
      '\t\n', '\t Comercio electrónico \n', '\u00a0Salud y farmacias\u00a0',
    ];
    const result = await db.client.query<{ category: string | null; slug: string }>(
      `SELECT category, ${categoryGroupSql('category')} AS slug FROM unnest($1::text[]) AS categories(category)`,
      [categories],
    );
    expect(result.rows.map(({ category, slug }) => [category, slug])).toEqual(
      categories.map((category) => [category, groupCategory(category).slug]),
    );
  });
});
