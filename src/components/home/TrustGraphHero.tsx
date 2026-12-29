import { HomeSearch } from './HomeSearch';

export function TrustGraphHero() {
  return (
    <section className="border-b border-op-border bg-op-sheet py-12 sm:py-16 lg:py-20">
      <div className="op-container">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-extrabold leading-[1.12] tracking-[-0.03em] text-op-ink sm:text-5xl">
            Antes de comprar, conoce a quién le compras
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-op-secondary sm:text-lg">
            Consulta razón social, RFC, datos de contacto y opiniones publicadas de tiendas en línea en México.
          </p>
          <div className="mt-8 flex justify-center">
            <HomeSearch />
          </div>
        </div>
      </div>
    </section>
  );
}
