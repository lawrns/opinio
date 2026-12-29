'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { Brand } from './Brand';

const primaryLinks = [
  { href: '/verificar', label: 'Buscar tiendas' },
  { href: '/caso/nuevo', label: 'Resolver un problema' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const trigger = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    const outside = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('pointerdown', outside);
    };
  }, [open]);

  return (
    <header ref={header} className="sticky top-0 z-50 border-b border-op-border bg-op-sheet text-op-ink">
      <div className="op-container flex h-[68px] items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Brand />
          <nav aria-label="Navegación principal" className="hidden items-center gap-6 lg:flex">
            {primaryLinks.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={pathname === href ? 'page' : undefined}
                className="flex min-h-11 items-center text-sm font-normal text-op-secondary transition-colors hover:text-op-green-dark aria-[current=page]:font-semibold aria-[current=page]:text-op-green-dark"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/verificar?accion=opinar"
            data-cta="nav_write_review"
            className="inline-flex min-h-11 items-center rounded-full border border-op-strong bg-op-sheet px-4 text-sm font-semibold text-op-ink transition-colors hover:bg-op-shaded"
          >
            Escribir opinión
          </Link>
          <Link
            href="/resenas-y-reputacion"
            data-cta="nav_merchant_panel"
            className="inline-flex min-h-11 items-center rounded-full bg-op-green-dark px-4 text-sm font-semibold text-op-sheet transition-colors hover:bg-[#005236]"
          >
            Para comercios
          </Link>
        </div>
        <button
          ref={trigger}
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          className="flex size-11 items-center justify-center rounded-full border border-op-border bg-op-sheet text-op-ink transition-colors hover:bg-op-shaded lg:hidden"
        >
          {open ? <X aria-hidden="true" className="size-5" /> : <Menu aria-hidden="true" className="size-5" />}
        </button>
      </div>
      {open && (
        <nav
          id="mobile-navigation"
          aria-label="Navegación móvil"
          className="op-container border-t border-op-border bg-op-sheet pb-5 pt-2 text-op-ink lg:hidden"
        >
          {[
            ...primaryLinks,
            { href: '/verificar?accion=opinar', label: 'Escribir opinión', cta: 'nav_write_review' },
          ].map(({ href, label, cta }: { href: string; label: string; cta?: string }) => (
            <Link
              key={href}
              href={href}
              data-cta={cta}
              aria-current={pathname === href ? 'page' : undefined}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center border-b border-op-border text-sm font-normal text-op-secondary hover:text-op-green-dark aria-[current=page]:font-semibold aria-[current=page]:text-op-green-dark"
            >
              {label}
            </Link>
          ))}
          <Link
            href="/resenas-y-reputacion"
            data-cta="nav_merchant_panel"
            onClick={() => setOpen(false)}
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-op-green-dark px-5 text-sm font-semibold text-op-sheet transition-colors hover:bg-[#005236]"
          >
            Para comercios
          </Link>
        </nav>
      )}
    </header>
  );
}
