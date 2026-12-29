'use client';

export const OPEN_ANALYTICS_PREFERENCES_EVENT = 'opinio:open-analytics-preferences';

export function FooterPreferencesButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_ANALYTICS_PREFERENCES_EVENT))}
      className="inline-flex min-h-11 items-center text-sm font-normal text-op-secondary underline-offset-4 transition-colors hover:text-op-green-dark hover:underline"
    >
      Preferencias de analítica
    </button>
  );
}
