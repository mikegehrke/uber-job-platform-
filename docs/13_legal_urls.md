# 13 – Legal URLs

## URL-Struktur

| Zweck | Produktion | Staging |
|---|---|---|
| Privacy Policy | `https://uberjob.dev/privacy` | `https://staging.uberjob.dev/privacy` |
| Terms of Service | `https://uberjob.dev/terms` | `https://staging.uberjob.dev/terms` |
| Support | `https://uberjob.dev/support` | `https://staging.uberjob.dev/support` |
| Account Deletion | `https://uberjob.dev/account/delete` | `https://staging.uberjob.dev/account/delete` |

## DSGVO / Data Protection Contact

| Feld | Wert |
|---|---|
| Verantwortlicher | UberJob GmbH |
| E-Mail | datenschutz@uberjob.dev |
| Support-E-Mail | support@uberjob.dev |
| Postanschrift | Wird vor Store-Einreichung ergänzt (Impressumspflicht) |

## Account Deletion

- URL: `https://uberjob.dev/account/delete`
- In-App: Screen `app/account.tsx` → Öffnet Support-E-Mail (`support@uberjob.dev`) mit vorgefertigtem Betreff
- Frist: Löschung innerhalb 30 Tagen nach Anfrage
- Apple & Google verlangen: URL **und** In-App-Möglichkeit

## Versionierung

- Jede Legal Page zeigt Datum der letzten Änderung (`Letzte Aktualisierung: YYYY-MM-DD`)
- Änderungen an Privacy Policy oder Terms erfordern:
  1. Neue Version mit Datum deployen
  2. In-App Changelog-Vermerk (optional, per Feature Flag)
  3. Archiv unter `https://uberjob.dev/privacy/archive/YYYY-MM-DD`
- Semantic Versioning für Legal Docs: `v1.0`, `v1.1`, `v2.0` (Breaking = Major)

## Hosting-Strategie

| Aspekt | Entscheidung |
|---|---|
| Hosting | Statische Pages auf Vercel (oder Cloudflare Pages) |
| Domain | `uberjob.dev` (Produktion), `staging.uberjob.dev` (Staging) |
| Format | Statisches HTML, kein JavaScript erforderlich |
| Sprache | Deutsch (Primär), Englisch (Fallback) |
| CDN | Automatisch via Hosting-Provider |
| SSL | Automatisch via Hosting-Provider |
| Verfügbarkeit | 99.9% SLA durch Provider |

## Referenzen in app.config.ts

Beide Apps (`worker-app`, `employer-app`) haben in `extra`:

```
privacyPolicyUrl: 'https://uberjob.dev/privacy'
termsOfServiceUrl: 'https://uberjob.dev/terms'
supportUrl: 'https://uberjob.dev/support'
```

Diese Werte werden von den Compliance-Screens (`app/privacy.tsx`, `app/account.tsx`) konsumiert.
