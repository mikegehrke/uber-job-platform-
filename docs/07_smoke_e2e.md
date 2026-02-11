# 07 — End-to-End Integration Smoke

> 3 Kernflows gegen ein Staging-Supabase manuell durchspielen.

---

## Voraussetzungen

```bash
# 1. Env prüfen
pnpm smoke:e2e:prep

# 2. Supabase-Staging muss laufen (hosted oder lokal)
#    - Auth aktiviert (email/password)
#    - Edge Functions deployed
#    - RLS-Policies aktiv
#    - Tabellen: profiles, jobs, applications, offers, contracts, assignments

# 3. Zwei Test-Accounts anlegen:
#    - Employer: employer@test.uberjob.dev (Rolle: employer)
#    - Worker:   worker@test.uberjob.dev   (Rolle: worker)
```

---

## Flow 1 — Employer erstellt Job → published

**App:** Employer App

| # | Aktion | Erwartetes Ergebnis |
|---|--------|---------------------|
| 1 | Login als `employer@test.uberjob.dev` | Dashboard wird angezeigt, Phase = `ready` |
| 2 | Tab "Jobs" → "Job erstellen" | CreateJob-Screen öffnet sich |
| 3 | Titel: "Testjob Smoke", Beschreibung, Standort, Stundenlohn eingeben | Alle Felder gefüllt |
| 4 | "Veröffentlichen" drücken | Toast "Job veröffentlicht", Job erscheint in Jobs-Liste |
| 5 | Job antippen → Detail | Status = `published`, Details korrekt |
| 6 | **Diagnostics prüfen:** Tab "Diagnostics" | Env = staging, Realtime = connected, kein Fehler |

**Ergebnis:** Job mit Status `published` existiert in `jobs`-Tabelle.

---

## Flow 2 — Worker sieht Job → bewirbt sich

**App:** Worker App

| # | Aktion | Erwartetes Ergebnis |
|---|--------|---------------------|
| 1 | Login als `worker@test.uberjob.dev` | Feed wird angezeigt, Phase = `idle` |
| 2 | Im Feed: "Testjob Smoke" sichtbar | Job-Card mit Titel, Standort, Stundenlohn |
| 3 | Job antippen → Detail | JobDetail-Screen zeigt alle Infos |
| 4 | "Bewerben" drücken | Toast "Bewerbung gesendet", Button wird disabled |
| 5 | Tab "Activity" | Bewerbung erscheint mit Status `pending` |
| 6 | **Diagnostics prüfen:** Tab "Diagnostics" | Env = staging, Realtime = connected, kein Fehler |

**Ergebnis:** Application mit Status `pending` existiert in `applications`-Tabelle.

---

## Flow 3 — Employer → Offer → Worker akzeptiert → Contract → Assignment

**App:** Employer App

| # | Aktion | Erwartetes Ergebnis |
|---|--------|---------------------|
| 1 | Job "Testjob Smoke" → Applicants-Tab | Worker erscheint als Bewerber |
| 2 | Worker antippen → ApplicantDetail | Profil + Bewerbung sichtbar |
| 3 | "Angebot senden" drücken | Offer-Modal: Bedingungen eingeben |
| 4 | Offer bestätigen | Toast "Angebot gesendet", Applicant-Status = `offered` |

**Wechsel zu:** Worker App

| # | Aktion | Erwartetes Ergebnis |
|---|--------|---------------------|
| 5 | Realtime-Push oder App-Refresh | Phase wechselt zu `offer_pending`, Offer-Modal erscheint |
| 6 | Offer prüfen → "Akzeptieren" | Toast "Angebot akzeptiert", Phase = `contract_pending` |
| 7 | Contract-Modal erscheint | Vertragsbedingungen angezeigt |
| 8 | "Vertrag unterschreiben" | Toast "Vertrag unterschrieben", Phase = `active` |

**Wechsel zu:** Employer App

| # | Aktion | Erwartetes Ergebnis |
|---|--------|---------------------|
| 9 | Job → Applicants: Worker-Status | Status = `assigned` |
| 10 | **Diagnostics** (beide Apps) | Env = staging, Realtime = connected, kein Error |

**Ergebnis:** Assignment mit Status `active` existiert in `assignments`-Tabelle.

---

## Diagnostics-Checklist (nach jedem Flow)

In beiden Apps unter Tab "Diagnostics" prüfen:

- [ ] **Env** = `staging`
- [ ] **Supabase URL** = maskiert, korrekt (staging-URL)
- [ ] **Realtime** = `connected`
- [ ] **Last Error** = "Kein Fehler aufgetreten"
- [ ] **Feature Flags** = Realtime ON, Contracts ON, Notifications OFF, Diagnostics ON

---

## DevTools (für Debugging)

Falls Probleme auftreten, in der App-Console (Metro):

```typescript
// In der App verfügbar über:
import { logCurrentUser, dumpSubscriptions, pingEdgeHealth, getEnvInfo } from './src/services/devTools';

// Aktueller User
logCurrentUser(userId, 'worker');  // → Console + Logger

// Aktive Subscriptions
dumpSubscriptions();  // → ['channel-user-xxx', ...]

// Edge Function erreichbar?
await pingEdgeHealth();  // → { ok: true, latencyMs: 142 }

// Env-Info
getEnvInfo();  // → { env: 'staging', supabaseUrl: 'https://st...ing.co', realtimeStatus: 'connected' }
```

---

## Fehlersuche

| Symptom | Prüfung |
|---------|---------|
| Realtime = `disconnected` | Supabase Realtime aktiviert? RLS-Policies für realtime? |
| Edge Function 500 | `eas secret:list` prüfen, Edge Function Logs in Supabase Dashboard |
| "Missing Supabase config" | `.env.staging` korrekt? `pnpm smoke:e2e:prep` ausführen |
| Job nicht im Feed | RLS auf `jobs` Tabelle prüfen — Worker braucht SELECT auf published Jobs |
| Offer kommt nicht an | Realtime-Subscription auf `offers` prüfen, Filter = user_id |

---

## Abschluss

Nach erfolgreichem Durchlauf aller 3 Flows:

```bash
# Code-Check
pnpm release:check
# → ✅ Release-Ready

# Optional: Staging Build erstellen
pnpm build:worker:ios:staging
pnpm build:employer:ios:staging
```
