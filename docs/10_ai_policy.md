# 10 — AI Policy

> Prompt Hygiene, PII-Schutz, User Consent, Logging Redaction

---

## 1. KI-Einsatz in der Plattform

### Was KI tut

- **Vertragstext-Generierung:** KI erstellt einen Textvorschlag für Arbeitsverträge basierend auf strukturierten Job-Daten
- **Server-seitig:** Edge Function ruft KI-Provider auf, Client hat keinen direkten Kontakt
- **Deterministisch guarded:** KI-Output wird validiert, bevor er an den Client geht

### Was KI NICHT tut

- Keine Entscheidungen über Bewerbungen
- Kein Scoring/Ranking von Workern
- Keine automatische Vertragszustimmung
- Kein Zugriff auf personenbezogene Daten (E-Mail, Name, Telefon)
- Keine Gesichtserkennung, Stimmerkennung, Verhaltensanalyse

---

## 2. Prompt Hygiene

### Allowlist — Felder die an KI übergeben werden dürfen

| Feld | Typ | Beispiel |
|---|---|---|
| `jobTitle` | string | "Barista" |
| `jobDescription` | string | "Kaffeezubereitung und Service" |
| `hourlyRate` | number | 15.50 |
| `currency` | string | "EUR" |
| `duration` | string | "3 Monate" |
| `location` | string | "Berlin-Mitte" |
| `startDate` | string | "2026-03-01" |

### Blocklist — Felder die NIEMALS an KI gehen

| Feld | Grund |
|---|---|
| `userId` | PII |
| `email` | PII |
| `phone` | PII |
| `displayName` | PII |
| `authToken` | Security |
| `supabaseKey` | Security |
| IP-Adressen | PII |
| Geräte-IDs | PII |

### Implementierung

```typescript
// Edge Function: nur allowlisted fields extrahieren
const promptData = {
  jobTitle: job.title,
  jobDescription: job.description,
  hourlyRate: job.hourlyRate,
  currency: job.currency,
  duration: job.duration,
  location: job.location,
};
// → an KI-Provider senden
// ← Vertragstext zurück
// → validieren + speichern
```

---

## 3. Logging Redaction

### Logger-Regeln

Bevor Log-Entries in den Ring Buffer geschrieben werden, werden alle `data`-Felder redacted:

| Pattern | Erkennung | Ersetzung |
|---|---|---|
| E-Mail | Key enthält `email` | `***@***.***` |
| Telefon | Key enthält `phone` | `***-****` |
| Token/Key/Secret | Key enthält `token`, `key`, `secret` | `[REDACTED]` |
| Passwort | Key enthält `password`, `passwd` | `[REDACTED]` |
| Lange Strings (>100 chars) | Wert > 100 Zeichen | Erste 20 + `...` + letzte 10 |

### Diagnostics

- Log-Einträge im Diagnostics-Screen zeigen **redacted** Werte
- Supabase URL ist maskiert (`https://st...co`)
- User IDs werden angezeigt (interner Identifier, nicht PII)

---

## 4. User Consent

### In-App AI Disclosure (Pflicht)

Beide Apps zeigen einen **AI Disclosure Screen** (`app/ai-disclosure.tsx`):

- Erklärt was KI tut und was nicht
- Erklärt welche Daten an KI gehen (keine PII)
- Erklärt dass Verträge nach KI-Generierung manuell geprüft werden müssen
- Kein expliziter Opt-in-Button nötig (KI ist assistiv, nicht entscheidend)

### Consent-Flow bei Vertrag

1. Employer erstellt Job → System generiert Vertragsvorlage (KI-gestützt)
2. Employer prüft Vertrag → kann ändern
3. Worker erhält Vertrag → muss aktiv zustimmen ("Vertrag unterschreiben")
4. **Kein automatisches Akzeptieren** — explizite User-Aktion erforderlich

---

## 5. Third-Party AI Provider

### Datenweitergabe

| Aspekt | Details |
|---|---|
| Provider | Konfigurierbar via Edge Function (OpenAI/Anthropic/etc.) |
| Daten gesendet | Nur Allowlist-Felder (s.o.) |
| Daten empfangen | Generierter Vertragstext |
| Speicherung beim Provider | Abhängig von Provider-Policy (empfohlen: Opt-out) |
| Server-Region | EU empfohlen (Supabase EU Region) |

### Empfehlungen

- Provider-API mit `no_store` / `no_train` Flag nutzen
- API-Key als EAS Secret speichern (nie im Client)
- Fallback: Template-basierte Vertragsgenerierung ohne KI
