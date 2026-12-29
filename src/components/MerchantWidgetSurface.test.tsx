import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MerchantWidgetSurface } from './MerchantWidgetSurface';
import type { WidgetWithBusiness } from '@/lib/merchant-data';

const render = (extra: Record<string, unknown>) =>
  renderToStaticMarkup(
    <MerchantWidgetSurface
      business={{ brand_name: 'Demo', b_slug: 'demo', rfc: 'DEM010101AAA', ...extra } as unknown as WidgetWithBusiness}
      format="card"
      theme="light"
    />
  );

describe('MerchantWidgetSurface shows only review-backed data', () => {
  it('shows the rating and review count with no score or coverage indices', () => {
    const html = render({ calculated_rating: 4.2, review_count: 40, trust_score: 73.7, coverage_percentage: 95.2 });
    expect(html).toContain('4.2');
    expect(html).toContain('/5');
    expect(html).toContain('40 opiniones');
    expect(html).not.toContain('73.7');
    expect(html).not.toContain('Índice de confianza');
    expect(html).not.toContain('Cobertura');
    expect(html).not.toContain('95.2');
  });

  it('says there are no reviews yet instead of inventing a rating', () => {
    const html = render({ calculated_rating: null, review_count: 0 });
    expect(html).toContain('Sin opiniones todavía');
    expect(html).not.toContain('4.8');
    expect(html).not.toContain('5.0');
  });
});

describe('MerchantWidgetSurface ribbon', () => {
  const ribbon = (business: Record<string, unknown>) =>
    renderToStaticMarkup(
      <MerchantWidgetSurface
        business={{ brand_name: 'Demo', b_slug: 'demo', ...business } as unknown as WidgetWithBusiness}
        format="ribbon"
        theme="light"
      />
    );

  it('uses the review-backed average and published review count', () => {
    const html = ribbon({ calculated_rating: 4.2, review_count: 40 });
    expect(html).toContain('4.2/5');
    expect(html).toContain('40 opiniones');
    expect(html).not.toContain('reseñas verificadas');
  });

  it('does not invent a rating when reviews are absent', () => {
    const html = ribbon({ calculated_rating: null, review_count: 0 });
    expect(html).toContain('Sin calificación de clientes');
    expect(html).not.toContain('reseñas verificadas');
    expect(html).not.toContain('Excelente');
  });
});
