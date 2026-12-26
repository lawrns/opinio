import { beforeEach, describe, expect, it, vi } from 'vitest';

const query = vi.hoisted(() => vi.fn());
vi.mock('@/lib/db', () => ({ query }));

import robots from '@/app/robots';
import { generateMetadata } from './page';

const metadataFor = (slug: string) => generateMetadata({ params: Promise.resolve({ slug }) });

describe('review form indexing', () => {
  beforeEach(() => query.mockReset());

  it('keeps the form out of search while its links stay followable', async () => {
    query.mockResolvedValue({ rows: [{ slug: 'comercio-demo', brand_name: 'Comercio Demo' }] });
    const metadata = await metadataFor('comercio-demo');
    expect(metadata.robots).toEqual({ index: false, follow: true });
    expect(metadata.title).toContain('Comercio Demo');
    expect(String(metadata.alternates?.canonical)).toMatch(/\/escribir-opinion\/comercio-demo$/);
  });

  it('is not blocked in robots.txt, so crawlers can read the noindex', () => {
    const rules = [robots().rules].flat();
    const blocked = rules
      .filter((rule) => [rule.userAgent].flat().some((agent) => agent === '*' || agent === 'Googlebot'))
      .flatMap((rule) => [rule.disallow ?? []].flat());
    expect(blocked.some((path) => '/escribir-opinion/comercio-demo'.startsWith(path))).toBe(false);
  });
});
