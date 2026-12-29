'use client';

import { useState } from 'react';
import { Check, CornerDownRight, MessageSquareText, Search, SlidersHorizontal, X } from 'lucide-react';
import { StarRating, ratingSentimentLabel } from '@/components/StarRating';

export interface ReviewItem {
  id: number;
  rating: number;
  title: string | null;
  body: string;
  author_name: string;
  author_review_count?: number | null;
  verification_level: string;
  product_name: string | null;
  created_at: string;
  responder_name?: string | null;
  response_text?: string | null;
  response_created_at?: string | null;
}

const VERIFICATION_LABELS: Record<string, string> = {
  confirmed_payment: 'Pago confirmado',
  confirmed_store_order: 'Pedido conectado',
  reviewed_proof: 'Comprobante revisado',
  unverified_experience: 'Sin comprobante verificado',
};

const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const formatInt = (value: number) =>
  Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible';
  // Deterministic UTC-6 (America/Mexico_City) formatting so SSR and client hydration always match across all browsers
  const mx = new Date(date.getTime() - 6 * 3600_000);
  return `${mx.getUTCDate()} ${MONTHS_ES[mx.getUTCMonth()]} ${mx.getUTCFullYear()}`;
};

const selectClass =
  'min-h-11 w-full rounded-[var(--op-radius-control)] border border-op-strong bg-op-sheet px-3 text-sm text-op-ink';

