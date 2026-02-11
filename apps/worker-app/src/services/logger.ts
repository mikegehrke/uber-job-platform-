type LogLevel = 'debug' | 'info' | 'warn' | 'error';

// Lazy import to avoid circular dependency (sentry.ts imports nothing from logger)
let sentryCapture: ((error: unknown, context?: Record<string, unknown>) => void) | null = null;
let sentryBreadcrumb: ((category: string, message: string, data?: Record<string, unknown>) => void) | null = null;

/** Connect Sentry handlers. Called once after sentry.ts initializes. */
export function connectSentryToLogger(
  capture: (error: unknown, context?: Record<string, unknown>) => void,
  breadcrumb: (category: string, message: string, data?: Record<string, unknown>) => void,
): void {
  sentryCapture = capture;
  sentryBreadcrumb = breadcrumb;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  component: string;
  action: string;
  correlationId: string | null;
  data: Record<string, unknown> | null;
}

const LOG_BUFFER_SIZE = 200;
const buffer: LogEntry[] = [];

let currentCorrelationId: string | null = null;
let lastErrorSnapshot: LogEntry | null = null;

export function setCorrelationId(id: string): void {
  currentCorrelationId = id;
}

export function clearCorrelationId(): void {
  currentCorrelationId = null;
}

export function generateCorrelationId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** PII-sensitive key patterns */
const REDACT_PATTERNS: [RegExp, string][] = [
  [/email/i, '***@***.***'],
  [/phone/i, '***-****'],
  [/token|key|secret/i, '[REDACTED]'],
  [/password|passwd/i, '[REDACTED]'],
];

function redactValue(key: string, value: unknown): unknown {
  if (typeof value !== 'string') return value;
  for (const [pattern, replacement] of REDACT_PATTERNS) {
    if (pattern.test(key)) return replacement;
  }
  if (value.length > 100) return `${value.slice(0, 20)}...${value.slice(-10)}`;
  return value;
}

function redactData(data: Record<string, unknown>): Record<string, unknown> {
  const redacted: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      redacted[k] = redactData(v as Record<string, unknown>);
    } else {
      redacted[k] = redactValue(k, v);
    }
  }
  return redacted;
}

function log(level: LogLevel, component: string, action: string, data?: Record<string, unknown>): void {
  const safeData = data ? redactData(data) : null;
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    component,
    action,
    correlationId: currentCorrelationId,
    data: safeData,
  };

  buffer.push(entry);
  if (buffer.length > LOG_BUFFER_SIZE) {
    buffer.shift();
  }

  if (level === 'error') {
    lastErrorSnapshot = entry;
    // Forward to Sentry
    if (sentryCapture) {
      sentryCapture(new Error(`[${component}] ${action}`), safeData ?? undefined);
    }
  }

  // Add breadcrumb for warn/info
  if ((level === 'warn' || level === 'info') && sentryBreadcrumb) {
    sentryBreadcrumb('logger', `[${component}] ${action}`, safeData ?? undefined);
  }

  if (__DEV__) {
    const prefix = `[${level.toUpperCase()}][${component}]`;
    // eslint-disable-next-line no-console
    console.log(prefix, action, data ?? '');
  }
}

export const logger = {
  debug: (component: string, action: string, data?: Record<string, unknown>) =>
    log('debug', component, action, data),
  info: (component: string, action: string, data?: Record<string, unknown>) =>
    log('info', component, action, data),
  warn: (component: string, action: string, data?: Record<string, unknown>) =>
    log('warn', component, action, data),
  error: (component: string, action: string, data?: Record<string, unknown>) =>
    log('error', component, action, data),
  /** Return all buffered log entries (read-only snapshot) */
  getEntries: (): readonly LogEntry[] => [...buffer],
  /** Return last error snapshot */
  getLastError: (): LogEntry | null => lastErrorSnapshot,
  /** Clear the ring buffer */
  flush: (): void => {
    buffer.length = 0;
    lastErrorSnapshot = null;
  },
};

export function getLogBuffer(): readonly LogEntry[] {
  return buffer;
}

export function clearLogBuffer(): void {
  buffer.length = 0;
}
