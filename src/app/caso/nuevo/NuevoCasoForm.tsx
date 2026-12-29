'use client';

import React, { useState, useEffect, useId, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Building2,
  AlertCircle,
  Loader2,
  Clock,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { findPrefilledBusiness, isCurrentBusinessSearchRequest } from './business-search-request';

interface BusinessOption {
  id: number;
  slug: string;
  brand_name: string;
  legal_name: string | null;
  domain: string | null;
}

type CaseField = 'business' | 'customerName' | 'accessEmail' | 'customerContact' | 'issueCategory' | 'requestedRemedy' | 'initialMessage';
type CaseErrors = Partial<Record<CaseField, string>>;

function NuevoCasoContent({ buyerProof }: { buyerProof: boolean }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const prefilledSlug = searchParams.get('b') || '';
  const comboboxId = useId();
  const fieldRefs = useRef<Partial<Record<CaseField, HTMLElement | null>>>({});
  const searchGenerationRef = useRef(0);
  const activeQueryRef = useRef(prefilledSlug.trim());
  const loadMoreControllerRef = useRef<AbortController | null>(null);
  const [businessQuery, setBusinessQuery] = useState(prefilledSlug);
  const [loadingBusinesses, setLoadingBusinesses] = useState(prefilledSlug.trim().length >= 2);
  const [businessError, setBusinessError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [businesses, setBusinesses] = useState<BusinessOption[]>([]);
  const [totalResults, setTotalResults] = useState(0);
  const [nextOffset, setNextOffset] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState<BusinessOption | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  // B06 (buyerProof): a private access email, and one key per form so a retry never opens a second case.
  const [accessEmail, setAccessEmail] = useState('');
  const [submissionKey] = useState(() =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
  const [registered, setRegistered] = useState<{ id: number; caseNumber: string; linkSent: boolean } | null>(null);
  const [issueCategory, setIssueCategory] = useState('delay');
  const [requestedRemedy, setRequestedRemedy] = useState('refund');
  const [initialMessage, setInitialMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<CaseErrors>({});
  const trimmedQuery = businessQuery.trim();
  const expanded = open && trimmedQuery.length >= 2 && !selectedBusiness;

  useEffect(() => () => {
    searchGenerationRef.current += 1;
    loadMoreControllerRef.current?.abort();
    loadMoreControllerRef.current = null;
  }, []);

  useEffect(() => {
    if (trimmedQuery.length < 2 || selectedBusiness) return;
    const isPrefillQuery = Boolean(prefilledSlug && trimmedQuery === prefilledSlug);
    const searchParams = new URLSearchParams({
      q: trimmedQuery,
      limit: isPrefillQuery ? '1' : '20',
      offset: '0',
    });
    if (isPrefillQuery) searchParams.set('slug', prefilledSlug);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingBusinesses(true);
      setBusinessError(false);
      try {
        const res = await fetch(`/api/v1/search?${searchParams}`, { signal: controller.signal });
        if (!res.ok) throw new Error('Search failed');
        const data = await res.json();
        if (!data.success) throw new Error('Search failed');
        if (controller.signal.aborted) return;

        let list: BusinessOption[] = data.results || [];
        let totalResultsFound: number = data.total_results || list.length;
        let matched = isPrefillQuery ? findPrefilledBusiness(list, prefilledSlug) : null;
        if (isPrefillQuery && !matched) {
          const fallbackResponse = await fetch(
            `/api/v1/search?q=${encodeURIComponent(prefilledSlug)}&limit=50&offset=0`,
            { signal: controller.signal }
          );
          if (!fallbackResponse.ok) throw new Error('Search failed');
          const fallbackData = await fallbackResponse.json();
          if (!fallbackData.success) throw new Error('Search failed');
          if (controller.signal.aborted) return;
          list = fallbackData.results || [];
          totalResultsFound = fallbackData.total_results || list.length;
          matched = findPrefilledBusiness(list, prefilledSlug);
        }

        setBusinesses(list);
        setTotalResults(totalResultsFound);
        setNextOffset(list.length);
        setMoreError(false);

        if (matched) {
          setSelectedBusiness(matched);
          setBusinessQuery(matched.brand_name);
          setOpen(false);
        }
      } catch {
        if (!controller.signal.aborted) setBusinessError(true);
      } finally {
        if (!controller.signal.aborted) setLoadingBusinesses(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [prefilledSlug, trimmedQuery, loadAttempt, selectedBusiness]);

  useEffect(() => {
    if (expanded && active >= 0) document.getElementById(`${comboboxId}-option-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, expanded, comboboxId]);

  const loadMoreBusinesses = async () => {
    if (loadingMore || nextOffset >= totalResults) return;
    const request = { query: trimmedQuery, generation: searchGenerationRef.current };
    const controller = new AbortController();
    loadMoreControllerRef.current?.abort();
    loadMoreControllerRef.current = controller;
    setLoadingMore(true);
    setMoreError(false);
    try {
      const res = await fetch(
        `/api/v1/search?q=${encodeURIComponent(request.query)}&limit=20&offset=${nextOffset}`,
        { signal: controller.signal }
      );
      if (!res.ok) throw new Error('Search failed');
      const data = await res.json();
      if (!data.success) throw new Error('Search failed');
      if (controller.signal.aborted || !isCurrentBusinessSearchRequest(request, {
        query: activeQueryRef.current,
        generation: searchGenerationRef.current,
      })) return;
      const list: BusinessOption[] = data.results || [];
      setBusinesses((current) => [...current, ...list]);
      setTotalResults(data.total_results || totalResults);
      setNextOffset((current) => current + list.length);
    } catch {
      if (!controller.signal.aborted && isCurrentBusinessSearchRequest(request, {
        query: activeQueryRef.current,
        generation: searchGenerationRef.current,
      })) setMoreError(true);
    } finally {
      if (loadMoreControllerRef.current === controller) loadMoreControllerRef.current = null;
      if (isCurrentBusinessSearchRequest(request, {
        query: activeQueryRef.current,
        generation: searchGenerationRef.current,
      })) setLoadingMore(false);
    }
  };

  const clearFieldError = (field: CaseField) => setFieldErrors((current) => ({ ...current, [field]: undefined }));
  const focusFirstError = (errors: CaseErrors) => {
    const first = (['business', 'issueCategory', 'initialMessage', 'requestedRemedy', 'customerName', 'accessEmail', 'customerContact'] as const)
      .find((field) => errors[field]);
    if (first) requestAnimationFrame(() => fieldRefs.current[first]?.focus());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const contact = customerContact.trim();
    const errors: CaseErrors = {};
    if (!selectedBusiness) errors.business = 'Selecciona el comercio correcto de la lista.';
    if (!customerName.trim()) errors.customerName = 'Escribe tu nombre completo.';
    if (!initialMessage.trim()) errors.initialMessage = 'Describe el problema.';
    else if (initialMessage.trim().length < 15) errors.initialMessage = 'Describe el problema con al menos 15 caracteres.';
    if (buyerProof) {
      if (!accessEmail.trim()) errors.accessEmail = 'Escribe un correo para recibir el enlace de acceso.';
      else if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(accessEmail.trim())) errors.accessEmail = 'Escribe un correo válido para recibir el enlace de acceso a tu caso.';
      if (contact && (contact.includes('@') || !/^\+?[\d\s()-]{10,20}$/.test(contact))) {
        errors.customerContact = 'El teléfono es opcional; si lo escribes, usa al menos 10 dígitos.';
      }
    } else {
      if (!contact) errors.customerContact = 'Escribe un correo o teléfono de contacto.';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) && !/^\+?[\d\s()-]{10,20}$/.test(contact)) {
        errors.customerContact = 'Escribe un correo válido o un teléfono de al menos 10 dígitos.';
      }
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setErrorMsg(null);
      focusFirstError(errors);
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/v1/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          business_id: selectedBusiness!.id,
          customer_name: customerName.trim(),
          customer_contact: customerContact.trim(),
          issue_category: issueCategory,
          customer_requested_remedy: requestedRemedy,
          initial_message: initialMessage.trim(),
          ...(buyerProof ? { access_email: accessEmail.trim(), submission_key: submissionKey } : {}),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al abrir el caso.');
      }

      const data = await res.json();
      if (buyerProof) {
        setRegistered({
          id: data.case.id,
          caseNumber: data.case.case_number,
          linkSent: data.access_link !== 'not_sent',
        });
        setSubmitting(false);
        return;
      }
      router.push(`/caso/${data.case.id}`);
    } catch (err) {
      console.error(err);
      setErrorMsg((err as Error).message || 'No se pudo registrar el caso.');
      setSubmitting(false);
    }
  };

  if (registered) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6" data-testid="case-registered">
        <div className="rounded-op-card border border-op-green-border bg-op-sheet p-7 shadow-elevated sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-op-green-soft px-3.5 py-1 text-xs font-bold text-op-green-dark">
            <CheckCircle2 className="size-4 text-op-green-dark" /> Expediente creado
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-op-ink">Caso registrado</h1>
          <p className="mt-3 text-base leading-relaxed text-op-secondary">
            Tu número de caso es <strong className="font-mono text-op-ink">{registered.caseNumber}</strong>.{' '}
            {registered.linkSent
              ? 'Te enviamos un enlace privado a tu correo para ver tu caso. Vence en 15 minutos y funciona una vez.'
              : 'No pudimos enviar el enlace a tu correo en este momento. Tu caso está guardado; pide un enlace nuevo con tu número de caso.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3 border-t border-op-border pt-6 text-sm">
            <Link href={`/caso/${registered.id}`} className="op-button">Ver la página pública del caso <ArrowRight className="size-4" /></Link>
            <Link href="/caso/acceso/reenviar" className="op-button-secondary">Pedir un enlace nuevo</Link>
          </div>
        </div>
      </div>
    );
  }

  const selectBusiness = (business: BusinessOption) => {
    loadMoreControllerRef.current?.abort();
    loadMoreControllerRef.current = null;
    searchGenerationRef.current += 1;
    activeQueryRef.current = business.brand_name.trim();
    setLoadingMore(false);
    setSelectedBusiness(business);
    setBusinessQuery(business.brand_name);
    setOpen(false);
    setActive(-1);
    clearFieldError('business');
  };

  return (
    <div>
      <section className="border-b border-op-border bg-op-sheet py-10 sm:py-14">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <Link href="/" className="op-link mb-4"><ArrowLeft className="size-4" aria-hidden="true" />Volver</Link>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-op-border bg-op-canvas px-3.5 py-1 text-xs font-bold text-op-ink">
              <AlertTriangle className="size-3.5 text-op-ink" aria-hidden="true" />
              <span>03 · Resuelve · Seguimiento de problemas de compra</span>
            </span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-op-ink sm:text-4xl lg:text-5xl">Cuéntanos qué pasó con tu compra</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-op-secondary">Registra el problema y la solución que solicitas. Podrás consultar el estado del caso y continuar la conversación desde su página.</p>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {errorMsg && (
          <div role="alert" className="mb-6 flex items-start gap-2.5 rounded-op-card border border-op-danger-border bg-op-danger-soft p-4 text-sm font-semibold text-op-danger">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-7 rounded-op-card border border-op-border bg-op-sheet p-6 shadow-elevated sm:p-9">
          <section aria-labelledby="case-shop-heading" className="space-y-2">
            <h2 id="case-shop-heading" className="text-lg font-bold text-op-ink">1. Elige el comercio</h2>
            <label htmlFor={comboboxId} className="flex items-center gap-1.5 text-sm font-bold text-op-ink"><Building2 className="size-4 text-op-green-dark" aria-hidden="true" />Comercio o marca involucrada *</label>
            <div className="relative" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false); }}>
              <input
                ref={(element) => { fieldRefs.current.business = element; }}
                id={comboboxId}
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={expanded}
                aria-controls={`${comboboxId}-results`}
                aria-activedescendant={active >= 0 && expanded && businesses[active] ? `${comboboxId}-option-${active}` : undefined}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.business)}
                aria-describedby={fieldErrors.business ? `${comboboxId}-error ${comboboxId}-help` : `${comboboxId}-help`}
                autoComplete="off"
                value={businessQuery}
                onChange={(event) => {
                  const nextQuery = event.target.value;
                  loadMoreControllerRef.current?.abort();
                  loadMoreControllerRef.current = null;
                  searchGenerationRef.current += 1;
                  activeQueryRef.current = nextQuery.trim();
                  setLoadingMore(false);
                  setBusinessQuery(nextQuery);
                  setSelectedBusiness(null);
                  setBusinesses([]);
                  setTotalResults(0);
                  setNextOffset(0);
                  setMoreError(false);
                  setBusinessError(false);
                  setOpen(true);
                  setActive(-1);
                  setLoadingBusinesses(nextQuery.trim().length >= 2);
                  clearFieldError('business');
                }}
                onFocus={() => { if (!selectedBusiness) setOpen(true); }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') { setOpen(false); setActive(-1); }
                  if (event.key === 'ArrowDown' && businesses.length) { event.preventDefault(); setOpen(true); setActive((index) => (index + 1) % businesses.length); }
                  if (event.key === 'ArrowUp' && businesses.length) { event.preventDefault(); setOpen(true); setActive((index) => (index <= 0 ? businesses.length - 1 : index - 1)); }
                  if (event.key === 'Enter' && expanded && active >= 0 && businesses[active]) { event.preventDefault(); selectBusiness(businesses[active]); }
                }}
                placeholder="Busca por nombre o dominio"
                className="min-h-12 w-full rounded-[var(--op-radius-control)] border border-op-strong bg-op-canvas px-4 text-base text-op-ink placeholder:text-op-muted"
              />
              {expanded && (
                <div className="absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-op-card border border-op-border bg-op-sheet shadow-elevated">
                  <ul id={`${comboboxId}-results`} role="listbox" aria-label="Comercios encontrados" className="max-h-72 overflow-y-auto">
                    {loadingBusinesses ? (
                      <li role="status" className="flex min-h-11 items-center gap-2 px-4 text-sm text-op-secondary"><Loader2 className="size-4 animate-spin" aria-hidden="true" />Buscando comercios…</li>
                    ) : businessError ? (
                      <li role="status" className="flex min-h-11 items-center justify-between gap-3 px-4 text-sm text-op-danger">No pudimos cargar los comercios.<button type="button" onClick={() => setLoadAttempt((value) => value + 1)} className="op-link shrink-0">Reintentar</button></li>
                    ) : businesses.length ? businesses.map((business, index) => (
                      <li key={business.id} id={`${comboboxId}-option-${index}`} role="option" aria-selected={active === index} onPointerDown={(event) => event.preventDefault()} onMouseMove={() => setActive(index)} onClick={() => selectBusiness(business)} className={`flex min-h-12 cursor-pointer items-center px-4 py-3 text-sm font-semibold text-op-ink ${active === index ? 'bg-op-green-soft' : 'hover:bg-op-shaded'}`}>
                        <span>{business.brand_name}{business.legal_name ? ` (${business.legal_name})` : ''}</span>
                      </li>
                    )) : <li role="status" className="min-h-11 px-4 py-3 text-sm text-op-secondary">Sin coincidencias. Prueba otro nombre o dominio.</li>}
                  </ul>
                  {businesses.length > 0 && businesses.length < totalResults && !loadingBusinesses && !businessError && (
                    <div className="border-t border-op-border p-2">
                      {moreError && <p role="alert" className="px-2 pb-1 text-xs text-op-danger">No pudimos cargar más comercios.</p>}
                      <button type="button" disabled={loadingMore} onClick={loadMoreBusinesses} className="op-button-secondary w-full">
                        {loadingMore ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
                        {moreError ? 'Reintentar' : loadingMore ? 'Cargando más…' : 'Ver más resultados'}
                      </button>
                    </div>
                  )}
                </div>
              )}
              <div className="sr-only" role="status">{expanded ? loadingBusinesses ? 'Buscando comercios' : businessError ? 'Búsqueda no disponible' : `${businesses.length} sugerencias disponibles` : ''}</div>
            </div>
            {selectedBusiness && (
              <div className="flex min-h-11 items-center justify-between gap-3 rounded-[var(--op-radius-control)] border border-op-green-border bg-op-green-soft px-3.5 py-2 text-sm">
                <span className="font-semibold text-op-green-dark">Seleccionaste: {selectedBusiness.brand_name}</span>
                <button type="button" onClick={() => {
                  loadMoreControllerRef.current?.abort();
                  loadMoreControllerRef.current = null;
                  searchGenerationRef.current += 1;
                  activeQueryRef.current = '';
                  setLoadingMore(false);
                  setSelectedBusiness(null);
                  setBusinessQuery('');
                  setOpen(true);
                }} className="op-button-secondary shrink-0">Cambiar</button>
              </div>
            )}
            {fieldErrors.business && <p id={`${comboboxId}-error`} role="alert" className="text-xs font-medium text-op-danger">{fieldErrors.business}</p>}
            <p id={`${comboboxId}-help`} className="text-xs text-op-muted">Busca y selecciona el comercio correcto antes de continuar.</p>
          </section>

          <section aria-labelledby="case-problem-heading" className="space-y-4 border-t border-op-border pt-6">
            <h2 id="case-problem-heading" className="text-lg font-bold text-op-ink">2. Describe el problema</h2>
            <div className="space-y-1.5">
              <label htmlFor="case-issue" className="text-sm font-bold text-op-ink">Motivo de la incidencia *</label>
              <select ref={(element) => { fieldRefs.current.issueCategory = element; }} id="case-issue" value={issueCategory} onChange={(e) => setIssueCategory(e.target.value)} aria-required="true" aria-invalid={Boolean(fieldErrors.issueCategory)} aria-describedby={fieldErrors.issueCategory ? 'case-issue-error' : undefined} className="min-h-11 w-full rounded-[var(--op-radius-control)] border border-op-strong bg-op-sheet px-3.5 py-2.5 text-base text-op-ink">
                <option value="delay">Demora o retraso en entrega</option><option value="damaged_goods">Producto dañado o defectuoso</option><option value="wrong_item">Artículo equivocado o incompleto</option><option value="refund_pending">Reembolso no procesado</option><option value="no_response">Falta de respuesta del comercio</option>
              </select>
              {fieldErrors.issueCategory && <p id="case-issue-error" role="alert" className="text-xs font-medium text-op-danger">{fieldErrors.issueCategory}</p>}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="case-description" className="text-sm font-bold text-op-ink">Describe el problema *</label>
              <textarea ref={(element) => { fieldRefs.current.initialMessage = element; }} rows={4} id="case-description" maxLength={5000} aria-required="true" aria-invalid={Boolean(fieldErrors.initialMessage)} aria-describedby={fieldErrors.initialMessage ? 'case-description-error case-description-help' : 'case-description-help'} value={initialMessage} onChange={(e) => { setInitialMessage(e.target.value); clearFieldError('initialMessage'); }} placeholder="Describe qué compraste, cuándo ocurrió y qué respuesta has recibido del negocio. No incluyas datos privados." className="w-full rounded-[var(--op-radius-control)] border border-op-strong bg-op-canvas p-4 text-base leading-relaxed text-op-ink placeholder:text-op-muted" />
              {fieldErrors.initialMessage && <p id="case-description-error" role="alert" className="text-xs font-medium text-op-danger">{fieldErrors.initialMessage}</p>}
              <p id="case-description-help" className="text-xs leading-relaxed text-op-muted">Mínimo 15 caracteres. No compartas contraseñas, datos bancarios ni documentos de identidad.</p>
            </div>
          </section>

          <section aria-labelledby="case-solution-heading" className="space-y-1.5 border-t border-op-border pt-6">
            <h2 id="case-solution-heading" className="mb-3 text-lg font-bold text-op-ink">3. Indica la solución que solicitas</h2>
            <label htmlFor="case-remedy" className="text-sm font-bold text-op-ink">Solución que solicitas *</label>
            <select ref={(element) => { fieldRefs.current.requestedRemedy = element; }} id="case-remedy" value={requestedRemedy} onChange={(e) => setRequestedRemedy(e.target.value)} aria-required="true" aria-invalid={Boolean(fieldErrors.requestedRemedy)} aria-describedby={fieldErrors.requestedRemedy ? 'case-remedy-error' : undefined} className="min-h-11 w-full rounded-[var(--op-radius-control)] border border-op-strong bg-op-sheet px-3.5 py-2.5 text-base text-op-ink">
              <option value="refund">Reembolso monetario (SPEI / Tarjeta)</option><option value="replacement">Reenvío o reemplazo urgente</option><option value="compensation">Bonificación o descuento</option><option value="clarification">Aclaración y entrega inmediata</option>
            </select>
            {fieldErrors.requestedRemedy && <p id="case-remedy-error" role="alert" className="text-xs font-medium text-op-danger">{fieldErrors.requestedRemedy}</p>}
          </section>

          <section aria-labelledby="case-contact-heading" className="space-y-4 border-t border-op-border pt-6">
            <h2 id="case-contact-heading" className="text-lg font-bold text-op-ink">4. Tus datos de contacto</h2>
            <div className="space-y-1.5">
              <label htmlFor="case-name" className="text-sm font-bold text-op-ink">Tu nombre completo *</label>
              <input ref={(element) => { fieldRefs.current.customerName = element; }} type="text" id="case-name" autoComplete="name" maxLength={100} value={customerName} onChange={(e) => { setCustomerName(e.target.value); clearFieldError('customerName'); }} placeholder="Ej. Roberto Sánchez P." aria-required="true" aria-invalid={Boolean(fieldErrors.customerName)} aria-describedby={fieldErrors.customerName ? 'case-name-error' : undefined} className="min-h-11 w-full rounded-[var(--op-radius-control)] border border-op-strong bg-op-canvas px-3.5 py-2.5 text-base text-op-ink placeholder:text-op-muted" />
              {fieldErrors.customerName && <p id="case-name-error" role="alert" className="text-xs font-medium text-op-danger">{fieldErrors.customerName}</p>}
            </div>
            {buyerProof && (
              <div className="space-y-1.5">
                <label htmlFor="case-access-email" className="text-sm font-bold text-op-ink">Correo privado para acceder a tu caso *</label>
                <input ref={(element) => { fieldRefs.current.accessEmail = element; }} type="text" inputMode="email" id="case-access-email" maxLength={254} autoComplete="email" value={accessEmail} onChange={(e) => { setAccessEmail(e.target.value); clearFieldError('accessEmail'); }} placeholder="roberto@gmail.com" aria-required="true" aria-invalid={Boolean(fieldErrors.accessEmail)} aria-describedby={fieldErrors.accessEmail ? 'case-access-email-error case-access-email-help' : 'case-access-email-help'} className="min-h-11 w-full rounded-[var(--op-radius-control)] border border-op-strong bg-op-canvas px-3.5 py-2.5 text-base text-op-ink placeholder:text-op-muted" />
                {fieldErrors.accessEmail && <p id="case-access-email-error" role="alert" className="text-xs font-medium text-op-danger">{fieldErrors.accessEmail}</p>}
                <p id="case-access-email-help" className="text-xs text-op-muted">Te enviaremos ahí un enlace para ver tu caso. No se muestra públicamente.</p>
              </div>
            )}
            <div className="space-y-1.5">
              <label htmlFor="case-contact" className="text-sm font-bold text-op-ink">{buyerProof ? 'Teléfono (opcional)' : 'Correo o teléfono de contacto *'}</label>
              <input ref={(element) => { fieldRefs.current.customerContact = element; }} type={buyerProof ? 'tel' : 'text'} id="case-contact" maxLength={buyerProof ? 30 : 150} value={customerContact} onChange={(e) => { setCustomerContact(e.target.value); clearFieldError('customerContact'); }} placeholder={buyerProof ? '55 9876 5432' : 'roberto@gmail.com o 55 9876 5432'} aria-required={!buyerProof} aria-invalid={Boolean(fieldErrors.customerContact)} aria-describedby={fieldErrors.customerContact ? 'case-contact-error' : undefined} className="min-h-11 w-full rounded-[var(--op-radius-control)] border border-op-strong bg-op-canvas px-3.5 py-2.5 text-base text-op-ink placeholder:text-op-muted" />
              {fieldErrors.customerContact && <p id="case-contact-error" role="alert" className="text-xs font-medium text-op-danger">{fieldErrors.customerContact}</p>}
            </div>
          </section>

          <div className="space-y-1.5 rounded-op-card border border-op-green-border bg-op-green-soft p-4 text-xs text-op-green-dark">
            <div className="flex items-center gap-1.5 font-bold"><Clock className="size-4 text-op-green-dark" aria-hidden="true" /><span>Qué ocurre después</span></div>
            <p className="text-xs leading-relaxed text-op-secondary">Se creará una página para dar seguimiento a tu caso. Guarda su enlace y consulta allí las respuestas. Abrir un caso no garantiza un plazo de respuesta ni un reembolso.</p>
          </div>
          <div className="rounded-op-card border border-op-border bg-op-canvas p-4 text-sm leading-relaxed text-op-secondary">
            <p className="font-bold text-op-ink">Qué se publicará</p>
            <p className="mt-1">El nombre del negocio, la categoría de la incidencia, la descripción del problema, la solución solicitada y el estado del caso serán públicos. No incluyas números de pedido, teléfonos, correos electrónicos ni otros datos privados en la descripción. Tu correo y teléfono de contacto se guardan por separado y no se publican.</p>
          </div>

              <button type="submit" disabled={submitting} className="op-button w-full disabled:opacity-50">
            {submitting ? <><Loader2 className="size-4 animate-spin" aria-hidden="true" /><span>Generando expediente…</span></> : <><ShieldCheck className="size-4" aria-hidden="true" /><span>Registrar mi caso</span><ArrowRight className="size-4" aria-hidden="true" /></>}
          </button>
        </form>
      </div>
    </div>
  );
}

/** The case-entry page; `buyerProof` (server switch OPINIO_BUYER_PROOF) selects the B06 contract. */
export function NuevoCasoView({ buyerProof }: { buyerProof: boolean }) {
  return (
    <div className="flex min-h-screen flex-col bg-op-canvas font-sans text-op-ink">
      <Navbar />
      <main id="contenido" className="flex-1 pb-16">
        <Suspense fallback={<div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="size-6 animate-spin text-op-green-dark" aria-label="Cargando formulario" /></div>}>
          <NuevoCasoContent buyerProof={buyerProof} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
