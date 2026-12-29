import Link from 'next/link';

export function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="Opinio.mx, inicio"
      className={`group inline-flex min-h-11 shrink-0 items-center gap-2.5 ${inverse ? 'focus-inverse text-op-sheet' : 'text-op-ink'}`}
    >
      <span className={`relative flex size-8 shrink-0 items-center justify-center rounded-[var(--op-radius-control)] ${inverse ? 'bg-op-sheet text-op-green-dark' : 'bg-op-green-dark text-op-sheet'}`}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" className="size-[18px] fill-current">
          <path d="m12 2.4 2.78 5.65 6.22.9-4.5 4.38 1.06 6.2L12 16.6l-5.56 2.93 1.06-6.2L3 8.95l6.22-.9L12 2.4Z" />
        </svg>
      </span>
      <span className="text-[20px] font-semibold tracking-[-0.02em] leading-none">
        opinio<span className={inverse ? 'text-op-sheet/80' : 'text-op-green-dark'}>.mx</span>
      </span>
    </Link>
  );
}
