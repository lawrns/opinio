import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { StarRating } from '@/components/StarRating';

export interface FeaturedReview {
  id: number;
  rating: number;
  body: string;
  author_name: string;
  shop_name: string;
  shop_slug: string;
}

export function FeaturedReviews({ reviews }: { reviews: FeaturedReview[] }) {
  if (reviews.length === 0) return null;

  return (
    <section
      aria-labelledby="featured-reviews-heading"
      className="overflow-hidden border-y border-op-border bg-[var(--op-verified-tint)] py-12 sm:py-16"
    >
      <div className="op-container">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="op-eyebrow mb-2">Opiniones publicadas</p>
            <h2
              id="featured-reviews-heading"
              className="text-2xl font-extrabold tracking-[-0.025em] text-op-ink sm:text-3xl"
            >
              Lo que dicen las opiniones
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-op-secondary">
              Explora opiniones y conoce las tiendas detrás de cada una.
            </p>
          </div>
          <Link
            href="/directorio"
            className="op-link inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold"
          >
            Explorar tiendas <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <ul className="grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-3">
          {reviews.map((review) => (
            <li key={review.id} className="min-w-0">
              <article className="flex h-full flex-col rounded-[var(--op-radius-card)] border border-op-border bg-op-sheet p-5 shadow-flat sm:p-6">
                <div className="flex items-center gap-3">
                  <StarRating rating={review.rating} size="sm" />
                  <span className="font-data text-sm font-bold text-op-ink">
                    {review.rating}/5
                  </span>
                </div>
                <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-op-ink sm:text-base">
                  <p className="line-clamp-5">&ldquo;{review.body}&rdquo;</p>
                </blockquote>
                <div className="mt-5 border-t border-op-border pt-4">
                  <p className="truncate text-sm font-semibold text-op-ink">{review.author_name}</p>
                  <Link
                    href={`/b/${encodeURIComponent(review.shop_slug)}`}
                    className="op-link mt-1 inline-flex min-h-11 max-w-full items-center gap-1 text-sm font-medium"
                    aria-label={`Ver perfil de ${review.shop_name}`}
                  >
                    <span className="truncate">{review.shop_name}</span>
                    <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                  </Link>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
