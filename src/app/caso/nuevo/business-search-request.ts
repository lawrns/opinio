export interface BusinessSearchRequestIdentity {
  query: string;
  generation: number;
}

export interface BusinessPrefillCandidate {
  slug: string;
  brand_name: string;
  domain: string | null;
}

function normalizeBusinessPrefill(value: string): string {
  return value.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '').toLowerCase();
}

export function findPrefilledBusiness<T extends BusinessPrefillCandidate>(
  candidates: readonly T[],
  reference: string
): T | null {
  const normalizedReference = normalizeBusinessPrefill(reference);
  return candidates.find((business) =>
    [business.slug, business.brand_name, business.domain || '']
      .some((value) => normalizeBusinessPrefill(value) === normalizedReference)
  ) || null;
}

export function isCurrentBusinessSearchRequest(
  request: BusinessSearchRequestIdentity,
  current: BusinessSearchRequestIdentity
): boolean {
  return request.query === current.query && request.generation === current.generation;
}
