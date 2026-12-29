import Link from 'next/link';
import { Building2, MessageSquareText, Scale, ShieldCheck } from 'lucide-react';

export interface SampleShopSummary {
  slug: string;
  brand_name: string;
  legal_name: string | null;
  rfc: string | null;
  review_count: number;
}

export function ConnectedPipeline({ sampleShop }: { sampleShop?: SampleShopSummary | null }) {
  return (
    <section id="metodologia" className="border-t border-op-border bg-op-canvas py-12 sm:py-16">
      <div className="op-container">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-12">
          <div>
            <p className="op-eyebrow mb-2">Metodología</p>
            <h2 className="text-2xl font-extrabold leading-tight tracking-[-0.025em] text-op-ink sm:text-3xl">
              Cómo leer un perfil
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-op-secondary sm:text-base">
              Un promedio de estrellas dice poco por sí solo. Cada perfil reúne los datos registrados del comercio, las opiniones publicadas de sus clientes y el seguimiento de sus casos.
            </p>
            <p className="mt-4 text-sm text-op-secondary">
              <Link href="/resenas-y-reputacion" className="op-link font-semibold">
                Lee opiniones con contexto.
              </Link>
            </p>
          </div>

          <div className="overflow-hidden rounded-[var(--op-radius-card)] border border-op-border bg-op-sheet shadow-flat">
            {sampleShop ? (
              <div className="border-b border-op-border bg-op-shaded/50 px-5 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/b/${encodeURIComponent(sampleShop.slug)}`}
                    className="text-sm font-semibold text-op-ink hover:text-op-green-dark"
                  >
                    Ejemplo real: {sampleShop.brand_name}
                  </Link>
                  {sampleShop.rfc ? (
                    <span className="font-data text-xs text-op-muted">{sampleShop.rfc}</span>
                  ) : null}
                </div>
              </div>
            ) : null}

            <ul className="divide-y divide-op-border">
              <li className="flex items-start gap-3.5 px-5 py-4">
                <Building2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-op-green-dark" />
                <div>
                  <h3 className="text-sm font-semibold text-op-ink">Identidad y razón social</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-op-secondary">
                    Razón social, RFC, domicilio y canales de contacto declarados para saber quién está detrás del sitio.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5 px-5 py-4">
                <MessageSquareText aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-op-green-dark" />
                <div>
                  <h3 className="text-sm font-semibold text-op-ink">Opiniones publicadas</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-op-secondary">
                    Experiencias de clientes mostradas con su tipo de comprobante disponible y sin ocultar reseñas negativas.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5 px-5 py-4">
                <Scale aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-op-green-dark" />
                <div>
                  <h3 className="text-sm font-semibold text-op-ink">Seguimiento de casos</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-op-secondary">
                    Si un pedido falla, puedes abrir un caso y dejar constancia de si el comercio respondió o resolvió.
                  </p>
                </div>
              </li>
            </ul>

            <div id="independencia" className="border-t border-op-border bg-op-shaded/50 px-5 py-3.5">
              <p className="flex items-center gap-2 text-xs leading-relaxed text-op-secondary">
                <ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-op-green-dark" />
                Los comercios no pagan para borrar opiniones ni para alterar el orden de sus datos públicos.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
