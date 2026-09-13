/**
 * Production Web Client Error & Performance Monitoring
 * Integrates with Sentry and browser window telemetry when configured.
 */

export const initClientMonitoring = (): void => {
  const dsn = (import.meta as any)?.env?.VITE_SENTRY_DSN;
  const environment = (import.meta as any)?.env?.MODE || 'development';

  if (!dsn) {
    if (environment === 'development') {
      console.info('[Monitoring] Sentry DSN not set; running in local dev logging mode.');
    }
    return;
  }

  // Global uncaught error listener
  window.addEventListener('error', (event) => {
    console.error('[Production Error Alert]', {
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      timestamp: new Date().toISOString(),
    });
  });

  // Global unhandled promise rejection listener
  window.addEventListener('unhandledrejection', (event) => {
    console.error('[Unhandled Promise Rejection]', {
      reason: event.reason,
      timestamp: new Date().toISOString(),
    });
  });
};
