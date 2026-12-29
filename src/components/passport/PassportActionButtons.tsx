'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  PenLine,
  AlertTriangle,
  Share2,
  Check,
} from 'lucide-react';

interface Props {
  slug: string;
  brandName: string;
}

export function PassportActionButtons({ slug }: Props) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const handleCopyLink = async () => {
    try {
      const url = typeof window !== 'undefined' ? window.location.href : `https://opinio.mx/b/${slug}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <span role="status" className="sr-only">
        {copied ? 'Enlace copiado' : copyFailed ? 'No se pudo copiar. Copia el enlace desde la barra de direcciones.' : ''}
      </span>
      <Link
        href={`/escribir-opinion/${slug}`}
        data-cta="passport_write_review"
        className="op-button"
      >
        <PenLine className="size-4" aria-hidden="true" />
        <span>Escribir opinión</span>
      </Link>

      <Link
        href={`/caso/nuevo?b=${slug}`}
        className="op-button-secondary"
      >
        <AlertTriangle className="size-4 text-op-secondary" aria-hidden="true" />
        <span>Abrir un caso</span>
      </Link>

      <button
        type="button"
        onClick={handleCopyLink}
        className="op-button-secondary text-op-secondary"
        title="Copiar enlace de verificación"
      >
        {copied ? (
          <>
            <Check className="size-4 text-op-green-dark" aria-hidden="true" />
            <span className="text-op-green-dark">Enlace copiado</span>
          </>
        ) : (
          <>
            <Share2 className="size-4 text-op-muted" aria-hidden="true" />
            <span>Compartir</span>
          </>
        )}
      </button>

      {copyFailed && (
        <p className="w-full text-sm text-op-secondary">
          No se pudo copiar. Copia el enlace desde la barra de direcciones de tu navegador.
        </p>
      )}
    </div>
  );
}
