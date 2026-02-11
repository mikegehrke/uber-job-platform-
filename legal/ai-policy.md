# KI-Richtlinie / AI Policy

**Letzte Aktualisierung / Last Updated:** 2026-02-11
**Version:** v1.0

---

## 🇩🇪 Deutsch

### 1. KI-Einsatz in UberJob

UberJob nutzt Künstliche Intelligenz (KI) ausschließlich zur **Textgenerierung von Vertragsvorlagen**. KI trifft keine Entscheidungen.

### 2. Was KI tut

- Erstellt Textvorschläge für Arbeitsverträge basierend auf strukturierten Job-Daten
- Verarbeitet nur: Jobtitel, Beschreibung, Stundenlohn, Währung, Dauer, Standort, Startdatum
- Läuft serverseitig (Edge Function), kein direkter Client-Kontakt zum KI-Provider

### 3. Was KI NICHT tut

- Keine Entscheidungen über Bewerbungen oder Einstellungen
- Kein Scoring oder Ranking von Arbeitnehmern
- Keine automatische Vertragszustimmung
- Keine Gesichtserkennung, Stimmerkennung, Verhaltensanalyse
- Keine personenbezogenen Daten (Name, E-Mail, Telefon) werden verarbeitet

### 4. Datenschutz bei KI-Nutzung

**An KI übermittelt (Allowlist):**
- Jobtitel, Jobbeschreibung, Stundenlohn, Währung, Dauer, Standort, Startdatum

**Niemals an KI übermittelt (Blocklist):**
- E-Mail-Adresse, Name, Telefonnummer, User-ID, Auth-Tokens, IP-Adressen, Geräte-IDs

### 5. Menschliche Kontrolle

1. KI erstellt einen Vertragstext-Vorschlag.
2. Der Arbeitgeber prüft den Text und kann ihn ändern.
3. Der Arbeitnehmer erhält den Vertrag und muss ihn aktiv bestätigen.
4. **Kein Vertrag wird ohne explizite menschliche Zustimmung abgeschlossen.**

### 6. Transparenz

- Beide Apps enthalten einen KI-Hinweis-Screen (erreichbar über Einstellungen).
- Dieser App-Bereich erklärt verständlich, was KI tut und was nicht.

### 7. Kontakt

Fragen zur KI-Nutzung: datenschutz@uberjob.dev

---

## 🇬🇧 English

### 1. AI Usage in UberJob

UberJob uses Artificial Intelligence (AI) exclusively for **contract template text generation**. AI does not make decisions.

### 2. What AI Does

- Creates text suggestions for employment contracts based on structured job data
- Processes only: job title, description, hourly rate, currency, duration, location, start date
- Runs server-side (Edge Function), no direct client contact with AI provider

### 3. What AI Does NOT Do

- No decisions about applications or hiring
- No scoring or ranking of workers
- No automatic contract acceptance
- No facial recognition, voice recognition, behavioral analysis
- No personal data (name, email, phone) is processed

### 4. Data Protection in AI Usage

**Sent to AI (Allowlist):**
- Job title, job description, hourly rate, currency, duration, location, start date

**Never sent to AI (Blocklist):**
- Email address, name, phone number, user ID, auth tokens, IP addresses, device IDs

### 5. Human Control

1. AI creates a contract text suggestion.
2. The employer reviews the text and can modify it.
3. The worker receives the contract and must actively confirm it.
4. **No contract is concluded without explicit human consent.**

### 6. Transparency

- Both apps contain an AI disclosure screen (accessible via Settings).
- This section explains in plain language what AI does and does not do.

### 7. Contact

Questions about AI usage: datenschutz@uberjob.dev
