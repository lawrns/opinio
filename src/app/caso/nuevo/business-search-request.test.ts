import { describe, expect, it } from 'vitest';
import { findPrefilledBusiness, isCurrentBusinessSearchRequest } from './business-search-request';

describe('case business search request identity', () => {
  it('accepts a result only for the current query and generation', () => {
    const request = { query: 'tienda', generation: 4 };
    expect(isCurrentBusinessSearchRequest(request, { query: 'tienda', generation: 4 })).toBe(true);
  });

  it('rejects a load-more response after the user changes the search', () => {
    const request = { query: 'tienda', generation: 4 };
    expect(isCurrentBusinessSearchRequest(request, { query: 'farmacia', generation: 5 })).toBe(false);
  });

  it('rejects a response after its component search generation is invalidated', () => {
    const request = { query: 'tienda', generation: 4 };
    expect(isCurrentBusinessSearchRequest(request, { query: 'tienda', generation: 5 })).toBe(false);
  });
});

describe('case business prefill matching', () => {
  const candidates = [
    { id: 1, slug: 'casa-luz', brand_name: 'Casa Luz', domain: 'casaluz.mx' },
    { id: 2, slug: 'farmacia-verde', brand_name: 'Farmacia Verde', domain: 'farmaciaverde.mx' },
  ];

  it('matches exact slugs, brand names, and domains from fallback search results', () => {
    expect(findPrefilledBusiness(candidates, 'casa-luz')?.id).toBe(1);
    expect(findPrefilledBusiness(candidates, 'Farmacia Verde')?.id).toBe(2);
    expect(findPrefilledBusiness(candidates, 'https://www.farmaciaverde.mx/')?.id).toBe(2);
  });

  it('returns no selection when fallback results do not include the prefill', () => {
    expect(findPrefilledBusiness(candidates, 'otra-tienda')).toBeNull();
  });
});