export function PassportReviewsList({ reviews, brandName }: { reviews: ReviewItem[]; brandName: string }) {
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('recent');
  const [keyword, setKeyword] = useState('');
  const [ratings, setRatings] = useState<number[]>([]);
  const [repliedOnly, setRepliedOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [distributionOpen, setDistributionOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(10);

  if (reviews.length === 0) {
    return null;
  }

  const showFilterControls = reviews.length >= 10;
  const average = reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length;
  const replyCount = reviews.filter((review) => Boolean(review.response_text?.trim())).length;
  const normalizedKeyword = normalize(keyword.trim());
  const filtersApplied = filter !== 'all' || normalizedKeyword.length > 0 || ratings.length > 0 || repliedOnly;
  const filtered = reviews
    .filter((review) => {
      if (filter !== 'all' && review.verification_level !== filter) return false;
      if (ratings.length && !ratings.includes(Number(review.rating))) return false;
      if (repliedOnly && !review.response_text?.trim()) return false;
      return (
        !normalizedKeyword ||
        normalize([review.title, review.body, review.product_name].filter(Boolean).join(' ')).includes(normalizedKeyword)
      );
    })
    .sort((a, b) => {
      const dateOrder = new Date(b.created_at).getTime() - new Date(a.created_at).getTime() || b.id - a.id;
      return sort === 'lowest' ? a.rating - b.rating || dateOrder : sort === 'highest' ? b.rating - a.rating || dateOrder : dateOrder;
    });

  const clearFilters = () => {
    setFilter('all');
    setKeyword('');
    setRatings([]);
    setRepliedOnly(false);
    setVisibleCount(10);
  };

  const toggleRating = (rating: number) => {
    setRatings((current) => (current.includes(rating) ? current.filter((item) => item !== rating) : [...current, rating]));
    setVisibleCount(10);
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[290px_minmax(0,1fr)] lg:gap-7">
      <aside
        aria-label="Resumen y distribución de opiniones"
        className="rounded-[var(--op-radius-card)] border border-op-border bg-op-sheet p-4 sm:p-5 lg:sticky lg:top-24"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-op-ink tabular-nums">
              {average.toFixed(1)}
            </span>
            <span className="text-xs text-op-muted">de 5</span>
          </div>
          <span className="rounded-full border border-op-border bg-op-shaded px-2.5 py-0.5 text-xs font-semibold text-op-ink">
            {ratingSentimentLabel(average)}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <StarRating
            rating={average}
            size="sm"
            label={`Promedio de opiniones: ${average.toFixed(1).replace(/\.0$/, '')} de 5 estrellas`}
          />
          <span className="text-xs font-medium text-op-secondary tabular-nums">
            {formatInt(reviews.length)} {reviews.length === 1 ? 'opinión publicada' : 'opiniones publicadas'}
          </span>
        </div>

        <button
          type="button"
          aria-expanded={distributionOpen}
          aria-controls="review-rating-distribution"
          onClick={() => setDistributionOpen((open) => !open)}
          className="mt-2 flex min-h-11 w-full items-center justify-between border-t border-op-border text-left text-xs font-semibold text-op-green-dark lg:hidden"
        >
          Filtrar por estrellas {ratings.length > 0 ? `(${ratings.length})` : ''}
          <span aria-hidden="true">{distributionOpen ? '−' : '+'}</span>
        </button>
        <fieldset id="review-rating-distribution" className={`${distributionOpen ? 'block' : 'hidden'} border-t border-op-border pt-3 lg:mt-4 lg:block`}>
          <legend className="sr-only">Filtrar por número de estrellas</legend>
          <div className="space-y-0.5">
            {[5, 4, 3, 2, 1].map((rating) => {
              const count = reviews.filter((review) => Number(review.rating) === rating).length;
              const percent = Math.round((count / reviews.length) * 100);
              const selected = ratings.includes(rating);
              return (
                <label
                  key={rating}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-[var(--op-radius-control)] px-2 text-xs transition-colors ${
                    selected ? 'bg-op-green-soft font-semibold text-op-ink' : 'hover:bg-op-shaded'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleRating(rating)}
                    className="size-4 shrink-0 accent-[var(--op-verified-ink)]"
                    aria-label={`${rating} ${rating === 1 ? 'estrella' : 'estrellas'}: ${count} ${
                      count === 1 ? 'opinión' : 'opiniones'
                    }, ${percent}%`}
                  />
                  <span className="w-7 shrink-0 font-semibold text-op-ink tabular-nums" aria-hidden="true">
                    {rating} ★
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-op-shaded"
                  >
                    <span
                      className="block h-full rounded-full bg-op-green-dark transition-all duration-300"
                      style={{ width: `${percent}%` }}
                    />
                  </span>
                  <span aria-hidden="true" className="w-9 shrink-0 text-right font-medium text-op-ink tabular-nums">
                    {percent}%
                  </span>
                  <span aria-hidden="true" className="w-7 shrink-0 text-right text-op-muted tabular-nums">
                    ({count})
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {replyCount > 0 && (
          <div className="mt-3 flex items-center gap-2 border-t border-op-border pt-3 text-op-secondary">
            <MessageSquareText className="size-4 shrink-0 text-op-green-dark" aria-hidden="true" />
            <p className="text-xs leading-snug">
              {replyCount} {replyCount === 1 ? 'opinión tiene' : 'opiniones tienen'} respuesta del comercio.
            </p>
          </div>
        )}
      </aside>

      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p role="status" aria-live="polite" className="text-sm font-medium text-op-secondary tabular-nums">
            {formatInt(filtered.length)} de {formatInt(reviews.length)}{' '}
            {reviews.length === 1 ? 'opinión' : 'opiniones'}
            {ratings.length > 0 ? ` · ${[...ratings].sort().join(', ')} estrellas` : ''}
          </p>

          <div className="flex items-center gap-2">
            {filtersApplied && (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-11 px-2 text-xs font-semibold text-op-green-dark underline underline-offset-4"
              >
                Limpiar filtros
              </button>
            )}
            {showFilterControls && (
              <button
                type="button"
                aria-expanded={filtersOpen}
                aria-controls="review-filters-panel"
                onClick={() => setFiltersOpen((open) => !open)}
                className="op-button-secondary min-h-11 px-4 text-xs"
              >
                <SlidersHorizontal className="size-4" aria-hidden="true" />
                <span>Filtrar</span>
              </button>
            )}
          </div>
        </div>

        {showFilterControls && filtersOpen && (
          <section
            id="review-filters-panel"
            aria-label="Buscar y ordenar opiniones"
            className="rounded-[var(--op-radius-card)] border border-op-border bg-op-sheet p-4 sm:p-5"
          >
            <label htmlFor="review-search" className="mb-1.5 block text-sm font-semibold text-op-ink">
              Busca en las opiniones
            </label>
            <div className="relative">
              <Search size={18} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-op-muted" />
              <input
                id="review-search"
                type="search"
                value={keyword}
                maxLength={150}
                onChange={(event) => {
                  setKeyword(event.target.value);
                  setVisibleCount(10);
                }}
                placeholder="Ej. entrega, calidad, atención…"
                className="min-h-11 w-full rounded-[var(--op-radius-control)] border border-op-strong bg-op-canvas py-2 pl-10 pr-11 text-sm text-op-ink transition-colors focus:border-op-green-dark focus:bg-op-sheet"
                aria-describedby="review-search-help"
              />
              {keyword && (
                <button
                  type="button"
                  onClick={() => {
                    setKeyword('');
                    setVisibleCount(10);
                  }}
                  aria-label="Borrar búsqueda en opiniones"
                  className="absolute right-0.5 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-op-muted"
                >
                  <X size={16} />
                </button>
              )}
            </div>
            <p id="review-search-help" className="mt-1.5 text-xs text-op-muted">
              Busca en el título, la experiencia y el producto o servicio.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
              <div className="min-w-0">
                <label htmlFor="review-filter" className="mb-1.5 block text-sm font-semibold text-op-ink">
                  Tipo de comprobante
                </label>
                <select
                  id="review-filter"
                  value={filter}
                  onChange={(event) => {
                    setFilter(event.target.value);
                    setVisibleCount(10);
                  }}
                  className={selectClass}
                >
                  <option value="all">Todos los comprobantes</option>
                  {Object.entries(VERIFICATION_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label} ({reviews.filter((review) => review.verification_level === value).length})
                    </option>
                  ))}
                </select>
              </div>
              <div className="min-w-0">
                <label htmlFor="review-sort" className="mb-1.5 block text-sm font-semibold text-op-ink">
                  Ordenar por
                </label>
                <select
                  id="review-sort"
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    setVisibleCount(10);
                  }}
                  className={selectClass}
                >
                  <option value="recent">Más recientes</option>
                  <option value="lowest">Menor calificación</option>
                  <option value="highest">Mayor calificación</option>
                </select>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-op-ink">
                <input
                  type="checkbox"
                  checked={repliedOnly}
                  onChange={(event) => {
                    setRepliedOnly(event.target.checked);
                    setVisibleCount(10);
                  }}
                  className="size-4 accent-[var(--op-verified-ink)]"
                />
                Con respuesta del comercio
              </label>
              {filtersApplied && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-11 text-sm font-semibold text-op-green-dark underline underline-offset-4"
                >
                  Limpiar filtros
                </button>
              )}
            </div>
          </section>
        )}

        {filtered.length ? (
          <>
            {filtered.slice(0, visibleCount).map((review) => {
              const withEvidence = ['confirmed_payment', 'confirmed_store_order', 'reviewed_proof'].includes(
                review.verification_level
              );
              return (
                <article
                  key={review.id}
                  className="rounded-[var(--op-radius-card)] border border-op-border bg-op-sheet p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-op-border pb-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex size-10 shrink-0 items-center justify-center rounded-full border border-op-border bg-op-shaded text-xs font-bold text-op-ink"
                      >
                        {review.author_name.trim().slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 break-words text-sm font-bold text-op-ink">
                          <span>{review.author_name}</span>
                          {review.author_review_count ? (
                            <span className="inline-flex items-center rounded-[var(--op-radius-control)] border border-op-border bg-op-shaded px-2 py-0.5 text-xs font-medium text-op-secondary tabular-nums">
                              {review.author_review_count} {review.author_review_count === 1 ? 'opinión' : 'opiniones'}
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-xs text-op-muted">
                          Publicado el {formatDate(review.created_at)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                        withEvidence
                          ? 'border border-op-green-border bg-op-green-soft text-op-green-dark'
                          : 'bg-op-shaded text-op-secondary'
                      }`}
                    >
                      {withEvidence && <Check size={13} className="text-op-green-dark" aria-hidden="true" />}
                      {VERIFICATION_LABELS[review.verification_level] || 'Comprobante no especificado'}
                    </span>
                  </div>

                  <div className="my-3">
                    <StarRating rating={Number(review.rating)} size="sm" />
                  </div>
                  {review.title && <h3 className="mb-1.5 break-words text-base font-bold text-op-ink">{review.title}</h3>}
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-op-secondary">
                    {review.body}
                  </p>
                  {review.product_name && (
                    <p className="mt-3 inline-block rounded-[var(--op-radius-control)] bg-op-shaded px-2.5 py-1 text-xs font-medium text-op-muted">
                      Producto o servicio: {review.product_name}
                    </p>
                  )}
                  {review.response_text && (
                    <div className="mt-4 rounded-[var(--op-radius-control)] border border-op-border bg-op-canvas p-3.5">
                      <p className="flex items-center gap-2 text-sm font-bold text-op-ink">
                        <CornerDownRight size={16} className="text-op-green-dark" aria-hidden="true" />
                        Respuesta de {review.responder_name || brandName}
                      </p>
                      {review.response_created_at && (
                        <p className="mt-0.5 text-xs text-op-muted">
                          {formatDate(review.response_created_at)}
                        </p>
                      )}
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-op-secondary">
                        {review.response_text}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
            {visibleCount < filtered.length && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((count) => count + 10)}
                  className="op-button-secondary tabular-nums"
                >
                  Mostrar más opiniones ({Math.min(visibleCount, filtered.length)} de {filtered.length})
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-[var(--op-radius-card)] border border-op-border bg-op-sheet p-8 text-center">
            <Search size={24} className="mx-auto mb-3 text-op-muted" aria-hidden="true" />
            <h3 className="text-base font-semibold text-op-ink">No hay opiniones que coincidan</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-op-secondary">
              Prueba con otra palabra o quita algún filtro para seguir leyendo.
            </p>
            {filtersApplied && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 min-h-11 text-sm font-semibold text-op-green-dark underline underline-offset-4"
              >
                Ver todas las opiniones
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
