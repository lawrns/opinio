import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('public llms files describe ratings over published reviews without automation labels', () => {
  it.each(['llms.txt', 'llms-full.txt'])('%s sums every published review and never advertises generated content', (name) => {
    const text = fs.readFileSync(path.join(process.cwd(), 'public', name), 'utf8');
    expect(text).not.toMatch(/opiniones publicadas por compradores/);
    expect(text).not.toMatch(/las opiniones de compradores/);
    expect(text).not.toMatch(/automatiz/i);
    expect(text).toMatch(/opiniones publicadas del comercio/);
    expect(text).toMatch(/nivel de comprobante/);
    expect(text).toMatch(/no todas cuentan con un comprobante verificado/);
  });
});
