import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { StarRating } from '@/components/StarRating';

export interface ShopRowProps {
  slug: string;
  name: string;
  logoUrl?: string | null;
  category?: string | null;
  subtitle?: string | null;
  /** Pass `null`/`undefined` when review stats are not loaded on the route; pass `0` when known zero. */
  reviewCount?: number | null;
  averageRating?: number | string | null;
  mode?: 'profile' | 'review';
  dataCta?: string;
}

function formatInt(n: number): string {
  return Math.trunc(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function ShopRow({
  slug,
  name,
  logoUrl,
  category,
  subtitle,
  reviewCount,
  averageRating,
  mode = 'profile',
  dataCta,
}: ShopRowProps) {
  const href = mode === 'review'
    ? `/escribir-opinion/${encodeURIComponent(slug)}`
    : `/b/${encodeURIComponent(slug)}`;

  const count = reviewCount == null ? null : Number(reviewCount);
  const rating = averageRating == null ? null : Number(averageRating);
  const hasRating = count !== null && count > 0 && rating !== null && Number.isFinite(rating);
  const displaySubtitle = subtitle?.trim() || category?.trim() || 'México';

  return (
    <Link
      href={href}
      data-cta={dataCta ?? (mode === 'review' ? 'search_write_review' : 'search_open_passport')}
      className="group flex min-h-[72px] w-full items-center gap-3 rounded-[var(--op-radius-card)] border border-op-border bg-op-sheet px-4 py-3 text-left transition-colors hover:border-op-strong hover:bg-op-shaded/50 sm:min-h-[80px] sm:gap-4"
    >
      <BrandLogo name={name} src={logoUrl} category={category} sizeClass="size-10" />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-op-ink group-hover:text-op-green-dark sm:text-base" title={name}>
          {name}
        </p>
        <p className="mt-0.5 truncate text-xs text-op-muted" title={displaySubtitle}>
          {displaySubtitle}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {hasRating ? (
          <div className="flex flex-col items-end gap-0.5">
            <div className="flex items-center gap-1.5">
              <StarRating
                rating={rating}
                size="sm"
                label={`${rating.toFixed(1)} de 5 estrellas`}
              />
              <span className="text-sm font-semibold tabular-nums text-op-ink">
                {rating.toFixed(1)}
              </span>
            </div>
            <span className="text-xs text-op-muted">
              {formatInt(count)} {count === 1 ? 'opinión' : 'opiniones'}
            </span>
          </div>
        ) : (
          <span className="text-xs font-medium text-op-secondary">
            {count === 0 ? 'Sin opiniones' : 'Ver datos'}
          </span>
        )}
        <ChevronRight
          size={18}
          aria-hidden="true"
          className="shrink-0 text-op-muted transition-transform group-hover:translate-x-0.5 group-hover:text-op-green-dark"
        />
      </div>
    </Link>
  );
}
