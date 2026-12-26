// Registered facts of a public passport, and the rule that decides whether the
// passport is ready for search engines. Pure functions: the page and the
// sitemap share them, so a URL is never listed in one and noindexed in the other.

export interface PassportFactsInput {
  legal_name?: string | null;
  rfc?: string | null;
  phone?: string | null;
  domain?: string | null;
  operating_area?: string | null;
}

/** Source text that means "no value" ("NO PROPORCIONA", "DATOS POR SUCURSAL. CONSULTAR"). */
const PLACEHOLDER = /^(no proporciona|sin datos|no disponible|datos por sucursal|consultar)/i;

/** A scope that only says "all of Mexico" does not describe one shop. */
const GENERIC_AREA = /^(nacional|m[eé]xico)\b[\s().,a-zé]*$/i;

/** The recorded value on one line, or null when the source carries none. */
export function recordedValue(value?: string | null): string | null {
  const text = (value ?? '').replace(/\s+/g, ' ').trim();
  return !text || PLACEHOLDER.test(text) ? null : text;
}

/** A phone needs digits; the source also stores notes in this field. */
export function recordedPhone(value?: string | null): string | null {
  const text = recordedValue(value);
  return text && (text.match(/\d/g)?.length ?? 0) >= 8 ? text : null;
}

/** The recorded scope when it says more than "Nacional (México)". */
export function specificArea(value?: string | null): string | null {
  const text = recordedValue(value);
  return text && !GENERIC_AREA.test(text) ? text : null;
}

/** True when the record identifies the shop beyond its brand, category and domain. */
export function hasIdentifyingFacts(facts: PassportFactsInput): boolean {
  return Boolean(
    recordedValue(facts.legal_name) ||
      recordedValue(facts.rfc) ||
      recordedPhone(facts.phone) ||
      specificArea(facts.operating_area),
  );
}

/**
 * Whether a passport has enough for a searcher: an identifying fact, or at
 * least one published review. A page with neither stays public and crawlable,
 * but is noindexed and left out of the sitemap until its record has something.
 */
export function isIndexablePassport(facts: PassportFactsInput, publishedReviewsCount: number): boolean {
  return Number(publishedReviewsCount) > 0 || hasIdentifyingFacts(facts);
}
