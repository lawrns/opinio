'use client';

import { useEffect, useRef, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ShopRow } from '@/components/ShopRow';
import { CATEGORY_GROUPS } from '@/lib/category-groups';

interface BusinessItem {
  id: number;
  slug: string;
  brand_name: string;
  legal_name: string | null;
  category: string;
  domain: string | null;
  logo_url: string | null;
  operating_area: string | null;
  claimed: boolean;
  review_count: number;
  average_rating: number | string | null;
}

type SortOrder = 'rating' | 'reviews';
interface DirectoryFilters { query: string; category: string; rating: number; sort: SortOrder }

const PAGE_SIZE = 20;
const CATEGORY_LABELS = ['Todos', ...CATEGORY_GROUPS.map((group) => group.label)];
const SUGGESTED_CATEGORIES = CATEGORY_GROUPS.slice(0, 6);
const RATINGS = [0, 1, 2, 3, 4, 4.5, 5];

function formatInt(n: number): string {
  return Math.trunc(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function buildSearchParams(filters: DirectoryFilters, offset: number): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set('q', filters.query.trim());
  if (filters.category !== 'Todos') params.set('category', filters.category);
  if (filters.rating > 0) params.set('rating', String(filters.rating));
  params.set('sort', filters.sort);
  params.set('limit', String(PAGE_SIZE));
  params.set('offset', String(offset));
  return params;
}

function VerificarContent() {
  const searchParams = useSearchParams();
  const writeReview = searchParams.get('accion') === 'opinar';
  const searchTerm = searchParams.get('q') || '';
  const selectedCategory = searchParams.get('categoria') || searchParams.get('cat') || 'Todos';
  const ratingParam = Number(searchParams.get('rating') || 0);
  const minimumRating = Number.isFinite(ratingParam) && ratingParam >= 0 && ratingParam <= 5 ? ratingParam : 0;
  const sortParam = searchParams.get('sort');
  const sortOrder: SortOrder = sortParam === 'rating' || sortParam === 'reviews' ? sortParam : 'reviews';

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [businesses, setBusinesses] = useState<BusinessItem[]>([]);
  const [totalResults, setTotalResults] = useState(0);
  const [error, setError] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const queryGenerationRef = useRef(0);
  const loadMoreControllerRef = useRef<AbortController | null>(null);

  const activeFilterCount =
    (selectedCategory !== 'Todos' ? 1 : 0) +
    (minimumRating > 0 ? 1 : 0) +
    (sortOrder !== 'reviews' ? 1 : 0);
  const hasFilters = Boolean(searchTerm) || activeFilterCount > 0;

  useEffect(() => {
    queryGenerationRef.current += 1;
    const generation = queryGenerationRef.current;
    loadMoreControllerRef.current?.abort();
    loadMoreControllerRef.current = null;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setLoadingMore(false);
      setError(false);
      setLoadMoreError(false);
      const params = buildSearchParams(
        { query: searchTerm, category: selectedCategory, rating: minimumRating, sort: sortOrder },
        0,
      );
      try {
        const response = await fetch(`/api/v1/search?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error('Search failed');
        const data = await response.json();
        if (!controller.signal.aborted && generation === queryGenerationRef.current) {
          const results: BusinessItem[] = data.results || [];
          setBusinesses(results);
          setTotalResults(Number(data.total_results) || results.length);
        }
      } catch {
        if (!controller.signal.aborted && generation === queryGenerationRef.current) setError(true);
      } finally {
        if (!controller.signal.aborted && generation === queryGenerationRef.current) setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
      loadMoreControllerRef.current?.abort();
      loadMoreControllerRef.current = null;
    };
  }, [searchTerm, selectedCategory, minimumRating, sortOrder, attempt]);

  async function loadMore() {
    if (loadingMore || businesses.length >= totalResults) return;
    const generation = queryGenerationRef.current;
    loadMoreControllerRef.current?.abort();
    const controller = new AbortController();
    loadMoreControllerRef.current = controller;

    setLoadingMore(true);
    setLoadMoreError(false);
    const params = buildSearchParams(
      { query: searchTerm, category: selectedCategory, rating: minimumRating, sort: sortOrder },
      businesses.length,
    );
    try {
      const response = await fetch(`/api/v1/search?${params}`, { signal: controller.signal });
      if (!response.ok) throw new Error('Load more failed');
      const data = await response.json();
      if (controller.signal.aborted || generation !== queryGenerationRef.current) return;
      const incoming: BusinessItem[] = data.results || [];
      setBusinesses((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const unique = incoming.filter((item) => !seen.has(item.id));
        return [...prev, ...unique];
      });
      if (Number.isFinite(Number(data.total_results))) {
        setTotalResults(Number(data.total_results));
      }
    } catch {
      if (!controller.signal.aborted && generation === queryGenerationRef.current) {
        setLoadMoreError(true);
      }
    } finally {
      if (loadMoreControllerRef.current === controller) {
        loadMoreControllerRef.current = null;
        setLoadingMore(false);
      }
    }
  }

  function updateFilters(changes: Partial<DirectoryFilters>) {
    const next = { query: searchTerm, category: selectedCategory, rating: minimumRating, sort: sortOrder, ...changes };
    const params = new URLSearchParams();
    if (next.query) params.set('q', next.query);
    if (next.category !== 'Todos') params.set('categoria', next.category);
    if (next.rating > 0) params.set('rating', String(next.rating));
    if (next.sort !== 'reviews') params.set('sort', next.sort);
    if (writeReview) params.set('accion', 'opinar');
    const nextUrl = `/verificar${params.size ? `?${params}` : ''}`;
    if (nextUrl === `${window.location.pathname}${window.location.search}`) return;
    setLoading(true);
    window.history.replaceState(null, '', nextUrl);
  }

  const clearFilters = () => updateFilters({ query: '', category: 'Todos', rating: 0, sort: 'reviews' });
  const selectClass =
    'min-h-11 w-full rounded-[var(--op-radius-control)] border border-op-strong bg-op-sheet px-3 text-sm text-op-ink transition-colors focus:border-op-green-dark';
  const categoryOptions = CATEGORY_LABELS.includes(selectedCategory)
    ? CATEGORY_LABELS
    : [...CATEGORY_LABELS, selectedCategory];
  const hasMore = businesses.length < totalResults;
  const resultSummary = hasMore
    ? `Mostrando ${formatInt(businesses.length)} de ${formatInt(totalResults)} tiendas`
    : `${formatInt(totalResults)} ${totalResults === 1 ? 'tienda encontrada' : 'tiendas encontradas'}`;

  return (
    <div>
      <section className="border-b border-op-border bg-op-sheet py-8 sm:py-12">
        <div className="op-container">
          <div className="max-w-2xl">
            <p className="op-eyebrow">
              {writeReview ? 'Escribir una opinión' : 'Buscador de tiendas en México'}
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-op-ink sm:text-4xl">
              {writeReview ? 'Encuentra la tienda sobre la que quieres opinar' : 'Busca una tienda antes de comprar'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-op-secondary sm:text-base">
              {writeReview
                ? 'Confirma el nombre y dominio del comercio antes de compartir tu experiencia.'
                : 'Consulta opiniones publicadas, calificaciones y datos registrados de cada comercio.'}
            </p>
          </div>

          <section aria-label="Buscar y filtrar tiendas" className="mt-6">
            <label htmlFor="business-search" className="mb-2 block text-sm font-semibold text-op-ink">
              Nombre, dominio, RFC o teléfono
            </label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-op-muted"
                />
                <input
                  id="business-search"
                  type="search"
                  value={searchTerm}
                  maxLength={200}
                  onChange={(event) => updateFilters({ query: event.target.value })}
                  placeholder="Ej. Luuna, luuna.mx o un RFC"
                  autoComplete="off"
                  className="min-h-12 w-full rounded-[var(--op-radius-control)] border border-op-strong bg-op-canvas py-2.5 pl-11 pr-12 text-base text-op-ink transition-colors focus:border-op-green-dark focus:bg-op-sheet"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => updateFilters({ query: '' })}
                    aria-label="Borrar búsqueda"
                    className="absolute right-1 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-[var(--op-radius-control)] text-op-muted hover:bg-op-shaded hover:text-op-ink"
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="button"
                aria-expanded={filtersOpen}
                aria-controls="verificar-filters-panel"
                onClick={() => setFiltersOpen((open) => !open)}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[var(--op-radius-control)] border border-op-strong bg-op-sheet px-4 text-sm font-semibold text-op-ink transition-colors hover:bg-op-shaded md:hidden"
              >
                <SlidersHorizontal size={16} aria-hidden="true" />
                <span>Filtrar</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-op-green-dark px-1.5 text-xs font-semibold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            <div
              id="verificar-filters-panel"
              className={`${filtersOpen ? 'block' : 'hidden'} mt-5 border-t border-op-border pt-5 md:block`}
            >
              <div role="group" aria-label="Categorías de tiendas" className="flex flex-wrap gap-2">
                {categoryOptions.map((category) => (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={selectedCategory === category}
                    onClick={() => updateFilters({ category })}
                    className={`min-h-11 rounded-full border px-4 text-xs font-semibold transition-colors md:min-h-10 ${
                      selectedCategory === category
                        ? 'border-op-ink bg-op-ink text-white'
                        : 'border-op-border bg-op-sheet text-op-secondary hover:border-op-strong hover:bg-op-shaded hover:text-op-ink'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>

              <div className="mt-4 grid gap-4 md:max-w-xl md:grid-cols-2">
                <div>
                  <label htmlFor="business-rating" className="mb-1.5 block text-xs font-semibold text-op-secondary">
                    Calificación mínima
                  </label>
                  <select
                    id="business-rating"
                    value={minimumRating}
                    onChange={(event) => updateFilters({ rating: Number(event.target.value) })}
                    className={selectClass}
                  >
                    {[...RATINGS, ...(!RATINGS.includes(minimumRating) ? [minimumRating] : [])]
                      .sort((a, b) => a - b)
                      .map((rating) => (
                        <option key={rating} value={rating}>
                          {rating === 0
                            ? 'Todas las calificaciones'
                            : rating === 5
                              ? '5 estrellas'
                              : `${Number.isInteger(rating) ? String(rating) : rating.toFixed(1)} estrellas o más`}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="business-sort" className="mb-1.5 block text-xs font-semibold text-op-secondary">
                    Ordenar por
                  </label>
                  <select
                    id="business-sort"
                    value={sortOrder}
                    onChange={(event) => updateFilters({ sort: event.target.value as SortOrder })}
                    className={selectClass}
                  >
                    <option value="reviews">Más opiniones publicadas</option>
                    <option value="rating">Mejor calificación</option>
                  </select>
                </div>
              </div>
            </div>
          </section>
        </div>
      </section>

      <div className="op-container py-6 sm:py-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <p role="status" aria-live="polite" className="font-medium text-op-secondary">
            {loading ? 'Buscando tiendas…' : error ? 'La búsqueda no está disponible' : resultSummary}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-op-green-dark underline underline-offset-4 hover:opacity-80"
            >
              Limpiar filtros
            </button>
          )}
        </div>

        <section aria-label="Resultados de búsqueda" aria-busy={loading}>
          {loading ? (
            <div className="grid gap-3 md:grid-cols-2" aria-hidden="true">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <div
                  key={item}
                  className="flex min-h-[72px] animate-pulse items-center gap-3 rounded-[var(--op-radius-card)] border border-op-border bg-op-sheet px-4 py-3 sm:min-h-[80px]"
                >
                  <div className="size-10 shrink-0 rounded-[var(--op-radius-control)] bg-op-shaded" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-1/2 rounded bg-op-inset" />
                    <div className="h-3 w-1/3 rounded bg-op-shaded" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div role="alert" className="rounded-[var(--op-radius-card)] border border-op-strong bg-op-sheet p-8 text-center">
              <AlertCircle aria-hidden="true" className="mx-auto mb-3 text-op-muted" />
              <h2 className="text-lg font-semibold text-op-ink">No pudimos cargar las tiendas</h2>
              <p className="mt-2 text-sm text-op-secondary">
                Intenta de nuevo. Conservamos tu búsqueda y tus filtros.
              </p>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setAttempt((value) => value + 1);
                }}
                className="op-button mx-auto mt-5"
              >
                <RefreshCw size={16} aria-hidden="true" /> Reintentar
              </button>
            </div>
          ) : businesses.length ? (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                {businesses.map((business) => (
                  <ShopRow
                    key={business.id}
                    slug={business.slug}
                    name={business.brand_name}
                    logoUrl={business.logo_url}
                    category={business.category}
                    subtitle={business.domain || business.operating_area || business.category}
                    reviewCount={Number(business.review_count) || 0}
                    averageRating={business.average_rating}
                    mode={writeReview ? 'review' : 'profile'}
                  />
                ))}
              </div>

              {(hasMore || loadMoreError) && (
                <div className="mt-8 flex flex-col items-center gap-3 text-center">
                  <p className="text-xs text-op-muted">{resultSummary}</p>
                  {loadMoreError && (
                    <p role="alert" className="text-xs font-medium text-op-danger">
                      No pudimos cargar más tiendas. Intenta de nuevo.
                    </p>
                  )}
                  {hasMore && (
                    <button
                      type="button"
                      onClick={loadMore}
                      disabled={loadingMore}
                      className="op-button-secondary min-h-11 px-6 disabled:opacity-60"
                    >
                      {loadingMore ? 'Cargando…' : 'Mostrar más'}
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="mx-auto max-w-2xl rounded-[var(--op-radius-card)] border border-op-border bg-op-sheet p-8 text-center sm:p-10">
              <Search size={28} className="mx-auto mb-3 text-op-muted" aria-hidden="true" />
              <h2 className="break-words text-xl font-semibold text-op-ink">
                {searchTerm ? `No encontramos “${searchTerm}”` : 'No hay tiendas con estos filtros'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-op-secondary">
                Revisa la ortografía o los acentos, prueba con el dominio web (por ejemplo, tienda.mx) o con el RFC completo. También puedes quitar filtros o explorar por categoría.
              </p>

              <div className="mt-6">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-op-muted">
                  Explorar por categoría
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {SUGGESTED_CATEGORIES.map((group) => (
                    <button
                      key={group.slug}
                      type="button"
                      onClick={() => updateFilters({ query: '', category: group.label, rating: 0 })}
                      className="min-h-11 rounded-full border border-op-border bg-op-canvas px-4 text-xs font-semibold text-op-secondary transition-colors hover:border-op-strong hover:bg-op-shaded hover:text-op-ink"
                    >
                      {group.label}
                    </button>
                  ))}
                </div>
              </div>

              <button type="button" onClick={clearFilters} className="op-button mt-6">
                Explorar todas las tiendas
              </button>
            </div>
          )}
        </section>

        <p className="mt-8 max-w-3xl text-xs leading-relaxed text-op-muted">
          Las estrellas muestran el promedio de las opiniones publicadas de cada comercio. Cada opinión indica su fecha y su nivel de comprobante.
        </p>
      </div>
    </div>
  );
}

export default function VerificarPage() {
  return (
    <div className="flex min-h-screen flex-col bg-op-canvas text-op-ink">
      <Navbar />
      <main id="contenido" tabIndex={-1} className="flex-1">
        <Suspense fallback={<p role="status" className="p-12 text-center text-sm text-op-secondary">Cargando buscador…</p>}>
          <VerificarContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
