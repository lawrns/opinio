import { useId } from 'react';

const STAR_PATH =
  'm12 2.5 2.76 5.6 6.18.9-4.47 4.35 1.05 6.15L12 16.6l-5.52 2.9 1.05-6.15L3.06 9l6.18-.9L12 2.5Z';

/** Returns a clear Spanish sentiment label for a 1-5 rating. */
export function ratingSentimentLabel(rating: number): string {
  if (rating >= 4.5) return 'Excelente';
  if (rating >= 3.8) return 'Muy bueno';
  if (rating >= 2.8) return 'Regular';
  if (rating >= 1.8) return 'Malo';
  return 'Muy malo';
}

/** A published review's rating or arithmetic average rendered as plain filled stars in one green hue. */
export function StarRating({
  rating,
  size = 'md',
  label,
}: {
  rating: number;
  size?: 'sm' | 'md';
  label?: string;
}) {
  const clipPrefix = useId();
  const value = Math.max(0, Math.min(5, Number.isFinite(rating) ? rating : 0));
  const formatted = Number.isInteger(value) ? String(value) : value.toFixed(1);
  const starSize = size === 'sm' ? 'size-4' : 'size-5';

  return (
    <span
      role="img"
      aria-label={label || `${formatted} de 5 estrellas`}
      className="inline-flex shrink-0 items-center gap-0.5"
    >
      {Array.from({ length: 5 }, (_, index) => {
        const fillFraction = Math.min(1, Math.max(0, value - index));
        const clipId = `${clipPrefix}-star-${index}`;

        return (
          <svg
            key={index}
            viewBox="0 0 24 24"
            aria-hidden="true"
            className={`${starSize} shrink-0`}
          >
            {fillFraction > 0 && fillFraction < 1 && (
              <defs>
                <clipPath id={clipId}>
                  <rect x="0" y="0" width={24 * fillFraction} height="24" />
                </clipPath>
              </defs>
            )}
            <path d={STAR_PATH} fill="var(--op-star-empty)" />
            {fillFraction === 1 && <path d={STAR_PATH} fill="var(--op-verified-ink)" />}
            {fillFraction > 0 && fillFraction < 1 && (
              <path d={STAR_PATH} fill="var(--op-verified-ink)" clipPath={`url(#${clipId})`} />
            )}
          </svg>
        );
      })}
    </span>
  );
}
