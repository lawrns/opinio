import Link from 'next/link';
import {
  Buildings,
  ChatsCircle,
  CheckCircle,
  Star,
  ArrowUpRight,
} from '@phosphor-icons/react/dist/ssr';

const PILLARS = [
  {
    Icon: Buildings,
    eyebrow: '01 · EXISTE',
    title: '¿Quién vende?',
    body: 'El perfil reúne los datos registrados del comercio: razón social, RFC, registro en el directorio del INEGI (DENUE), sitio web, teléfono y zona. Cada dato aparece con su fuente y sólo cuando está publicado.',
    bullets: ['Razón social y RFC cuando están registrados', 'Sitio web, teléfono y zona de operación', 'Fuentes públicas separadas de lo verificado'],
  },
  {
    Icon: Star,
    eyebrow: '02 · OPINIONES',
    title: '¿Qué dicen?',
    body: 'Cada opinión publicada es de una persona y muestra su fecha, su calificación y el nivel de comprobante que la respalda. El promedio de estrellas se calcula sobre todas las opiniones publicadas del perfil.',
    bullets: ['Fecha, autor y calificación visibles', 'Nivel de comprobante en cada opinión', 'Promedio calculado sobre opiniones publicadas'],
  },
  {
    Icon: ChatsCircle,
    eyebrow: '03 · RESUELVE',
    title: '¿Qué pasa si algo sale mal?',
    body: 'El comercio puede responder cada opinión y los casos de atención quedan con su seguimiento público, desde el reclamo registrado hasta el cierre confirmado por quien compró.',
    bullets: ['Respuestas públicas del comercio', 'Casos con seguimiento y fechas', 'Cierre confirmado por quien compró'],
  },
];

const LABELS = [
  { name: 'Pago confirmado', detail: 'La opinión está ligada a un pedido entregado del comercio.' },
  { name: 'Pedido conectado', detail: 'El pedido existe en el registro que el comercio conectó a Opinio.' },
  { name: 'Comprobante revisado', detail: 'Se revisó un comprobante de compra antes de publicar la opinión.' },
  { name: 'Sin comprobante verificado', detail: 'Opinión publicada sin un comprobante de compra asociado.' },
];

export function ProofBentoGrid() {
  return (
    <div className="space-y-16 py-10 sm:space-y-20 sm:py-14">
      {/* ========================================================================= */}
      {/* SECTION 1: 3 CALM PILLAR CARDS                                            */}
      {/* ========================================================================= */}
      <section className="op-container" aria-labelledby="pillars-heading">
        <div className="mb-10 grid items-end gap-6 border-b border-op-border pb-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-op-muted">
              Datos a la vista
            </span>
            <h2
              id="pillars-heading"
              className="mt-2 text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-op-ink sm:text-4xl"
            >
              Tres preguntas antes de pagar.
            </h2>
          </div>
          <p className="text-base leading-relaxed text-op-secondary">
            En internet cualquier página puede mostrar diez reseñas de cinco estrellas sin contexto. El perfil de Opinio organiza la información de cada comercio en tres bloques claros, sin resumirla en un puntaje.
          </p>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
          {PILLARS.map(({ Icon, eyebrow, title, body, bullets }) => (
            <div
              key={eyebrow}
              className="flex flex-col justify-between rounded-2xl border border-op-border bg-white p-6 shadow-flat sm:p-7"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-op-muted">
                    {eyebrow}
                  </span>
                  <span className="flex size-10 items-center justify-center rounded-xl border border-op-border bg-[#fcfbf3] text-op-ink">
                    <Icon className="size-5" />
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-bold tracking-tight text-op-ink">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-op-secondary">{body}</p>
                </div>
                <ul className="space-y-2 border-t border-op-border pt-4 text-xs leading-relaxed text-op-secondary">
                  {bullets.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle weight="fill" className="mt-0.5 size-3.5 shrink-0 text-op-green-dark" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 2: WHAT EACH REVIEW LABEL MEANS                                   */}
      {/* ========================================================================= */}
      <section className="op-container" aria-labelledby="labels-heading">
        <div className="rounded-[24px] border border-op-border bg-[#fcfbf3] p-6 shadow-flat sm:p-10">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-op-border pb-6">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-op-muted">
                Cómo leer una opinión
              </span>
              <h2
                id="labels-heading"
                className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-op-ink sm:text-3xl"
              >
                Cada opinión dice qué la respalda.
              </h2>
            </div>
            <Link
              href="/resenas-y-reputacion"
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-op-green-dark underline decoration-[#00b67a] decoration-2 underline-offset-4"
            >
              Cómo leer la evidencia
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LABELS.map((label) => (
              <div key={label.name} className="rounded-2xl border border-op-border bg-white p-4">
                <dt className="text-sm font-bold text-op-ink">{label.name}</dt>
                <dd className="mt-1.5 text-xs leading-relaxed text-op-secondary">{label.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
  );
}
