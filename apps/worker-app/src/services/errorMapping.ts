/**
 * Step 27 — Error Mapping Utility (Worker App)
 *
 * Maps HTTP status codes and network errors to user-friendly messages.
 * Used by screens for toast/error display.
 *
 * Rules:
 * - 429 → Rate Limit
 * - 500 → Generic Server Error
 * - Network Error → Offline/Retry
 * - Default → Unbekannter Fehler
 */

export type ErrorCategory = 'rate_limit' | 'server' | 'network' | 'auth' | 'validation' | 'unknown';

export interface MappedError {
  category: ErrorCategory;
  message: string;
  retryable: boolean;
}

export function mapError(error: unknown): MappedError {
  // Network errors (fetch failures, timeouts)
  if (error instanceof TypeError && error.message?.includes('Network')) {
    return {
      category: 'network',
      message: 'Keine Internetverbindung. Bitte versuche es erneut.',
      retryable: true,
    };
  }

  // Supabase / fetch response errors
  if (isHttpError(error)) {
    const status = getStatusCode(error);

    if (status === 401 || status === 403) {
      return {
        category: 'auth',
        message: 'Sitzung abgelaufen. Bitte erneut anmelden.',
        retryable: false,
      };
    }

    if (status === 422) {
      return {
        category: 'validation',
        message: 'Ungültige Eingabe. Bitte prüfe deine Daten.',
        retryable: false,
      };
    }

    if (status === 429) {
      return {
        category: 'rate_limit',
        message: 'Zu viele Anfragen. Bitte warte einen Moment.',
        retryable: true,
      };
    }

    if (status !== null && status >= 500) {
      return {
        category: 'server',
        message: 'Serverfehler. Bitte versuche es später erneut.',
        retryable: true,
      };
    }
  }

  // Fallback
  return {
    category: 'unknown',
    message: 'Ein unbekannter Fehler ist aufgetreten.',
    retryable: false,
  };
}

// ─── Helpers ───────────────────────────────────────────────────

function isHttpError(error: unknown): boolean {
  if (error && typeof error === 'object') {
    return 'status' in error || 'statusCode' in error || 'code' in error;
  }
  return false;
}

function getStatusCode(error: unknown): number | null {
  if (error && typeof error === 'object') {
    const e = error as Record<string, unknown>;
    if (typeof e.status === 'number') return e.status;
    if (typeof e.statusCode === 'number') return e.statusCode;
    if (typeof e.code === 'number') return e.code;
  }
  return null;
}

/**
 * Convenience: mapError + extract toast params in one call.
 */
export function toErrorToast(error: unknown): { message: string; variant: 'error' | 'warning' } {
  const mapped = mapError(error);
  return {
    message: mapped.message,
    variant: mapped.category === 'rate_limit' ? 'warning' : 'error',
  };
}
