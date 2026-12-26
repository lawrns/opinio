import { describe, expect, it } from 'vitest';
import { hasIdentifyingFacts, isIndexablePassport, recordedPhone, recordedValue, specificArea } from './passport-facts';

const EMPTY = { legal_name: null, rfc: null, phone: null, domain: 'tienda.mx', operating_area: 'Nacional (México)' };

describe('recorded facts', () => {
  it('drops source placeholders and collapses line breaks', () => {
    expect(recordedValue('NO PROPORCIONA')).toBeNull();
    expect(recordedValue('  ')).toBeNull();
    expect(recordedValue('UNO, S.A. DE C.V.\n\nDOS, S.A. DE C.V.')).toBe('UNO, S.A. DE C.V. DOS, S.A. DE C.V.');
  });

  it('needs digits in a phone and a real place in an area', () => {
    expect(recordedPhone('NO PROPORCIONA')).toBeNull();
    expect(recordedPhone('Lunes a viernes')).toBeNull();
    expect(recordedPhone('55 52 28 9904')).toBe('55 52 28 9904');
    expect(specificArea('Nacional (México)')).toBeNull();
    expect(specificArea('México')).toBeNull();
    expect(specificArea('Mexicali, Baja California')).toBe('Mexicali, Baja California');
    expect(specificArea('Veracruz, Ver.')).toBe('Veracruz, Ver.');
  });
});

describe('isIndexablePassport', () => {
  it('leaves out a page that only has a brand, a category and a domain', () => {
    expect(hasIdentifyingFacts(EMPTY)).toBe(false);
    expect(isIndexablePassport(EMPTY, 0)).toBe(false);
  });

  it('accepts one identifying fact, or one published review', () => {
    expect(isIndexablePassport({ ...EMPTY, legal_name: 'Tienda, S.A. de C.V.' }, 0)).toBe(true);
    expect(isIndexablePassport({ ...EMPTY, phone: '800 462 8483' }, 0)).toBe(true);
    expect(isIndexablePassport(EMPTY, 1)).toBe(true);
  });
});
