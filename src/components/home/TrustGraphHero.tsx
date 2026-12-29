import { HomeSearch } from './HomeSearch';

export function TrustGraphHero() {
  return (
    <section className="relative isolate overflow-hidden border-b border-op-border bg-[#fffaf0]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="hero-shape hero-shape-yellow" />
        <div className="hero-shape hero-shape-orange" />
        <div className="hero-shape hero-shape-green" />
        <div className="hero-shape hero-shape-lime" />
      </div>

      <div className="op-container relative z-10 grid min-h-[470px] items-center gap-8 py-12 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-20">
        <div className="relative z-10 mx-auto w-full max-w-2xl text-center lg:mx-0 lg:text-left">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#1a211d]/15 bg-white/90 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#1a211d] shadow-flat">
            <span aria-hidden="true" className="size-2 rounded-full bg-[#00a86b]" />
            Directorio de comercios · México
          </p>
          <h1 className="text-[clamp(2rem,8vw,3.85rem)] font-extrabold leading-[1.06] tracking-[-0.04em] text-[#171b18]">
            Antes de comprar, conoce a quién{' '}
            <span className="underline decoration-op-green-dark decoration-4 underline-offset-4">le compras.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base font-medium leading-relaxed text-[#171b18] sm:text-lg lg:mx-0">
            Consulta razón social, RFC, datos de contacto y opiniones publicadas de tiendas en línea en México.
          </p>
          <div className="mt-7 flex justify-center lg:justify-start">
            <HomeSearch />
          </div>
        </div>

        <div aria-hidden="true" className="relative mx-auto aspect-square w-full max-w-[430px] lg:max-w-none">
          <svg
            className="absolute inset-0 h-full w-full"
            viewBox="0 0 480 440"
            fill="none"
            role="presentation"
          >
            <path d="M108 120 225 75 362 128 385 278 260 346 111 300 80 205Z" stroke="#171b18" strokeOpacity=".23" strokeWidth="2" strokeDasharray="5 8" />
            <path d="M108 120 260 346M225 75 111 300M362 128 80 205M362 128 260 346" stroke="#171b18" strokeOpacity=".13" strokeWidth="1.5" />
            <circle cx="108" cy="120" r="15" fill="#fffaf0" stroke="#171b18" strokeOpacity=".32" strokeWidth="2" />
            <circle cx="225" cy="75" r="11" fill="#fffaf0" stroke="#171b18" strokeOpacity=".32" strokeWidth="2" />
            <circle cx="362" cy="128" r="17" fill="#fffaf0" stroke="#171b18" strokeOpacity=".32" strokeWidth="2" />
            <circle cx="385" cy="278" r="10" fill="#fffaf0" stroke="#171b18" strokeOpacity=".32" strokeWidth="2" />
            <circle cx="260" cy="346" r="16" fill="#fffaf0" stroke="#171b18" strokeOpacity=".32" strokeWidth="2" />
            <circle cx="111" cy="300" r="12" fill="#fffaf0" stroke="#171b18" strokeOpacity=".32" strokeWidth="2" />
            <circle cx="80" cy="205" r="9" fill="#fffaf0" stroke="#171b18" strokeOpacity=".32" strokeWidth="2" />
          </svg>
          <div className="hero-center-mark absolute left-1/2 top-1/2 flex size-[clamp(150px,42vw,218px)] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[34%] bg-[#ff7c2a] shadow-[0_22px_55px_-20px_rgba(98,48,17,.4)]">
            <div className="hero-mark-ring absolute inset-[12%] rounded-full border-[2px] border-white/55" />
            <div className="hero-mark-ring-delayed absolute inset-[23%] rounded-full border-[2px] border-white/60" />
            <span className="relative font-mono text-[clamp(3rem,12vw,5rem)] font-black leading-none tracking-[-0.12em] text-white" aria-hidden="true">
              O
            </span>
          </div>
          <div className="absolute left-[12%] top-[19%] size-12 rounded-[38%] bg-[#ffe36b] shadow-[0_10px_22px_rgba(71,57,0,.14)] sm:size-16" />
          <div className="absolute right-[10%] top-[28%] size-10 rounded-full bg-[#00b879] shadow-[0_10px_22px_rgba(0,74,46,.15)] sm:size-14" />
          <div className="absolute bottom-[12%] left-[15%] size-10 rounded-full bg-[#ef6b28] shadow-[0_10px_22px_rgba(98,48,17,.14)] sm:size-12" />
          <div className="absolute bottom-[14%] right-[15%] size-12 rotate-12 rounded-[30%] bg-[#b6d63a] shadow-[0_10px_22px_rgba(67,86,0,.15)] sm:size-16" />
          <span className="absolute right-[5%] top-[10%] h-3 w-3 rounded-full bg-[#ef6b28]" />
          <span className="absolute bottom-[8%] right-[37%] h-2.5 w-2.5 rounded-full bg-[#00a86b]" />
        </div>
      </div>
    </section>
  );
}
