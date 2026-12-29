import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';
import type { FeaturedShop } from '@/lib/featured-shops';
import { recordedPhone, recordedValue, specificArea, type PassportFactsInput } from '@/lib/passport-facts';

interface RegisteredFactsProps {
  brandName: string;
  category: string;
  facts: PassportFactsInput;
  rfcLabel: string;
  relatedShops?: FeaturedShop[];
}

/** Compact record of what Opinio knows (and what is missing) for a business. */
export function RegisteredFacts({ brandName, category, facts, rfcLabel, relatedShops = [] }: RegisteredFactsProps) {
  const rfc = recordedValue(facts.rfc);
  const rows: Array<{ label: string; value: string | null; source?: string; mono?: boolean }> = [
    { label: 'Razón social', value: recordedValue(facts.legal_name) },
    { label: 'RFC', value: rfc, source: rfcLabel, mono: true },
    { label: 'Teléfono', value: recordedPhone(facts.phone) },
    { label: 'Domicilio o zona', value: specificArea(facts.operating_area) },
    { label: 'Sitio web', value: recordedValue(facts.domain) },
    { label: 'Categoría', value: category },
  ];
  const presentRows = rows.filter((row) => row.value);
  const missing = rows
    .filter((row) => !row.value)
    .map((row) => (row.label === 'RFC' ? row.label : row.label.toLowerCase()));

  return (
    <section
      className="scroll-mt-28 rounded-[var(--op-radius-card)] border border-op-border bg-op-sheet p-4 sm:p-5"
      id="datos-registrados"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-op-border pb-3">
        <h2 className="text-base font-bold tracking-tight text-op-ink">
          Lo que Opinio sabe de {brandName}
        </h2>
        <span className="text-xs text-op-muted">
          Datos registrados
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {presentRows.map((row) => (
          <div key={row.label} className="border-b border-op-border/60 pb-2 last:border-b-0 sm:border-b-0 sm:pb-0">
            <dt className="text-xs font-semibold text-op-muted">{row.label}</dt>
            <dd className="mt-0.5 break-words text-sm text-op-ink">
              <span className={row.mono ? 'font-data' : undefined}>{row.value}</span>
              {row.source ? (
                <span className="ml-1.5 text-xs text-op-muted">· {row.source}</span>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>

      {missing.length > 0 && (
        <p className="mt-3 border-t border-op-border pt-3 text-xs leading-relaxed text-op-secondary">
          <span className="font-semibold text-op-ink">Falta registrar:</span>{' '}
          {missing.join(', ')}.
        </p>
      )}

      {relatedShops.length > 0 && (
        <div className="mt-6 border-t border-op-border pt-5">
          <h3 className="text-base font-bold text-op-ink">Otras tiendas de {category}</h3>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedShops.map((shop) => (
              <li key={shop.slug}>
                <Link
                  href={`/b/${encodeURIComponent(shop.slug)}`}
                  className="flex min-h-12 items-center gap-3 rounded-[var(--op-radius-control)] border border-op-border bg-op-canvas px-3 py-2 text-sm font-semibold text-op-ink transition-colors hover:border-op-strong hover:text-op-green-dark"
                >
                  <BrandLogo name={shop.brand_name} src={shop.logo_url} category={shop.category} sizeClass="size-8" />
                  <span className="min-w-0 truncate">{shop.brand_name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
