import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { startDatabase, type TestDatabase } from './harness';
import { getDirectoryBusinesses } from '../../lib/directory-catalogue';

let db: TestDatabase;
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock('@/lib/db', () => ({ query: (sql: string, params: unknown[]) => db.client.query(sql, params) }));

beforeAll(async () => {
  db = await startDatabase([]);
  await db.client.query(`
    CREATE TABLE businesses (id int PRIMARY KEY, slug text, brand_name text, legal_name text,
      category text, trust_score numeric, operating_area text, logo_url text, claimed boolean);
    CREATE TABLE reviews (business_id int, rating int, status text, verification_level text);
    INSERT INTO businesses (id, slug, brand_name, category) VALUES
      (1, 'uno', 'Uno', 'Hogar'), (2, 'dos', 'Dos', 'Hogar');
    INSERT INTO reviews VALUES
      (1, 5, 'published', 'unverified_experience'),
      (1, 3, 'published', 'confirmed_payment'),
      (1, 1, 'pending', 'confirmed_payment');
  `);
}, 30_000);

afterAll(async () => {
  if (db) await db.stop();
});

describe('directory published review statistics', () => {
  it('includes all published reviews, excludes unpublished reviews and reports zero for an unrated shop', async () => {
    const rows = await getDirectoryBusinesses(1);
    expect(rows.map(({ slug, review_count, average_rating }) => ({ slug, review_count, average_rating }))).toEqual([
      { slug: 'dos', review_count: 0, average_rating: null },
      { slug: 'uno', review_count: 2, average_rating: '4.0' },
    ]);
  });
});
