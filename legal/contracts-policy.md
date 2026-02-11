# Vertragsrichtlinie / Contracts Policy

**Letzte Aktualisierung / Last Updated:** 2026-02-11
**Version:** v1.0

---

## 🇩🇪 Deutsch

### 1. Vertragsabschluss

Verträge auf der UberJob-Plattform werden ausschließlich zwischen Arbeitgeber (Employer) und Arbeitnehmer (Worker) geschlossen. UberJob ist **Vermittler**, nicht Vertragspartei.

### 2. Ablauf

1. Arbeitgeber erstellt einen Job.
2. Das System generiert eine Vertragsvorlage (KI-gestützt, siehe https://uberjob.dev/ai).
3. Arbeitgeber prüft und bestätigt den Vertragstext.
4. Arbeitnehmer erhält das Angebot.
5. Arbeitnehmer prüft den Vertrag und unterschreibt digital.
6. Vertrag wird finalisiert — der Vertragstext ist ab diesem Zeitpunkt unveränderbar.

### 3. Digitale Signatur

- **Methode:** Bestätigung per Button („Vertrag unterschreiben") nach Authentifizierung.
- **Keine qualifizierte elektronische Signatur (QES)** — für Arbeitsverträge in Deutschland nicht gesetzlich erforderlich.
- **Signatur-Daten:** Zeitstempel (ISO 8601), User-ID des Unterzeichners, User-ID des Arbeitgebers.

### 4. Integrität

- Jeder Vertrag erhält bei Erstellung einen **SHA-256 Hash** des vollständigen Vertragstexts.
- Nach Unterzeichnung ist der Vertragstext unveränderbar (technisch durchgesetzt).
- Der Hash dient als Nachweis, dass der Vertragstext seit Erstellung nicht verändert wurde.

### 5. Speicherung

- Verträge werden in der Supabase-Datenbank gespeichert (EU-Region).
- Verschlüsselung: TLS 1.2+ (Transit), AES-256 (Rest).
- Zugriff: Nur die beteiligten Parteien (Worker + Employer) können den Vertrag einsehen.
- Aufbewahrung: Gemäß gesetzlicher Pflicht (HGB §257, max. 10 Jahre) in anonymisierter Form nach Account-Löschung.

### 6. Einsicht und Download

- Vertragstext ist in der App jederzeit einsehbar.
- PDF-Download ist vorgesehen (serverseitig generiert, zeitlich begrenzter Link).

### 7. Streitfall

UberJob stellt technische Mittel bereit, bietet aber **keine Rechtsberatung**:
- Vertragstext ist für beide Parteien jederzeit abrufbar.
- SHA-256 Hash belegt die Unverändertheit des Vertragstexts.
- Signatur-Zeitstempel dokumentiert den Zeitpunkt der Unterzeichnung.
- Bei Streitigkeiten: support@uberjob.dev

### 8. Haftung

UberJob haftet nicht für:
- Inhalte der Verträge zwischen Worker und Employer
- Erfüllung oder Nichterfüllung der Arbeitsverhältnisse
- KI-generierte Vertragstexte (Nutzer sind für Prüfung verantwortlich)

---

## 🇬🇧 English

### 1. Contract Formation

Contracts on the UberJob platform are concluded exclusively between Employer and Worker. UberJob is a **facilitator**, not a contracting party.

### 2. Process

1. Employer creates a job.
2. The system generates a contract template (AI-assisted, see https://uberjob.dev/ai).
3. Employer reviews and confirms the contract text.
4. Worker receives the offer.
5. Worker reviews the contract and signs digitally.
6. Contract is finalized — the contract text is immutable from this point.

### 3. Digital Signature

- **Method:** Confirmation via button ("Sign Contract") after authentication.
- **No qualified electronic signature (QES)** — not legally required for employment contracts in Germany.
- **Signature data:** Timestamp (ISO 8601), signer user ID, employer user ID.

### 4. Integrity

- Every contract receives a **SHA-256 hash** of the full contract text upon creation.
- After signing, the contract text is immutable (technically enforced).
- The hash serves as proof that the contract text has not been altered since creation.

### 5. Storage

- Contracts are stored in the Supabase database (EU region).
- Encryption: TLS 1.2+ (transit), AES-256 (rest).
- Access: Only involved parties (Worker + Employer) can view the contract.
- Retention: Per legal requirements (HGB §257, max. 10 years) in anonymized form after account deletion.

### 6. Viewing and Download

- Contract text is viewable in the app at any time.
- PDF download is planned (server-side generated, time-limited link).

### 7. Disputes

UberJob provides technical means but offers **no legal advice**:
- Contract text is accessible to both parties at any time.
- SHA-256 hash proves the contract text has not been altered.
- Signature timestamp documents the time of signing.
- For disputes: support@uberjob.dev

### 8. Liability

UberJob is not liable for:
- Content of contracts between Worker and Employer
- Fulfillment or non-fulfillment of employment relationships
- AI-generated contract texts (users are responsible for review)
