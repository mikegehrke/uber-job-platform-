# 12 — Store Metadata

> App Name, Beschreibungen, Keywords, Disclosures, Reviewer Notes

---

## Worker App

### App Name

| Umgebung | Name |
|---|---|
| Development | UberJob Worker [DEV] |
| Staging | UberJob Worker [STG] |
| Production | **UberJob Worker** |

### Kurzbeschreibung (max. 80 Zeichen)

| Sprache | Text |
|---|---|
| DE | Finde flexible Jobs in deiner Nähe. Bewirb dich sofort. |
| EN | Find flexible jobs nearby. Apply instantly. |

### Langbeschreibung

**DE:**

UberJob Worker verbindet dich mit flexiblen Jobangeboten in deiner Umgebung.

Funktionen:
• Jobs durchsuchen und Details ansehen
• Mit einem Tap bewerben
• Angebote in Echtzeit erhalten
• Verträge digital prüfen und unterschreiben
• Aktive Zuweisungen verwalten

Sicher und transparent:
• Verschlüsselte Kommunikation
• Verträge mit Integritätsnachweis (SHA-256)
• Keine Weitergabe persönlicher Daten an Dritte
• KI-gestützte Vertragsvorlagen (keine automatischen Entscheidungen)

**EN:**

UberJob Worker connects you with flexible job offers in your area.

Features:
• Browse jobs and view details
• Apply with a single tap
• Receive offers in real-time
• Review and sign contracts digitally
• Manage active assignments

Secure and transparent:
• Encrypted communication
• Contract integrity verification (SHA-256)
• No sharing of personal data with third parties
• AI-assisted contract templates (no automated decisions)

### Keywords (iOS — max 100 chars)

```
jobs,arbeit,flexibel,bewerben,vertrag,gig,worker,zeitarbeit,jobbörse,work
```

### Tags (Google Play)

```
Jobs, Arbeit, Flexibel, Bewerben, Gig-Economy, Zeitarbeit, Jobsuche
```

---

## Employer App

### App Name

| Umgebung | Name |
|---|---|
| Development | UberJob Employer [DEV] |
| Staging | UberJob Employer [STG] |
| Production | **UberJob Employer** |

### Kurzbeschreibung (max. 80 Zeichen)

| Sprache | Text |
|---|---|
| DE | Erstelle Jobs. Finde Worker. Verwalte Verträge digital. |
| EN | Create jobs. Find workers. Manage contracts digitally. |

### Langbeschreibung

**DE:**

UberJob Employer macht es einfach, flexible Arbeitskräfte zu finden und zu verwalten.

Funktionen:
• Jobs erstellen und veröffentlichen
• Bewerbungen in Echtzeit erhalten
• Worker auswählen und Angebote senden
• Verträge digital erstellen und verwalten
• Zuweisungen überwachen

Sicher und professionell:
• Verschlüsselte Kommunikation
• Vertragsintegrität mit SHA-256 Hash
• KI-gestützte Vertragsvorlagen (prüfbar, keine Automatisierung)
• DSGVO-konformes Datenhandling

**EN:**

UberJob Employer makes it easy to find and manage flexible workers.

Features:
• Create and publish jobs
• Receive applications in real-time
• Select workers and send offers
• Create and manage contracts digitally
• Monitor assignments

Secure and professional:
• Encrypted communication
• Contract integrity with SHA-256 hash
• AI-assisted contract templates (reviewable, no automation)
• GDPR-compliant data handling

### Keywords (iOS)

```
employer,arbeitgeber,jobs,personal,vertrag,hiring,recruit,zeitarbeit,gig
```

### Tags (Google Play)

```
Arbeitgeber, Personal, Recruiting, Jobs erstellen, Verträge, Gig-Economy
```

---

## Privacy Disclosures Summary

### Beide Apps

| Frage | Antwort |
|---|---|
| Werden Daten gesammelt? | Ja (E-Mail, Name, Vertragsdaten) |
| Werden Daten geteilt? | Ja (Name Worker↔Employer für Vertrag) |
| Werden Daten für Tracking genutzt? | Nein |
| Werden Daten für Werbung genutzt? | Nein |
| Kann der User Löschung beantragen? | Ja (In-App + Support) |
| Wird KI eingesetzt? | Ja (Vertragstextgenerierung, server-seitig) |
| Werden Daten verschlüsselt? | Ja (TLS 1.2+, AES-256 at rest) |

---

## URLs (Platzhalter — vor Submission ausfüllen)

| Feld | URL |
|---|---|
| Privacy Policy | `https://uberjob.dev/privacy` |
| Terms of Service | `https://uberjob.dev/terms` |
| Support URL | `https://uberjob.dev/support` |
| Support E-Mail | `support@uberjob.dev` |
| Marketing Website | `https://uberjob.dev` |

---

## Reviewer Notes (App Review)

### Für Apple App Review + Google Play Review

```
UberJob is a two-app platform:
- "UberJob Worker" (this app): For workers to find and apply for jobs
- "UberJob Employer" (companion app): For employers to post jobs and manage workers

Architecture:
- Backend: Supabase (PostgreSQL + Auth + Realtime + Edge Functions)
- Real-time: Supabase Realtime for instant notifications (offers, contracts)
- Auth: Email/password via Supabase Auth

AI Usage:
- Server-side AI generates contract text templates from structured job data
- No personal data is sent to AI services
- Users must manually review and sign all contracts
- AI is assistive only — no automated decisions

Contracts:
- Digital contract signing (tap-to-sign, not eSignature/QES)
- SHA-256 hash ensures contract integrity
- Both parties can view contracts at any time

Test Account (for review):
- Worker: reviewer-worker@uberjob.dev / [PASSWORD_HERE]
- Employer: reviewer-employer@uberjob.dev / [PASSWORD_HERE]
- Note: Both apps needed to test full flow (employer creates job → worker applies → offer → contract → assignment)

No in-app purchases. No subscriptions. No ads.
```
