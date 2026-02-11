# 25 — Observability (Sentry + Prod Diagnostics)

> Crash Reporting, Performance Monitoring, Error Breadcrumbs, PII-safe

## Überblick

Sentry ist als Crash + Performance Lösung integriert. Aktivierung über
`EXPO_PUBLIC_SENTRY_DSN` — ohne DSN bleibt alles deaktiviert (No-Op).

```
App Start → initSentry() (in _layout.tsx, vor bootstrap)
    ↓
Sentry.init({ dsn, environment, release, beforeSend: PII scrub })
    ↓
sentryWrap(RootLayout) → Performance Monitoring
    ↓
Breadcrumbs: API calls, Phase transitions, Logger warn/info
    ↓
captureException: ErrorBoundary, Logger error-Level
```

## Architektur

### Release Tags

```
release: "<slug>@<version>+<buildNumber>"
environment: APP_ENV (development | staging | production)
dist: buildNumber
```

Beispiel: `employer@0.1.0+42`, Environment: `production`

### PII Redaction

Sentry-Events werden vor dem Senden durch `beforeSend` und `beforeBreadcrumb`
gefiltert. Gleiche Pattern wie der Logger:

- Keys mit `email|phone|token|key|secret|password` → `[REDACTED]`
- `event.user.email` und `event.user.ip_address` → entfernt
- User-Context: nur `{ id }` — keine E-Mail, kein Name

### Sampling

| Environment | tracesSampleRate |
| ----------- | ---------------- |
| production  | 0.2 (20%)        |
| staging     | 1.0 (100%)       |
| development | disabled (enabled: false) |

### Logger → Sentry Bridge

Der Logger forwarded automatisch an Sentry:
- **error**-Level → `Sentry.captureException()` mit Kontext
- **warn/info**-Level → `Sentry.addBreadcrumb()` (letzte 100 Breadcrumbs vor Crash)

Verbindung via `connectSentryToLogger()` — kein Circular-Import.

## Error Breadcrumbs

### API Calls (api.ts)

Jeder `callEdgeFunction()`-Aufruf erzeugt einen Breadcrumb:
```
category: 'api'
message: 'edge_call: <functionName>'
data: { url, method }
```

Bei Fehler zusätzlich:
```
category: 'api'
message: 'edge_error: <functionName>'
data: { status }
level: 'error'
```

### Phase Transitions (_layout.tsx)

Phase-Wechsel erzeugen Breadcrumbs:
```
category: 'phase'
message: 'phase_transition: unauthenticated → idle'
data: { from, to, target }
```

### Bootstrap Lifecycle (bootstrap.ts)

```
category: 'lifecycle'
message: 'bootstrap_session_restored' | 'bootstrap_complete' | 'post_login_bootstrap'
data: { userId, phase }
```

## ErrorBoundary

`componentDidCatch()` ruft jetzt zusätzlich `captureError()` auf:
```ts
captureError(error, { screen, componentStack });
```

## Diagnostics Screen

Neue Sektion "Sentry" mit:
- **Active**: ✅ ON / ❌ OFF
- **DSN**: Erste 20 Zeichen + `…`
- **Environment**: development / staging / production
- **Release**: `<slug>@<version>+<build>`

## Konfiguration

### EAS Build

`EXPO_PUBLIC_SENTRY_DSN` ist in `eas.json` → `base.env` vorbereitet (leer).
Zum Aktivieren: DSN aus dem Sentry-Dashboard eintragen.

```json
"base": {
  "env": {
    "EXPO_PUBLIC_SENTRY_DSN": "https://xxx@o123.ingest.sentry.io/456"
  }
}
```

### app.config.ts

Plugin `@sentry/react-native/expo` ist in der Plugin-Liste. Ermöglicht
Source-Map-Upload bei EAS Build.

## Datei → Zweck

| Datei | Zweck |
| --- | --- |
| `apps/*/src/services/sentry.ts` | Sentry init, PII scrub, breadcrumbs, captureError, diagnostics |
| `apps/*/src/services/logger.ts` | connectSentryToLogger bridge, error→Sentry forwarding |
| `apps/*/app/_layout.tsx` | initSentry() early call, sentryWrap(), phase breadcrumbs |
| `apps/*/src/runtime/bootstrap.ts` | setSentryUser(), lifecycle breadcrumbs |
| `apps/*/src/services/api.ts` | API call/error breadcrumbs |
| `apps/*/src/ui/states/ErrorBoundary.tsx` | captureError() in componentDidCatch |
| `apps/*/app/diagnostics.tsx` | Sentry status section |
| `apps/*/app.config.ts` | @sentry/react-native/expo plugin |
| `apps/*/eas.json` | EXPO_PUBLIC_SENTRY_DSN env var |
| `apps/*/src/services/index.ts` | Sentry exports |
| `apps/*/src/types/global.d.ts` | EXPO_PUBLIC_SENTRY_DSN type |
