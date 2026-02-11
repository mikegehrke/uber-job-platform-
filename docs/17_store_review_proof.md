# 17 – Store Review Proof

> Alle Legal URLs, Reviewer-Erklärungen und Compliance-Nachweise für Apple & Google Review.

---

## Legal URLs (alle anklickbar)

| Seite | URL |
|---|---|
| Privacy Policy | https://uberjob.dev/privacy |
| Terms of Service | https://uberjob.dev/terms |
| AI Policy | https://uberjob.dev/ai |
| Contracts Policy | https://uberjob.dev/contracts |
| Account Deletion | https://uberjob.dev/account/delete |
| Support | https://uberjob.dev/support |
| Landing | https://uberjob.dev |

Staging-Varianten: `staging.uberjob.dev/privacy`, etc.

---

## Reviewer-Erklärung

### Two-App-Architektur

UberJob besteht aus zwei eigenständigen Apps:
- **UberJob Worker** – Arbeitnehmer finden und nehmen Jobs an.
- **UberJob Employer** – Arbeitgeber erstellen und verwalten Jobs.

Beide Apps kommunizieren über dasselbe Backend (Supabase). Für den vollständigen Workflow-Test werden beide Apps und separate Demo-Accounts benötigt.

### Verträge (serverseitig)

- Verträge werden zwischen Worker und Employer geschlossen (UberJob ist Vermittler).
- Vertragstexte werden KI-gestützt generiert, aber von beiden Parteien manuell geprüft und bestätigt.
- Integrität: SHA-256 Hash, nach Unterzeichnung unveränderbar.
- Speicherung: Supabase DB, EU-Region, AES-256 at rest.

### KI-Nutzung (nur Textunterstützung)

- KI erstellt Vertragstext-Vorschläge basierend auf strukturierten Job-Daten.
- **Keine PII** wird an KI-Provider gesendet (nur Jobtitel, Beschreibung, Stundenlohn etc.).
- **Keine automatischen Entscheidungen** — User muss jeden Vertrag manuell prüfen und bestätigen.
- KI läuft serverseitig (Edge Function), kein Client-SDK.
- In-App AI Disclosure Screen erklärt die KI-Nutzung transparent.

### Account Deletion

- **In-App:** Einstellungen → Account & Daten → Account löschen (sendet Support-E-Mail).
- **Web:** https://uberjob.dev/account/delete
- **E-Mail:** support@uberjob.dev
- **Frist:** 30 Tage.
- **Datenaufbewahrung:** Anonymisierte Vertragsdaten max. 10 Jahre (HGB §257).

### Kein Tracking / Keine Werbung

- Keine Werbe-SDKs integriert.
- Kein App Tracking Transparency (ATT) erforderlich — kein IDFA, keine Cross-App-Tracker.
- Keine Cookies.
- Keine Analytics-Dienste (nur lokaler Ring Buffer für Diagnose-Logs, PII-redacted).

---

## Demo-Accounts für Reviewer

| App | E-Mail | Passwort |
|---|---|---|
| Worker | reviewer-worker@uberjob.dev | Vor Einreichung generieren |
| Employer | reviewer-employer@uberjob.dev | Vor Einreichung generieren |

Beide Accounts sind mit Testdaten vorkonfiguriert.

---

## Permissions

Beide Apps fordern **keine Runtime-Permissions**:
- Kein Kamera-Zugriff
- Kein Mikrofon-Zugriff
- Kein Standort-Zugriff
- Kein Kontakt-Zugriff
- Kein Photo-Library-Zugriff
- Nur Netzwerkzugriff (Internet, kein spezielles Permission nötig)

---

## Encryption (Export Compliance)

- Standard-Verschlüsselung: TLS 1.2+ (HTTPS), Supabase Auth (bcrypt), Expo SecureStore.
- Keine proprietäre Kryptografie.
- Exempt unter ECCN Category 5 Part 2 (Standard-Internet-Verschlüsselung).

---

## Quelldateien

| Datei | Inhalt |
|---|---|
| `legal/privacy.md` | Datenschutzerklärung DE+EN |
| `legal/terms.md` | Nutzungsbedingungen DE+EN |
| `legal/ai-policy.md` | KI-Richtlinie DE+EN |
| `legal/contracts-policy.md` | Vertragsrichtlinie DE+EN |
| `legal/account-deletion.md` | Account-Löschung DE+EN |
| `docs/08_store_compliance.md` | Privacy Labels, Data Safety |
| `docs/09_permissions_matrix.md` | Permission-Tabelle |
| `docs/10_ai_policy.md` | KI-Policy (intern) |
| `docs/11_contracts_policy.md` | Vertrags-Policy (intern) |
| `docs/14_app_store_connect.md` | Apple Store Connect Feld-Mapping |
| `docs/15_google_play_console.md` | Google Play Console Feld-Mapping |
| `docs/16_submission_checklist.md` | Submission Checkliste |
