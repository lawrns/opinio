import Link from 'next/link';
import { Brand } from './Brand';
import { FooterPreferencesButton } from './FooterPreferencesButton';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-op-border bg-op-sheet text-op-ink">
      <div className="op-container py-12">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <Brand />
            <p className="mt-4 text-sm font-normal leading-relaxed text-op-secondary">
              Consulta los datos registrados, las opiniones publicadas y el seguimiento de casos de tiendas en México.
            </p>
            <p className="mt-4 text-xs font-normal text-op-muted">
              Hecho para las compras en México · MX
            </p>
          </div>
          <nav aria-label="Enlaces para consumidores">
            <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-op-muted">
              Para quien compra
            </h2>
            <ul className="mt-3 space-y-0.5 text-sm text-op-secondary">
              {[
                ['/directorio', 'Directorio de tiendas'],
                ['/verificar', 'Buscar tiendas'],
                ['/verificar?accion=opinar', 'Escribir una opinión'],
                ['/caso/nuevo', 'Resolver un problema'],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link
                    className="inline-flex min-h-11 items-center font-normal underline-offset-4 transition-colors hover:text-op-green-dark hover:underline"
                    href={href}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Enlaces de Opinio">
            <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-op-muted">
              Conoce Opinio
            </h2>
            <ul className="mt-3 space-y-0.5 text-sm text-op-secondary">
              {[
                ['/#metodologia', 'Cómo leemos la evidencia'],
                ['/#independencia', 'Nuestra independencia'],
                ['/resenas-y-reputacion', 'Reseñas y reputación'],
                ['/blog', 'Blog editorial'],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link
                    className="inline-flex min-h-11 items-center font-normal underline-offset-4 transition-colors hover:text-op-green-dark hover:underline"
                    href={href}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Enlaces para comercios">
            <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-op-muted">
              Comercios
            </h2>
            <ul className="mt-3 space-y-0.5 text-sm text-op-secondary">
              {[
                ['/resenas-y-reputacion', 'Reseñas para tu negocio'],
                ['/verificar', 'Consultar pasaporte'],
              ].map(([href, label]) => (
                <li key={label}>
                  <Link
                    className="inline-flex min-h-11 items-center font-normal underline-offset-4 transition-colors hover:text-op-green-dark hover:underline"
                    href={href}
                  >
                    {label}
                  </Link>
                </li>
              ))}
              {process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID && (
                <li>
                  <FooterPreferencesButton />
                </li>
              )}
            </ul>
          </nav>
        </div>
        <div className="mt-10 flex flex-col justify-between gap-4 border-t border-op-border pt-6 text-xs font-normal leading-relaxed text-op-muted sm:flex-row sm:items-center">
          <p suppressHydrationWarning>© {new Date().getFullYear()} Opinio.mx · Todos los derechos reservados.</p>
          <p className="max-w-2xl">
            Plataforma privada e independiente de PROFECO, SAT e INEGI. Cada perfil reúne los datos registrados hasta la fecha de consulta.
          </p>
        </div>
      </div>
    </footer>
  );
}
