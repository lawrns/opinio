import Link from 'next/link';
import { Fingerprint, Receipt, ChatsCircle, ArrowUpRight, ShieldCheck } from '@phosphor-icons/react/dist/ssr';

export function ConnectedPipeline() {
  return (
    <section id="metodologia" className="border-t border-op-border bg-white pb-16 pt-12 sm:pb-20 sm:pt-16">
      <div className="op-container space-y-14">
        {/* Top Methodology & Editorial Overview */}
        <div className="grid gap-6 md:grid-cols-2 md:gap-16">
          <div>
            <p className="op-eyebrow mb-3">Cómo funciona</p>
            <h2 className="max-w-md text-3xl font-extrabold leading-tight tracking-[-0.03em] text-op-ink sm:text-4xl">
              Las estrellas son el inicio.
              <br />
              Los datos cuentan el resto.
            </h2>
          </div>
          <p className="max-w-lg self-end text-base leading-relaxed text-op-secondary">
            Un promedio de estrellas dice poco por sí solo. El perfil junta los datos registrados del comercio, las opiniones publicadas de sus clientes y el seguimiento de sus casos. No resumimos todo en un número.
          </p>
        </div>

        {/* 3 Pillar Pipeline Cards (Preserves required SEO link to /resenas-y-reputacion) */}
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Fingerprint,
              number: '01',
              title: 'Existe',
              subtitle: 'Conoce quién está detrás.',
              body: 'Consulta la razón social, el RFC, los canales de contacto y el sitio web de cada comercio. Los datos tomados de fuentes públicas y los datos registrados se muestran por separado.',
            },
            {
              icon: Receipt,
              number: '02',
              title: 'Opinan',
              subtitle: (
                <Link
                  href="/resenas-y-reputacion"
                  className="underline decoration-[#00b67a] decoration-2 underline-offset-4 hover:text-op-green-dark"
                >
                  Lee opiniones con contexto.
                </Link>
              ),
              body: 'Revisa qué comprobante respalda cada opinión: pago confirmado, pedido conectado, comprobante revisado o sin comprobante verificado. Cada una indica su fecha.',
            },
            {
              icon: ChatsCircle,
              number: '03',
              title: 'Resuelve',
              subtitle: 'Mira qué pasa después.',
              body: 'Consulta las respuestas de la tienda y el historial de casos. Distinguimos una respuesta del comercio de una solución confirmada por quien compró.',
            },
          ].map(({ icon: Icon, number, title, subtitle, body }) => (
            <div
              key={number}
              className="rounded-2xl border border-op-border bg-[#fcfbf3] p-6 shadow-flat sm:p-7"
            >
              <div className="mb-5 flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-xl border border-op-border bg-white text-op-ink">
                  <Icon aria-hidden="true" className="size-5.5" />
                </span>
                <span className="font-mono text-xs font-semibold text-op-muted">PILAR {number}</span>
              </div>
              <h3 className="text-xl font-bold tracking-tight text-op-ink">{title}</h3>
              <p className="mb-2.5 mt-1.5 text-sm font-semibold text-op-ink">{subtitle}</p>
              <p className="text-sm leading-relaxed text-op-secondary">{body}</p>
            </div>
          ))}
        </div>

        {/* Trustpilot-inspired Mint Green Banner (#b2f8cc) + Dark Forest Report Box (#0a2e1d) */}
        <div
          id="independencia"
          className="relative overflow-hidden rounded-[24px] bg-[#b2f8cc] p-6 text-[#1b1a1b] shadow-flat sm:p-10 lg:p-12"
        >
          <div className="relative z-10 grid gap-10 lg:grid-cols-[1.05fr_1.15fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-[#0a2e1d] px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#b2f8cc]">
                Sin puntajes opacos
              </span>
              <h3 className="mt-4 text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1b1a1b] sm:text-4xl">
                Somos Opinio México.
              </h3>
              <p className="mt-4 text-base leading-relaxed text-[#1b1a1b]/85">
                No hay un número que lo resuma todo: ves el promedio de las opiniones publicadas, quién las escribió, cuándo se publicaron y qué comprobante tiene cada una. Los datos del comercio y los casos quedan en el mismo perfil, con su fuente.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link
                  href="/resenas-y-reputacion"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#1b1a1b] px-6 py-3 text-sm font-bold text-white transition-all hover:bg-[#0a2e1d]"
                >
                  Cómo leer un perfil
                  <ArrowUpRight aria-hidden="true" className="size-4" />
                </Link>
                <Link
                  href="/directorio"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#1b1a1b]/25 bg-white/80 px-5 py-3 text-sm font-bold text-[#1b1a1b] transition-all hover:bg-white"
                >
                  Ver directorio público
                </Link>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[22px] bg-[#0a2e1d] p-6 text-white shadow-hero sm:p-8">
              <div className="relative z-10 flex items-center justify-between gap-3 border-b border-white/15 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-[#00b67a] text-[#0a2e1d]">
                    <ShieldCheck aria-hidden="true" className="size-5" weight="fill" />
                  </span>
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#b2f8cc]">
                      Qué muestra un perfil
                    </p>
                    <h4 className="text-base font-bold text-white">Datos concretos, no un resumen opaco</h4>
                  </div>
                </div>
              </div>

              <div className="relative z-10 mt-5 grid gap-3.5 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/15 bg-white/8 p-4">
                  <span className="font-mono text-lg font-extrabold tracking-tight text-[#04da8d]">Estrellas</span>
                  <h5 className="mt-1.5 text-sm font-bold text-white">Opiniones publicadas</h5>
                  <p className="mt-1 text-xs leading-relaxed text-white/75">
                    El promedio se calcula sobre las opiniones publicadas del comercio, no sobre una selección.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/8 p-4">
                  <span className="font-mono text-lg font-extrabold tracking-tight text-[#ffe400]">Comprobante</span>
                  <h5 className="mt-1.5 text-sm font-bold text-white">Nivel visible</h5>
                  <p className="mt-1 text-xs leading-relaxed text-white/75">
                    Cada opinión indica si tiene pago confirmado, pedido conectado, comprobante revisado o ninguno.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/8 p-4">
                  <span className="font-mono text-lg font-extrabold tracking-tight text-white/70">Fuente</span>
                  <h5 className="mt-1.5 text-sm font-bold text-white">Dato registrado</h5>
                  <p className="mt-1 text-xs leading-relaxed text-white/75">
                    Cada dato del comercio indica de dónde sale; si no está publicado, el perfil no lo inventa.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
