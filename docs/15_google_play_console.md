# 15 – Google Play Console – Feld-Mapping

Gilt für beide Apps: **UberJob Worker** und **UberJob Employer**.

---

## Store Listing

### Worker App

| Feld | Wert |
|---|---|
| App Name | UberJob Worker |
| Short Description | Jobs finden, annehmen und direkt loslegen. |
| Full Description | UberJob Worker ermöglicht Arbeitnehmern, verfügbare Jobs in Echtzeit zu finden, Verträge digital zu unterzeichnen und den Arbeitsstatus live zu verfolgen. |
| Category | Business |
| Tags | Jobs, Employment, Work, Gig |
| Default Language | de-DE |

### Employer App

| Feld | Wert |
|---|---|
| App Name | UberJob Employer |
| Short Description | Jobs erstellen, Talente finden und verwalten. |
| Full Description | UberJob Employer ermöglicht Arbeitgebern, Jobs zu erstellen, passende Arbeitnehmer zu finden, Verträge digital abzuschließen und den Fortschritt live zu verfolgen. |
| Category | Business |
| Tags | Hiring, Recruitment, Employment, Business |
| Default Language | de-DE |

---

## Data Safety

Referenz: `docs/08_store_compliance.md`

### Datenerhebung

| Data Type | Collected | Shared | Purpose | Optional |
|---|---|---|---|---|
| Name | Yes | No | App functionality | No |
| Email | Yes | No | App functionality, Account management | No |
| Phone | Yes | No | App functionality | No |
| App interactions | Yes | No | Analytics | No |
| Crash logs | Yes | No | Analytics | No |
| Performance diagnostics | Yes | No | Analytics | No |

### Sicherheitspraktiken

| Frage | Antwort |
|---|---|
| Data encrypted in transit? | Yes (TLS 1.2+) |
| Data deletion request possible? | Yes |
| Deletion mechanism | In-App (app/account.tsx) + URL (https://uberjob.dev/account/delete) |
| Follows Google Families Policy? | No (nicht für Kinder) |
| Independent security review? | No |

### Nicht erhoben

Location, Photos, Videos, Audio, Files, Calendar, Contacts, SMS, Call Logs, Health, Fitness, Financial Info, Advertising ID, Device ID (beyond crash reporting)

---

## Account Deletion

| Feld | Wert |
|---|---|
| In-App Deletion | Ja – `app/account.tsx` → Support-E-Mail mit vorgefertigtem Betreff |
| Web Deletion URL | https://uberjob.dev/account/delete |
| Deletion Timeframe | Innerhalb 30 Tagen |
| Data retained after deletion | Keine personenbezogenen Daten. Anonymisierte Vertragshistorie für gesetzliche Aufbewahrungspflichten (max. 10 Jahre, HGB §257). |

---

## Permissions Declaration

| Permission | Declared | Begründung |
|---|---|---|
| INTERNET | Yes (automatisch) | API-Kommunikation, Supabase Realtime |
| Alle anderen | No | Keine Kamera, Mikrofon, Location, Storage, Contacts, etc. |

Beide Apps fordern **keine Runtime-Permissions** (kein Permission-Dialog).

---

## AI Disclosure

| Frage | Antwort |
|---|---|
| Uses AI/ML? | Yes |
| AI generates content? | Yes (Job-Matching-Vorschläge, Vertrags-Zusammenfassungen) |
| AI makes automated decisions? | No – Alle Entscheidungen erfordern User-Bestätigung |
| User consent for AI? | Yes – Opt-in via AI-Disclosure Screen (`app/ai-disclosure.tsx`) |
| AI data sent to third parties? | Konfigurierbar (Feature Flag). Aktuell: Nein. |

Referenz: `docs/10_ai_policy.md`

---

## Target Audience & Content

| Feld | Wert |
|---|---|
| Target age group | 18+ |
| Appeals to children? | No |
| Contains ads? | No |
| Government app? | No |
| News app? | No |
| Contains user-generated content? | No (nur strukturierte Formulardaten) |

---

## Reviewer Access

### Worker App

| Feld | Wert |
|---|---|
| Test Account Email | reviewer-worker@uberjob.dev |
| Test Account Password | Wird vor Einreichung generiert |
| Instructions | Account hat vorkonfigurierte Test-Jobs. Die Companion-App „UberJob Employer" wird benötigt, um den vollständigen Workflow zu testen. |

### Employer App

| Feld | Wert |
|---|---|
| Test Account Email | reviewer-employer@uberjob.dev |
| Test Account Password | Wird vor Einreichung generiert |
| Instructions | Account hat vorkonfigurierte Worker-Matches. Die Companion-App „UberJob Worker" wird benötigt, um den vollständigen Workflow zu testen. |

---

## URLs in Play Console

| Feld | URL |
|---|---|
| Privacy Policy | https://uberjob.dev/privacy |
| Terms of Service | https://uberjob.dev/terms |
| Website | https://uberjob.dev |
| Support Email | support@uberjob.dev |
