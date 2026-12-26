import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';
import type { FeaturedShop } from '@/lib/featured-shops';
import { recordedPhone, recordedValue, specificArea, type PassportFactsInput } from '@/lib/passport-facts';

interface RegisteredFactsProps {
  brandName: string;
  category: string;
  facts: PassportFactsInput;
  rfcLabel: string;
  verificationLabel: string;
  relatedShops: FeaturedShop[];
}

/** What Opinio has on record for a shop without reviews, and where to look next. */
export function RegisteredFacts({ brandName, category, facts, rfcLabel, verificationLabel, relatedShops }: RegisteredFactsProps) {
  const rfc = recordedValue(facts.rfc);
  const rows: Array<[string, string | null]> = [
    ['Razón social', recordedValue(facts.legal_name)],
    ['RFC', rfc && `${rfc} · ${rfcLabel}`],
    ['Teléfono', recordedPhone(facts.phone)],
    ['Domicilio o zona', specificArea(facts.operating_area)],
    ['Sitio web', recordedValue(facts.domain)],
    ['Categoría', category],
    ['Nivel de verificación', verificationLabel],
  ];
  const missing = rows.filter(([, value]) => !value).map(([label]) => (label === 'RFC' ? label : label.toLowerCase()));

  return (
    <section className="mb-14 scroll-mt-28" id="datos-registrados">
      <h2 className="border-b border-op-border pb-4 text-2xl font-extrabold tracking-tight text-op-ink">
        Datos registrados de {brandName}
      </h2>
      <dl className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(([label, value]) =>
          value ? (
            <div key={label}>
              <dt className="text-xs font-semibold text-op-muted">{label}</dt>
              <dd className="mt-1 break-words text-sm leading-relaxed text-op-ink">{value}</dd>
            </div>
          ) : null,
        )}
      </dl>
      <p className="mt-6 max-w-3xl text-sm leading-relaxed text-op-secondary">
        {missing.length > 0 && `Opinio no tiene registrado: ${missing.join(', ')}. `}
        Antes de pagar, compara estos datos con los que aparecen en el sitio y en la factura de la tienda.
      </p>
      {relatedShops.length > 0 && (
        <div className="mt-10">
          <h3 className="text-lg font-bold text-op-ink">Otras tiendas de {category}</h3>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relatedShops.map((shop) => (
              <li key={shop.slug}>
                <Link
                  href={`/b/${encodeURIComponent(shop.slug)}`}
                  className="flex min-h-14 items-center gap-3 rounded-2xl border border-op-border bg-white p-3 text-sm font-semibold text-op-ink transition-colors hover:border-op-strong hover:text-op-green-dark"
                >
                  <BrandLogo name={shop.brand_name} src={shop.logo_url} category={shop.category} sizeClass="size-9" />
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
