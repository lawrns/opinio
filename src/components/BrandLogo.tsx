'use client';

import { useState } from 'react';
import { categoryStyle } from '@/lib/category-style';

interface BrandLogoProps {
  name: string;
  src?: string | null;
  category?: string | null;
  sizeClass?: string;
  /** Above-the-fold identity images (hero/passport header) must not be lazy-loaded. */
  priority?: boolean;
}

function initialsOf(name: string): string {
  const compact = name.replace(/[^A-Za-zÀ-ÿ0-9]/g, '');
  return (compact || name).slice(0, 2).toUpperCase();
}

export function BrandLogo({
  name,
  src,
  category,
  sizeClass = 'size-12',
  priority = false,
}: BrandLogoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const accent = categoryStyle(category || '');
  const showImage = Boolean(src && failedSrc !== src);

  if (showImage && src) {
    return (
      <span
        className={`relative flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-[var(--op-radius-control)] border border-op-border bg-op-sheet`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : undefined}
          onError={() => setFailedSrc(src)}
          className="h-[82%] w-[82%] object-scale-down"
        />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-[var(--op-radius-control)] border text-sm font-semibold ${accent.tile}`}
    >
      {initialsOf(name)}
    </span>
  );
}
