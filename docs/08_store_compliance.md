# 08 — Store Compliance

> iOS App Store + Google Play — Pflichtangaben, Permissions, Privacy, AI Disclosure

---

## 1. iOS App Store — Privacy Nutrition Label

### Datentypen die gesammelt werden

| Datentyp | Zweck | User-Linking | Tracking |
|---|---|---|---|
| E-Mail-Adresse | Account-Erstellung, Login | Ja (Account) | Nein |
| Name (Display Name) | Profil, Anzeige für Arbeitgeber/Worker | Ja (Account) | Nein |
| User ID (Supabase UUID) | Interne Identifikation | Ja (Account) | Nein |
| Standort (nur Text, kein GPS) | Job-Standort-Beschreibung durch Employer | Nein | Nein |
| Vertragsdaten | Arbeitsvertrag Employer↔Worker | Ja (Account) | Nein |
| Diagnose-Daten | App-Logs (Ring Buffer, max 200) | Nein | Nein |

### Datentypen die NICHT gesammelt werden

- Kein GPS/Geolocation (kein Location-Permission)
- Kein Kamera-Zugriff
- Kein Mikrofonzugriff
- Kein Kontaktzugriff
- Keine Health-Daten
- Kein Tracking (kein ATT nötig)
- Keine Werbung/Analytics (kein Ad SDK)
- Keine Cookies/Cross-App-Tracking

### ATT (App Tracking Transparency)

**Nicht erforderlich.** Die App nutzt kein Tracking, keine Werbe-SDKs, keine IDFA-Abfrage.

### iOS Permission Strings

```
NSCameraUsageDescription → NICHT VERWENDET (kein Plugin, kein Zugriff)
NSLocationWhenInUseUsageDescription → NICHT VERWENDET
NSPhotoLibraryUsageDescription → NICHT VERWENDET
```

**Keine Runtime-Permissions benötigt** — die App nutzt nur Netzwerkzugriff (kein spezielles Permission nötig auf iOS).

---

## 2. Google Play — Data Safety

### Datenerfassung

| Datentyp | Erfasst | Geteilt | Pflicht | Löschbar |
|---|---|---|---|---|
| E-Mail | Ja | Nein | Ja (Login) | Ja |
| Name | Ja | Ja (Worker↔Employer) | Ja (Profil) | Ja |
| User ID | Ja | Nein | Ja (intern) | Ja |
| Vertrags-Inhalte | Ja | Ja (Worker↔Employer) | Bei Vertragsschluss | Ja (mit Einschränkungen) |
| Diagnose-Logs | Ja | Nein | Nein | Ja (Flush) |

### Account Deletion

**Pflicht seit 2024.** Beide Apps bieten:

1. In-App: Settings → Account & Daten → "Account löschen"
2. Flow: User bestätigt → Request wird geloggt → Verweis auf Support-E-Mail für vollständige Löschung
3. Frist: 14 Tage nach Request (DSGVO/Play-Policy)

### Verschlüsselung

- Daten in Transit: TLS 1.2+ (Supabase Standard)
- Daten at Rest: Supabase-managed Encryption (AES-256)
- Auth-Tokens: `expo-secure-store` (Keychain iOS / Keystore Android)

---

## 3. AI Disclosure

### Nutzung von KI

Die App nutzt KI **ausschließlich** zur Textgenerierung von Vertragsvorlagen:

- **Input:** Strukturierte Job-Daten (Titel, Beschreibung, Stundenlohn, Dauer)
- **Output:** Vertragstext-Vorschlag
- **Provider:** Server-seitig via Edge Function (kein Client-SDK)
- **Keine PII an KI:** Nur anonymisierte Job-Felder, keine E-Mail/Name/ID

### Apple App Review — AI Disclosure

> "Does your app use generative AI?"
> **Ja** — zur Vertragstextgenerierung. KI erstellt Textvorlagen basierend auf strukturierten Job-Daten. Keine personenbezogenen Daten werden an KI-Dienste übermittelt. User muss Vertrag explizit prüfen und zustimmen.

### Google Play — AI Policy

- Kein eigenständiges AI-Feature, sondern assistierte Texterstellung
- User wird in-app über KI-Nutzung informiert (AI Disclosure Screen)
- Opt-in: User muss Vertrag nach KI-Generierung aktiv bestätigen

---

## 4. Logging & PII Redaction

### Redaction Rules

Der Logger redacted **automatisch** folgende Felder bevor sie in den Buffer geschrieben werden:

| Feld-Pattern | Redaction |
|---|---|
| `email` | `***@***.***` |
| `phone` | `***-****` |
| `token`, `key`, `secret` | `[REDACTED]` |
| `password` | `[REDACTED]` |
| UUID (36 chars) | Erste 8 Zeichen + `...` |

### Implementierung

```typescript
// In logger.ts — redactData() wird vor Buffer-Push aufgerufen
// Rekursiv alle string-values in data prüfen + ersetzen
```

### Diagnostics Screen

- Supabase URL: Maskiert (nur Domain-Anfang sichtbar)
- User ID: Vollständig (UUIDs sind nicht PII im strengen Sinne — interner Identifier)
- E-Mail: Nie in Diagnostics angezeigt
- Tokens: Nie in Diagnostics angezeigt

---

## 5. Sensitive Data Handling (Play Store)

### Sensible Daten

| Datum | Speicherort | Schutz |
|---|---|---|
| Auth Token | expo-secure-store | Keychain/Keystore |
| Supabase Anon Key | Env (EXPO_PUBLIC_*) | Public Key by design |
| Vertragsdaten | Supabase DB (RLS) | Row-Level Security |
| PDF + Hash | Supabase Storage | Signed URLs, RLS |

### Nicht gespeichert auf dem Gerät

- Keine Verträge lokal gecacht
- Keine Offline-Datenbank
- Keine Bilder/Medien lokal gespeichert
