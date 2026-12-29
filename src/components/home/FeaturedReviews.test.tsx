import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FeaturedReviews, type FeaturedReview } from './FeaturedReviews';

const review: FeaturedReview = {
  id: 17,
  rating: 4,
  body: 'Llegó a tiempo y el producto estaba en buen estado.',
  author_name: 'Ana M.',
  shop_name: 'Tienda Nopal',
  shop_slug: 'tienda-nopal',
};

describe('FeaturedReviews', () => {
  it('shows the published review details and links to its shop profile', () => {
    const html = renderToStaticMarkup(<FeaturedReviews reviews={[review]} />);

    expect(html).toContain('Llegó a tiempo y el producto estaba en buen estado.');
    expect(html).toContain('Ana M.');
    expect(html).toContain('Tienda Nopal');
    expect(html).toContain('4/5');
    expect(html).toContain('href="/b/tienda-nopal"');
    expect(html).toContain('Ver perfil de Tienda Nopal');
  });

  it('renders no section when there are no published reviews', () => {
    expect(renderToStaticMarkup(<FeaturedReviews reviews={[]} />)).toBe('');
  });
});
