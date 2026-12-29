'use client';

import { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, ArrowRight, Check, LoaderCircle, Star } from 'lucide-react';
import { conversionContext, trackStepStarted } from '@/lib/conversion/client';

interface Props {
  businessId: number;
  slug: string;
  brandName: string;
  legalName: string | null;
  category: string;
}

type Field = 'rating' | 'body' | 'authorName' | 'acceptTerms';
type FieldErrors = Partial<Record<Field, string>>;

const RATING_LABELS = ['Muy mala', 'Mala', 'Regular', 'Buena', 'Excelente'];
const inputClass =
  'w-full rounded-[var(--op-radius-control)] border border-op-strong bg-op-canvas px-4 py-3 text-base text-op-ink transition-colors focus:border-op-green-dark focus:bg-op-sheet';
const primaryClass = 'op-button';

export function ReviewFormWizard({ businessId, slug, brandName, legalName, category }: Props) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [rating, setRating] = useState(0);
  const [productName, setProductName] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fieldRefs = useRef<Partial<Record<Field, HTMLElement | null>>>({});

  // CONVERSION-001 step start (intent only), consented journeys only.
  useEffect(() => {
    trackStepStarted('consumer_review', 'review_form_experience');
  }, []);

  const moveTo = (nextStep: 1 | 2 | 3) => {
    if (nextStep === 2) trackStepStarted('consumer_review', 'review_form_publish');
    setStep(nextStep);
    setErrorMsg(null);
    setFieldErrors({});
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const focusFirstError = (errors: FieldErrors) => {
    const first = (['rating', 'body', 'authorName', 'acceptTerms'] as const).find((field) => errors[field]);
    if (first) requestAnimationFrame(() => fieldRefs.current[first]?.focus());
  };

  const validateExperience = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (rating < 1) errors.rating = 'Selecciona una calificación de 1 a 5 estrellas.';
    if (body.trim().length < 15) errors.body = 'Describe tu experiencia con al menos 15 caracteres.';
    if (!authorName.trim()) errors.authorName = 'Escribe el nombre o alias que quieres publicar.';
    return errors;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const errors = { ...validateExperience() };
    if (!acceptTerms) errors.acceptTerms = 'Confirma que tu opinión refleja una experiencia real.';
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setErrorMsg(null);
      focusFirstError(errors);
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const response = await fetch('/api/v1/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // `conversion` is the consented journey association only; the server
        // records the milestone after its own commit and ignores any stage here.
        body: JSON.stringify({
          business_id: businessId,
          rating,
          title: title.trim() || undefined,
          body: body.trim(),
          author_name: authorName.trim(),
          verification_level: 'unverified_experience',
          product_name: productName.trim() || undefined,
          conversion: conversionContext(),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success)
        throw new Error('No pudimos publicar tu opinión. Tu texto sigue aquí; intenta de nuevo.');
      moveTo(3);
    } catch {
      setErrorMsg('No pudimos publicar tu opinión. Tu texto sigue aquí; intenta de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-op-card border border-op-border bg-op-sheet p-6 text-op-ink shadow-elevated sm:p-9">
      <Link href={`/b/${slug}`} className="op-link mb-4">
        <ArrowLeft aria-hidden="true" size={16} /> Volver a {brandName}
      </Link>
      <p className="op-eyebrow">Comparte tu experiencia</p>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-2 break-words text-3xl font-extrabold tracking-tight text-op-ink"
      >
        {step === 3 ? 'Gracias por compartir tu opinión.' : `Opinar sobre ${brandName}`}
      </h1>
      <p className="mt-1 text-xs text-op-muted">{legalName || category}</p>

      {step < 3 && (
        <ol aria-label="Progreso de tu opinión" className="my-7 grid grid-cols-2 gap-3 rounded-op-card border border-op-border bg-op-canvas p-3.5">
          {['Tu experiencia', 'Revisar y publicar'].map((label, index) => (
            <li
              key={label}
              aria-current={step === index + 1 ? 'step' : undefined}
              className={`flex items-center gap-2.5 text-sm ${step === index + 1 ? 'font-bold text-op-ink' : 'text-op-muted'}`}
            >
              <span className={`flex size-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${step === index + 1 ? 'bg-op-ink text-op-sheet' : 'bg-op-shaded text-op-muted'}`}>
                {index + 1}
              </span>
              {label}
            </li>
          ))}
        </ol>
      )}

      {errorMsg && (
        <div role="alert" className="mb-6 flex items-start gap-2 rounded-op-card border border-op-danger-border bg-op-danger-soft p-4 text-sm font-medium text-op-danger">
          <AlertCircle className="mt-0.5 shrink-0" size={18} aria-hidden="true" />
          {errorMsg}
        </div>
      )}

      {step === 1 && (
        <form
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault();
            const errors = validateExperience();
            setFieldErrors(errors);
            if (Object.keys(errors).length) {
              focusFirstError(errors);
              return;
            }
            moveTo(2);
          }}
        >
          <fieldset aria-required="true" aria-invalid={Boolean(fieldErrors.rating)} aria-describedby={fieldErrors.rating ? 'review-rating-error' : undefined}>
            <legend className="mb-3 text-base font-bold text-op-ink">
              ¿Cómo fue tu experiencia? <span className="text-sm font-normal text-op-muted">(obligatorio)</span>
            </legend>
            <div className="grid grid-cols-5 gap-2 sm:flex sm:flex-wrap sm:gap-3">
              {RATING_LABELS.map((label, index) => {
                const selected = rating === index + 1;
                const filled = rating >= index + 1;
                return (
                  <label key={label} className="cursor-pointer">
                    <input
                      ref={(element) => { if (index === 0) fieldRefs.current.rating = element; }}
                      type="radio"
                      name="rating"
                      value={index + 1}
                      checked={selected}
                      onChange={() => { setRating(index + 1); setFieldErrors((current) => ({ ...current, rating: undefined })); }}
                      aria-describedby={fieldErrors.rating ? 'review-rating-error' : undefined}
                      className="peer sr-only"
                    />
                    <span className={`flex min-h-16 min-w-14 flex-col items-center justify-center rounded-[var(--op-radius-control)] border px-3 py-2.5 transition-all peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-op-focus-ring ${selected ? 'border-op-ink bg-op-canvas text-op-ink shadow-flat' : 'border-op-border bg-op-sheet text-op-secondary hover:border-op-strong'}`}>
                      <span className={`flex size-8 items-center justify-center rounded-[var(--op-radius-control)] text-op-sheet ${filled ? 'bg-op-green-dark' : 'bg-op-inset'}`}>
                        <Star size={18} fill="currentColor" aria-hidden="true" />
                      </span>
                      <span className="mt-1.5 font-mono text-xs font-bold">{index + 1} ★</span>
                      <span className="text-xs font-medium text-op-muted">{label}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            {fieldErrors.rating && <p id="review-rating-error" role="alert" className="mt-2 text-xs font-medium text-op-danger">{fieldErrors.rating}</p>}
          </fieldset>

          <div>
            <label htmlFor="review-body" className="mb-2 block text-sm font-bold text-op-ink">
              Cuéntanos qué pasó <span className="font-normal text-op-muted">(obligatorio)</span>
            </label>
            <textarea
              ref={(element) => { fieldRefs.current.body = element; }}
              id="review-body"
              value={body}
              onChange={(event) => { setBody(event.target.value); setFieldErrors((current) => ({ ...current, body: undefined })); }}
              aria-required="true"
              maxLength={5000}
              rows={6}
              aria-invalid={Boolean(fieldErrors.body)}
              aria-describedby={fieldErrors.body ? 'review-body-error review-body-help' : 'review-body-help'}
              className={`${inputClass} leading-relaxed`}
              placeholder="¿Qué salió bien? ¿Qué podría mejorar? Describe el producto, la atención y la entrega."
            />
            {fieldErrors.body && <p id="review-body-error" role="alert" className="mt-2 text-xs font-medium text-op-danger">{fieldErrors.body}</p>}
            <p id="review-body-help" className="mt-2 text-xs leading-relaxed text-op-muted">
              {body.trim().length}/5,000 caracteres · Mínimo 15. No incluyas teléfonos, domicilios, números de cuenta ni otros datos personales.
            </p>
          </div>

          <div>
            <label htmlFor="review-author" className="mb-2 block text-sm font-bold text-op-ink">
              Nombre o alias público <span className="font-normal text-op-muted">(obligatorio)</span>
            </label>
            <input
              ref={(element) => { fieldRefs.current.authorName = element; }}
              id="review-author"
              value={authorName}
              onChange={(event) => { setAuthorName(event.target.value); setFieldErrors((current) => ({ ...current, authorName: undefined })); }}
              aria-required="true"
              maxLength={80}
              autoComplete="nickname"
              className={inputClass}
              placeholder="Cómo quieres aparecer"
              aria-invalid={Boolean(fieldErrors.authorName)}
              aria-describedby={fieldErrors.authorName ? 'review-author-error review-author-help' : 'review-author-help'}
            />
            {fieldErrors.authorName && <p id="review-author-error" role="alert" className="mt-2 text-xs font-medium text-op-danger">{fieldErrors.authorName}</p>}
            <p id="review-author-help" className="mt-2 text-xs text-op-muted">Este nombre aparecerá junto a tu opinión.</p>
          </div>

          <details className="rounded-op-card border border-op-border px-4">
            <summary className="flex min-h-11 items-center text-sm font-semibold text-op-ink">Agregar detalles</summary>
            <div className="space-y-4 pb-4">
              <div>
                <label htmlFor="review-product" className="mb-2 block text-sm font-bold text-op-ink">Producto o servicio <span className="font-normal text-op-muted">(opcional)</span></label>
                <input id="review-product" value={productName} onChange={(event) => setProductName(event.target.value)} maxLength={160} className={inputClass} placeholder="¿Qué compraste o contrataste?" />
              </div>
              <div>
                <label htmlFor="review-title" className="mb-2 block text-sm font-bold text-op-ink">Título <span className="font-normal text-op-muted">(opcional)</span></label>
                <input id="review-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} className={inputClass} placeholder="Resume lo más importante" />
              </div>
            </div>
          </details>

          <button type="submit" className={`${primaryClass} w-full sm:w-auto`}>Revisar mi opinión <ArrowRight aria-hidden="true" size={17} /></button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleSubmit} className="space-y-6" aria-busy={submitting}>
          <div className="rounded-op-card border border-op-border bg-op-canvas p-5">
            <h2 className="text-xs font-bold text-op-muted">Así se verá tu opinión</h2>
            <p className="mt-2 text-sm font-bold text-op-green-dark">{rating} de 5 estrellas · {RATING_LABELS[rating - 1]}</p>
            {title && <p className="mt-3 break-words font-bold text-op-ink">{title}</p>}
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-op-secondary">{body}</p>
            {productName && <p className="mt-3 break-words text-xs text-op-muted">Producto o servicio: {productName}</p>}
            <p className="mt-3 text-sm font-semibold text-op-ink">Por {authorName}</p>
          </div>

          <div className="rounded-op-card border border-op-border bg-op-canvas p-4 text-sm leading-relaxed text-op-secondary">
            <p className="font-bold text-op-ink">Opinión sin comprobante verificado</p>
            <p className="mt-1">Este formulario no valida pagos ni adjunta documentos. Tu opinión se publicará con esa etiqueta para que otros lectores conozcan su alcance.</p>
          </div>

          <div>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-relaxed" htmlFor="review-terms">
              <input
                ref={(element) => { fieldRefs.current.acceptTerms = element; }}
                id="review-terms"
                type="checkbox"
                checked={acceptTerms}
                onChange={(event) => { setAcceptTerms(event.target.checked); setFieldErrors((current) => ({ ...current, acceptTerms: undefined })); }}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.acceptTerms)}
                aria-describedby={fieldErrors.acceptTerms ? 'review-terms-error review-terms-help' : 'review-terms-help'}
                className="mt-1 size-5 shrink-0 accent-op-green"
              />
              <span>Confirmo que esta opinión refleja mi experiencia real con {brandName} y que quiero publicarla con el nombre indicado.</span>
            </label>
            {fieldErrors.acceptTerms && <p id="review-terms-error" role="alert" className="mt-2 text-xs font-medium text-op-danger">{fieldErrors.acceptTerms}</p>}
            <p id="review-terms-help" className="mt-2 text-xs leading-relaxed text-op-muted">
              Tu nombre y texto se publicarán en este perfil. Para corregir o pedir retiro, escríbenos a{' '}
              <a className="font-semibold text-op-link underline underline-offset-2" href="mailto:soporte@opinio.mx">soporte@opinio.mx</a>.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <button type="button" disabled={submitting} onClick={() => moveTo(1)} className="op-button-secondary"><ArrowLeft size={17} aria-hidden="true" /> Editar opinión</button>
            <button type="submit" disabled={submitting} className={primaryClass}>
              {submitting ? <><LoaderCircle className="animate-spin" size={17} aria-hidden="true" /> Publicando…</> : <>Publicar opinión <ArrowRight size={17} aria-hidden="true" /></>}
            </button>
          </div>
        </form>
      )}

      {step === 3 && (
        <div className="mt-8 space-y-6">
          <div role="status" className="rounded-op-card border border-op-green-border bg-op-green-soft p-6 text-op-green-dark">
            <Check size={28} aria-hidden="true" />
            <h2 className="mt-3 text-xl font-extrabold">Tu opinión se publicó</h2>
            <p className="mt-2 text-sm leading-relaxed">Ya forma parte del pasaporte de {brandName}, con la etiqueta de opinión sin comprobante verificado.</p>
          </div>
          <p className="text-sm text-op-secondary">¿Necesitas corregirla o pedir que la retiremos? Escríbenos a <a className="font-semibold text-op-link underline underline-offset-2" href="mailto:soporte@opinio.mx">soporte@opinio.mx</a>.</p>
          <Link href={`/b/${slug}#opiniones`} className={`${primaryClass} w-full`}>Ver mi opinión <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      )}
    </div>
  );
}
