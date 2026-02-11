# 11 — Contracts Policy

> Signatur, Speicherung, Hash, Download, Audit, Streitfall

---

## 1. Vertragsarchitektur

### Übersicht

```
Employer erstellt Job
  → Edge Function generiert Vertragstext (KI-gestützt)
  → Employer prüft + bestätigt
  → Worker erhält Angebot
  → Worker akzeptiert → Contract wird erstellt
  → Worker unterschreibt → Contract wird finalisiert
  → Assignment wird aktiv
```

### Datenbankmodell

| Tabelle | Zweck |
|---|---|
| `contracts` | Vertragsdaten (Text, Status, Timestamps) |
| `contracts.content_hash` | SHA-256 Hash des Vertragstexts |
| `contracts.signed_at` | Zeitpunkt der Unterschrift |
| `contracts.signed_by` | User ID des Unterzeichners |

---

## 2. Signatur

### Technische Signatur (kein handschriftliches eSign)

- **Methode:** User drückt "Vertrag unterschreiben" → Server setzt `signed_at` + `signed_by`
- **Authentifizierung:** Supabase Auth (JWT) — nur authentifizierte User können unterschreiben
- **RLS:** Worker kann nur eigene Verträge unterschreiben
- **Keine qualifizierte elektronische Signatur (QES)** — für Arbeitsverträge in DE nicht erforderlich

### Signatur-Daten

```sql
contracts.signed_at     -- ISO 8601 Timestamp
contracts.signed_by     -- UUID des Workers
contracts.employer_id   -- UUID des Employers (Vertragsersteller)
contracts.status        -- 'pending' → 'active'
```

---

## 3. Speicherung

### Vertragsinhalte

| Was | Wo | Schutz |
|---|---|---|
| Vertragstext | `contracts.content` (Supabase DB) | RLS: nur Employer + Worker des Vertrags |
| Content Hash | `contracts.content_hash` (DB) | SHA-256, berechnet bei Erstellung |
| PDF (optional) | Supabase Storage | Signed URLs (zeitlich begrenzt) |

### Integrität

- **Hash:** SHA-256 des Vertragstexts wird bei Erstellung berechnet und gespeichert
- **Immutability:** Nach Unterschrift ist der Vertragstext nicht mehr änderbar (RLS + Trigger)
- **Audit Trail:** Alle Statusänderungen werden mit Timestamp geloggt

---

## 4. Download

### PDF-Download (wenn implementiert)

- Worker + Employer können ihren Vertrag als PDF herunterladen
- PDF wird serverseitig generiert (Edge Function)
- Download via Signed URL (abläuft nach 1h)
- Kein lokales Caching auf dem Gerät

### Vertragseinsicht

- In-App: Vertragstext in Contract-Modal angezeigt
- Keine lokale Speicherung — immer frisch vom Server

---

## 5. Audit

### Was wird geloggt

| Event | Daten | Speicherort |
|---|---|---|
| Vertrag erstellt | contract_id, employer_id, timestamp | DB + App Logger |
| Vertrag angezeigt | contract_id, viewer_id, timestamp | App Logger |
| Vertrag unterschrieben | contract_id, signer_id, timestamp, content_hash | DB (immutable) |
| Assignment erstellt | assignment_id, contract_id, timestamp | DB |

### Retention

- Verträge: Unbegrenzt gespeichert (gesetzliche Aufbewahrungspflicht)
- App-Logs: Ring Buffer (200 Einträge), flüchtig
- Server-Logs: Gemäß Supabase Retention Policy

---

## 6. Streitfall

### Hinweis (kein Legal Advice)

> **Diese App bietet keine Rechtsberatung.** Die Plattform stellt technische Mittel zur Vertragserstellung und -unterzeichnung bereit. Bei Streitigkeiten:

1. **Vertragstext abrufbar:** Beide Parteien können den ursprünglichen Vertragstext jederzeit einsehen
2. **Integritätsnachweis:** SHA-256 Hash belegt, dass der Vertrag seit Erstellung nicht verändert wurde
3. **Signatur-Nachweis:** Zeitstempel + User ID dokumentieren wer wann unterschrieben hat
4. **Export:** Vertrag kann als PDF heruntergeladen werden (Beweisstück)
5. **Support:** Bei Streitigkeiten wenden sich beide Parteien an den UberJob Support

### Haftungsausschluss

Die Plattform ist **Vermittler**, nicht Vertragspartei. UberJob haftet nicht für:

- Inhalt der generierten Verträge
- Nichterfüllung durch Employer oder Worker
- Arbeitsrechtliche Streitigkeiten

Empfehlung: Vertragstext vor Unterschrift von einer rechtskundigen Person prüfen lassen.
