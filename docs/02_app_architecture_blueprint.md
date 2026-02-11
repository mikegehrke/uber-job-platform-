# App Architecture Blueprint v1.0

**Rolle:** Principal Mobile Product Architect  
**Scope:** Worker App + Employer App  
**Niveau:** Uber-equivalent, produktionsfähig  
**Datum:** 2026-02-11  

---

## 1) GLOBAL DOMAIN & FLOWS

### 1.1 Primäre Entities

| Entity | Owner | Lifecycle |
|--------|-------|-----------|
| Profile | System (via auth.users) | created on signup, persists |
| Job | Employer | draft → published → assigned → in_progress → completed / cancelled |
| Application | Worker | applied → accepted / rejected / withdrawn |
| Assignment | Employer creates, Worker acts | offered → accepted → in_progress → completed / cancelled |
| Contract | Backend (service_role) | draft → signed → active → archived / void |

### 1.2 Entity-Beziehungen

```
Profile(employer) --1:N--> Job
Profile(worker) --1:N--> Application
Job --1:N--> Application
Job --1:1--> Assignment (enforced by unique constraint)
Assignment --1:1--> Contract (enforced by unique job_id+worker_id)
```

### 1.3 Statuswechsel-Berechtigungen

| Transition | Auslöser | Edge Function |
|-----------|----------|---------------|
| Job: draft → published | Employer | jobs/publish |
| Job: published → assigned | Backend (side effect of assignment accept) | assignments/accept |
| Job: assigned → in_progress | Backend (side effect of assignment start) | assignments/start |
| Job: in_progress → completed | Backend (side effect of assignment complete) | assignments/complete |
| Job: * → cancelled | Employer | (noch nicht implementiert, Regel steht) |
| Application: → applied | Worker | applications/apply |
| Application: applied → withdrawn | Worker | (geplant) |
| Application: applied → rejected | Employer | (geplant) |
| Application: applied → accepted | Employer | (geplant) |
| Assignment: → offered | Employer | assignments/offer |
| Assignment: offered → accepted | Worker | assignments/accept |
| Assignment: accepted → in_progress | Employer | assignments/start |
| Assignment: in_progress → completed | Employer | assignments/complete |
| Assignment: * → cancelled | Employer oder Worker | (geplant) |
| Contract: → draft | Backend (service_role) | contracts/create |
| Contract: draft → signed | Worker oder Employer | contracts/sign |
| Contract: signed → active | Backend (service_role) | contracts/activate |
| Contract: active → archived | Backend (service_role) | contracts/archive |
| Contract: * → void | Backend (service_role) | (geplant) |

### 1.4 Invarianten (unverhandelbar)

- Ein Job hat maximal ein aktives Assignment (DB unique constraint)
- Ein Worker kann sich nur einmal pro Job bewerben (DB unique constraint)
- Ein Contract existiert nur mit gültigem Assignment
- Statusübergänge sind irreversibel (kein Zurück)
- Clients führen keine direkten DB-Writes aus

---

## 2) STATE MACHINES (GLOBAL)

### 2.1 Worker App – Globale App-Zustände

| Zustand | Einstiegskriterium | UI-Root | Realtime Subscriptions | Exit Events |
|---------|--------------------|---------|----------------------|-------------|
| `unauthenticated` | Kein gültiges Token | Auth Gate | keine | Login success → `idle` |
| `idle` | Authentifiziert, kein aktives Assignment | Tab Navigator (Feed, Applications, Profile) | `jobs:public`, `assignments:worker:{id}` | Assignment offered → `offer_pending` |
| `offer_pending` | Assignment mit status=offered existiert | Modal: Offer Detail (blocking) | `assignments:worker:{id}` | Accept → `contract_pending`, Decline → `idle` |
| `contract_pending` | Contract mit status=draft existiert für Worker | Modal: Contract Signer (blocking) | `contracts:{contractId}` | Sign → `contract_awaiting_counter`, Contract void → `idle` |
| `contract_awaiting_counter` | Worker hat signed, Employer noch nicht | Waiting Screen (non-blocking) | `contracts:{contractId}` | Both signed → `assigned`, void → `idle` |
| `assigned` | Assignment accepted, Contract signed | Assignment Detail (prominent) | `assignments:worker:{id}`, `contracts:{contractId}` | Start → `working` |
| `working` | Assignment in_progress | Active Work Screen | `assignments:worker:{id}` | Complete → `completed` |
| `completed` | Assignment completed | Completion Summary | keine neuen | Dismiss → `idle` |
| `suspended` | Account gesperrt oder Fehler | Error Screen (blocking) | keine | Resolve → `idle` |

**Transition-Regeln:**
- `offer_pending` und `contract_pending` sind **blocking**: kein Tab-Navigation möglich
- `idle` ist der Default-Rückfallzustand
- Bei App-Start: Session Restore → prüfe aktives Assignment/Contract → setze korrekten Zustand
- Mehrere Offers gleichzeitig: Queue-Darstellung, ältestes zuerst

### 2.2 Employer App – Globale App-Zustände

| Zustand | Einstiegskriterium | UI-Root | Realtime Subscriptions | Exit Events |
|---------|--------------------|---------|----------------------|-------------|
| `unauthenticated` | Kein gültiges Token | Auth Gate | keine | Login success → `idle` |
| `idle` | Authentifiziert, kein aktiver Workflow | Tab Navigator (Jobs, Active, Profile) | `jobs:employer:{id}` | Create job → `drafting` |
| `drafting` | Job mit status=draft existiert | Job Editor | keine | Publish → `published` |
| `published` | Job published, wartet auf Bewerbungen | Job Detail + Applicant List | `applications:job:{jobId}` | Offer sent → `offer_sent` |
| `offer_sent` | Assignment offered, wartet auf Worker | Waiting State | `assignments:employer:{id}` | Worker accepts → `contract_pending` |
| `contract_pending` | Contract draft, wartet auf Signatures | Contract Status | `contracts:{contractId}` | Both signed → `monitoring` |
| `monitoring` | Assignment accepted/in_progress | Active Assignment Monitor | `assignments:employer:{id}` | Start → `work_active` |
| `work_active` | Assignment in_progress | Work Monitor + Complete Button | `assignments:employer:{id}` | Complete → `completing` |
| `completing` | Assignment completed, Contract archiving | Completion Summary | `contracts:{contractId}` | Archive done → `idle` |
| `suspended` | Fehler/Sperre | Error Screen | keine | Resolve → `idle` |

**Transition-Regeln:**
- Employer kann mehrere Jobs gleichzeitig haben (multi-job management)
- Jeder Job hat seinen eigenen Sub-State (draft/published/assigned/in_progress/completed)
- Tab "Active" zeigt alle nicht-idle Jobs
- `contract_pending` ist **nicht blocking** (Employer kann andere Jobs managen)

---

## 3) NAVIGATION BLUEPRINTS (Uber-Style)

### 3.1 Worker App – Navigation Map

```
ROOT NAVIGATOR (State-driven)
│
├── [unauthenticated] → AUTH STACK
│   ├── LoginScreen
│   └── SessionRestoreScreen (splash with logic)
│
├── [idle / assigned / working / completed] → TAB NAVIGATOR
│   ├── Tab: Jobs
│   │   └── JOBS STACK
│   │       ├── JobFeedScreen (default)
│   │       └── JobDetailScreen
│   │
│   ├── Tab: Activity
│   │   └── ACTIVITY STACK
│   │       ├── MyApplicationsScreen (default)
│   │       ├── ApplicationDetailScreen
│   │       ├── ActiveAssignmentScreen
│   │       └── CompletionSummaryScreen
│   │
│   └── Tab: Profile
│       └── PROFILE STACK
│           ├── ProfileScreen (default)
│           ├── SettingsScreen
│           └── DiagnosticsScreen
│
├── [offer_pending] → MODAL (blocking, no dismiss)
│   └── OfferDetailScreen
│
├── [contract_pending] → MODAL (blocking, no dismiss)
│   └── ContractSignerScreen
│
└── [contract_awaiting_counter] → MODAL (dismissable, returns to tabs)
    └── ContractWaitingScreen
```

**Regeln:**
- Auth Stack replaced Root bei unauthenticated (kein Back möglich)
- Blocking Modals: kein Swipe-Dismiss, kein Tab-Wechsel
- Tab Badge auf Activity: Anzahl offener Applications + Assignments
- Deep Links: `worker://job/{id}`, `worker://assignment/{id}`, `worker://contract/{id}`
- State-locked Screens: ActiveAssignmentScreen nur sichtbar wenn Assignment exists

### 3.2 Employer App – Navigation Map

```
ROOT NAVIGATOR (State-driven)
│
├── [unauthenticated] → AUTH STACK
│   ├── LoginScreen
│   └── SessionRestoreScreen
│
├── [idle / any active state] → TAB NAVIGATOR
│   ├── Tab: Jobs
│   │   └── JOBS STACK
│   │       ├── MyJobsListScreen (default)
│   │       ├── JobCreateScreen
│   │       ├── JobEditScreen
│   │       ├── JobPublishPreflight
│   │       └── JobDetailScreen
│   │
│   ├── Tab: Active
│   │   └── ACTIVE STACK
│   │       ├── ActiveJobsListScreen (default)
│   │       ├── ApplicantListScreen
│   │       ├── ApplicantDetailScreen
│   │       ├── AssignmentMonitorScreen
│   │       └── CompletionFlowScreen
│   │
│   └── Tab: Profile
│       └── PROFILE STACK
│           ├── ProfileScreen (default)
│           ├── SettingsScreen
│           └── DiagnosticsScreen
│
├── [contract lifecycle] → MODAL (non-blocking)
│   └── ContractLifecycleScreen
│
└── [offer confirmation] → MODAL (blocking until confirmed)
    └── OfferConfirmationScreen
```

**Regeln:**
- Employer hat KEIN blocking Modal für Contracts (kann parallel arbeiten)
- Offer Confirmation ist kurz blocking (Bestätigung), danach zurück zu Tabs
- Tab Badge auf Active: Anzahl Jobs mit pending actions
- Deep Links: `employer://job/{id}`, `employer://applicant/{id}`, `employer://contract/{id}`
- MyJobsListScreen zeigt Jobs grouped by status (draft | published | active | completed)

---

## 4) SCREEN CATALOG

### 4.1 Worker App Screens

---

#### W01: LoginScreen
- **Responsibility:** Authentifizierung des Workers
- **Reads:** keine (Initialer State)
- **Writes:** `supabase.auth.signInWithPassword()` / `signInWithOtp()`
- **Realtime:** keine
- **Error/Retry:** Invalid credentials → inline Fehler. Network error → Retry Button. Rate limit (429) → Cooldown-Timer anzeigen
- **Analytics:** `auth_attempt`, `auth_success`, `auth_failure`

---

#### W02: SessionRestoreScreen
- **Responsibility:** Prüft gespeichertes Token, stellt Session wieder her, ermittelt globalen App-Zustand
- **Reads:** Secure Storage (Token), dann `/profiles`, aktive Assignments, aktive Contracts
- **Writes:** keine
- **Realtime:** keine (noch nicht subscribed)
- **Error/Retry:** Token invalid → redirect LoginScreen. Network error → Retry mit Backoff (3 Versuche, dann Login)
- **Analytics:** `session_restore_attempt`, `session_restore_success`, `session_restore_expired`

---

#### W03: JobFeedScreen
- **Responsibility:** Zeigt alle published Jobs als scrollbare Liste, Echtzeit-Updates
- **Reads:** `jobs` WHERE status='published', sortiert nach created_at DESC, paginated (20 pro Page)
- **Writes:** keine
- **Realtime:** Channel `jobs:public` → INSERT (neuer Job oben einfügen), UPDATE (Status-Change → Job entfernen wenn nicht mehr published)
- **Error/Retry:** Initialer Load failed → Error State mit Retry. Realtime disconnect → Reconnect + Full Resync
- **Analytics:** `job_feed_view`, `job_feed_scroll_depth`, `job_feed_refresh`

---

#### W04: JobDetailScreen
- **Responsibility:** Zeigt vollständige Job-Details, ermöglicht Bewerbung
- **Reads:** `jobs` WHERE id={jobId}, eigene Application falls vorhanden
- **Writes:** keine (Apply ist separater Flow)
- **Realtime:** Channel `jobs:public` für diesen Job → UPDATE (Status-Change → UI updaten, z.B. "nicht mehr verfügbar")
- **Error/Retry:** Job nicht gefunden → "Nicht mehr verfügbar" Screen. Network error → Cached Version + Retry
- **Analytics:** `job_detail_view`, `job_detail_time_spent`

---

#### W05: ApplyFlowScreen
- **Responsibility:** Bewerbung absenden mit Bestätigung, idempotent
- **Reads:** Job-Details (passed from previous screen), eigene Profile-Daten
- **Writes:** `POST applications/apply` mit `{ jobId }`
- **Realtime:** keine (synchroner Call)
- **Error/Retry:** 409 (bereits beworben) → "Du hast dich bereits beworben" + redirect. Network error → Retry Button (idempotent durch DB unique constraint). 403 → "Nur Worker können sich bewerben"
- **Analytics:** `apply_initiated`, `apply_confirmed`, `apply_success`, `apply_error`

---

#### W06: MyApplicationsScreen
- **Responsibility:** Liste aller eigenen Bewerbungen mit aktuellem Status
- **Reads:** `applications` WHERE worker_id=me, JOIN jobs (title, status)
- **Writes:** keine
- **Realtime:** Channel `assignments:worker:{id}` → neues Assignment = Bewerbung wurde akzeptiert
- **Error/Retry:** Load failed → Error + Retry. Stale data → Pull-to-Refresh + Resync
- **Analytics:** `applications_list_view`, `applications_list_count`

---

#### W07: ApplicationDetailScreen
- **Responsibility:** Details einer einzelnen Bewerbung
- **Reads:** `applications` WHERE id={appId}, zugehöriger Job
- **Writes:** (geplant: Withdraw)
- **Realtime:** Status-Updates für diese Application
- **Error/Retry:** Not found → "Bewerbung nicht gefunden". Network → Retry
- **Analytics:** `application_detail_view`

---

#### W08: OfferDetailScreen (BLOCKING MODAL)
- **Responsibility:** Zeigt Assignment-Angebot, Worker muss Accept/Decline
- **Reads:** `assignments` WHERE worker_id=me AND status='offered', zugehöriger Job
- **Writes:** `POST assignments/accept` mit `{ assignmentId }`
- **Realtime:** Channel `assignments:worker:{id}` → Offer cancelled → dismiss + zurück zu idle
- **Error/Retry:** Accept failed → Retry Button (idempotent). Offer expired/cancelled → auto-dismiss mit Info-Toast
- **Analytics:** `offer_viewed`, `offer_accepted`, `offer_declined`, `offer_response_time`

---

#### W09: ContractSignerScreen (BLOCKING MODAL)
- **Responsibility:** Zeigt Vertrag, Worker muss signieren
- **Reads:** `contracts` WHERE worker_id=me AND status='draft'
- **Writes:** `POST contracts/sign` mit `{ contractId }`
- **Realtime:** Channel `contracts:{contractId}` → void → dismiss + Info
- **Error/Retry:** Sign failed → Retry. Contract void → auto-dismiss. Network → Retry mit Hinweis "Vertrag nicht signiert"
- **Analytics:** `contract_viewed`, `contract_signed`, `contract_sign_time`, `contract_voided`

---

#### W10: ContractWaitingScreen (DISMISSABLE MODAL)
- **Responsibility:** Wartet auf Gegenzeichnung des Employers
- **Reads:** `contracts` WHERE id={contractId}, status
- **Writes:** keine
- **Realtime:** Channel `contracts:{contractId}` → status=signed (beide) → auto-navigate zu assigned State
- **Error/Retry:** Void → auto-dismiss + Info-Toast
- **Analytics:** `contract_waiting_view`, `contract_waiting_duration`

---

#### W11: ActiveAssignmentScreen
- **Responsibility:** Zeigt aktives Assignment (Timeline: accepted → in_progress → completed)
- **Reads:** `assignments` WHERE worker_id=me AND status IN ('accepted','in_progress'), zugehöriger Job, zugehöriger Contract
- **Writes:** keine (Employer startet/beendet)
- **Realtime:** Channel `assignments:worker:{id}` → Status-Updates live (started_at, status changes)
- **Error/Retry:** Load failed → Retry. Disconnect → Reconnect + Resync
- **Analytics:** `assignment_active_view`, `assignment_status_change`

---

#### W12: CompletionSummaryScreen
- **Responsibility:** Zeigt Zusammenfassung nach Abschluss
- **Reads:** `assignments` WHERE status='completed', zugehöriger Job, Contract
- **Writes:** keine
- **Realtime:** Channel `contracts:{contractId}` → archived
- **Error/Retry:** Load failed → Retry
- **Analytics:** `completion_viewed`, `completion_dismissed`

---

#### W13: ProfileScreen
- **Responsibility:** Zeigt eigenes Profil
- **Reads:** `profiles` WHERE id=me
- **Writes:** `profiles` UPDATE (display_name etc. via Edge Function geplant)
- **Realtime:** keine
- **Error/Retry:** Load failed → Retry
- **Analytics:** `profile_viewed`, `profile_edited`

---

#### W14: SettingsScreen
- **Responsibility:** App-Einstellungen, Notification Preferences
- **Reads:** Lokale Settings + Profile-Daten
- **Writes:** Lokale Storage + (geplant: Notification Preferences Edge Function)
- **Realtime:** keine
- **Error/Retry:** Save failed → Retry
- **Analytics:** `settings_viewed`, `settings_changed`

---

#### W15: DiagnosticsScreen
- **Responsibility:** Zeigt Client-Zustand für Debugging (Connection, Subscriptions, Cache, Errors)
- **Reads:** Interner App-State: Realtime connection status, aktive Subscriptions, letzter Sync Timestamp, Error Log (letzte 50), App Version, Auth State
- **Writes:** keine
- **Realtime:** Live-Anzeige des Connection-Status
- **Error/Retry:** keine (immer verfügbar)
- **Analytics:** `diagnostics_viewed`

---

### 4.2 Employer App Screens

---

#### E01: LoginScreen
- **Responsibility:** Authentifizierung des Employers
- **Reads:** keine
- **Writes:** `supabase.auth.signInWithPassword()` / `signInWithOtp()`
- **Realtime:** keine
- **Error/Retry:** Identisch zu W01
- **Analytics:** `auth_attempt`, `auth_success`, `auth_failure`

---

#### E02: SessionRestoreScreen
- **Responsibility:** Session wiederherstellen, Zustand ermitteln
- **Reads:** Secure Storage, Profile, eigene Jobs mit Status, aktive Assignments, aktive Contracts
- **Writes:** keine
- **Realtime:** keine
- **Error/Retry:** Identisch zu W02
- **Analytics:** `session_restore_attempt`, `session_restore_success`

---

#### E03: MyJobsListScreen
- **Responsibility:** Alle eigenen Jobs gruppiert nach Status
- **Reads:** `jobs` WHERE employer_id=me, gruppiert: draft | published | assigned | in_progress | completed
- **Writes:** keine
- **Realtime:** Channel `jobs:employer:{id}` → Status-Updates live
- **Error/Retry:** Load failed → Retry. Stale → Pull-to-Refresh
- **Analytics:** `jobs_list_view`, `jobs_list_count_by_status`

---

#### E04: JobCreateScreen
- **Responsibility:** Neuen Job als Draft anlegen
- **Reads:** keine (leeres Formular)
- **Writes:** `POST jobs/create` mit `{ title, description, location, hourlyRate }`
- **Realtime:** keine
- **Error/Retry:** Validation errors → Inline-Fehler. Network → Retry (idempotent durch draft Status). 403 → "Nur Employer können Jobs erstellen"
- **Analytics:** `job_create_started`, `job_create_success`, `job_create_error`

---

#### E05: JobEditScreen
- **Responsibility:** Draft-Job bearbeiten
- **Reads:** `jobs` WHERE id={jobId} AND status='draft'
- **Writes:** `UPDATE jobs` (via geplante Edge Function)
- **Realtime:** keine (nur eigener Draft)
- **Error/Retry:** Job nicht mehr draft → "Job kann nicht mehr bearbeitet werden". Network → Retry
- **Analytics:** `job_edit_view`, `job_edit_saved`

---

#### E06: JobPublishPreflight
- **Responsibility:** Prüfung vor Veröffentlichung (vollständig? Stundensatz ok? Beschreibung ok?)
- **Reads:** Job-Details, Validierungsregeln (clientseitig)
- **Writes:** `POST jobs/publish` mit `{ jobId }`
- **Realtime:** keine
- **Error/Retry:** 409 (falscher Status) → "Job wurde bereits veröffentlicht". Validation failed → inline Fehler. Network → Retry
- **Analytics:** `job_publish_preflight`, `job_publish_success`, `job_publish_validation_failed`

---

#### E07: JobDetailScreen
- **Responsibility:** Vollständige Job-Ansicht (Employer-Perspektive)
- **Reads:** `jobs` WHERE id={jobId}, Application-Count, Assignment-Status
- **Writes:** keine
- **Realtime:** Channel `jobs:employer:{id}` → Updates
- **Error/Retry:** Not found → Error Screen. Network → Retry
- **Analytics:** `job_detail_view`

---

#### E08: ApplicantListScreen
- **Responsibility:** Alle Bewerbungen für einen Job
- **Reads:** `applications` WHERE job_id={jobId}, JOIN profiles (Worker-Info)
- **Writes:** keine
- **Realtime:** Channel für applications des Jobs → neue Bewerbungen live
- **Error/Retry:** Load failed → Retry
- **Analytics:** `applicant_list_view`, `applicant_list_count`

---

#### E09: ApplicantDetailScreen
- **Responsibility:** Worker-Profil + Bewerbungsdetails anzeigen, Assignment anbieten
- **Reads:** `applications` WHERE id={appId}, `profiles` WHERE id=workerId
- **Writes:** `POST assignments/offer` mit `{ jobId, workerId }`
- **Realtime:** keine
- **Error/Retry:** 409 (Job schon assigned) → "Bereits vergeben". Network → Retry (idempotent durch unique constraint)
- **Analytics:** `applicant_detail_view`, `offer_sent`, `offer_error`

---

#### E10: OfferConfirmationScreen (BLOCKING MODAL)
- **Responsibility:** Bestätigung vor Offer-Versand
- **Reads:** Job + Worker Summary (passed)
- **Writes:** `POST assignments/offer`
- **Realtime:** keine
- **Error/Retry:** Failed → Retry. Success → auto-dismiss + navigate to Active
- **Analytics:** `offer_confirm_view`, `offer_confirm_sent`

---

#### E11: AssignmentMonitorScreen
- **Responsibility:** Aktuellen Assignment-Status überwachen
- **Reads:** `assignments` WHERE job_id={jobId}, Worker-Info, Contract-Status
- **Writes:** `POST assignments/start` mit `{ assignmentId }`, `POST assignments/complete` mit `{ assignmentId }`
- **Realtime:** Channel `assignments:employer:{id}` → Status-Updates live
- **Error/Retry:** 409 (falscher Status) → Info-Toast. Network → Retry
- **Analytics:** `assignment_monitor_view`, `assignment_started`, `assignment_completed`

---

#### E12: CompletionFlowScreen
- **Responsibility:** Arbeit abschließen, Bestätigung
- **Reads:** Assignment, Job Summary, Contract Status
- **Writes:** `POST assignments/complete`
- **Realtime:** Channel `contracts:{contractId}` → archived
- **Error/Retry:** 409 → "Noch nicht in_progress". Network → Retry
- **Analytics:** `completion_initiated`, `completion_confirmed`

---

#### E13: ContractLifecycleScreen (NON-BLOCKING MODAL)
- **Responsibility:** Vertrag anzeigen + signieren (Employer-Seite)
- **Reads:** `contracts` WHERE employer_id=me, PDF-URL, Status
- **Writes:** `POST contracts/sign` mit `{ contractId }`
- **Realtime:** Channel `contracts:{contractId}` → Status-Updates
- **Error/Retry:** Sign failed → Retry. Void → Info + dismiss
- **Analytics:** `contract_lifecycle_view`, `contract_signed_employer`

---

#### E14: ProfileScreen
- **Responsibility:** Eigenes Employer-Profil
- **Reads:** `profiles` WHERE id=me
- **Writes:** Profile Update (geplant)
- **Realtime:** keine
- **Error/Retry:** Load failed → Retry
- **Analytics:** `profile_viewed`

---

#### E15: SettingsScreen
- **Responsibility:** Einstellungen, Notifications
- **Reads:** Lokale Settings, Profile
- **Writes:** Lokale Storage
- **Realtime:** keine
- **Error/Retry:** Save failed → Retry
- **Analytics:** `settings_viewed`, `settings_changed`

---

#### E16: DiagnosticsScreen
- **Responsibility:** Client-Debugging (identisch zu W15)
- **Reads:** Interner State, Connection, Subscriptions, Error Log
- **Writes:** keine
- **Realtime:** Live Connection Status
- **Error/Retry:** keine
- **Analytics:** `diagnostics_viewed`

---

## 5) DATA FLOW & REALTIME

### 5.1 Trigger-relevante Tabellenänderungen

| Tabelle | Event | Trigger |
|---------|-------|---------|
| jobs | UPDATE status → published | job_published |
| jobs | UPDATE status → assigned | (side effect, kein eigener Event nötig) |
| jobs | UPDATE status → in_progress | (side effect) |
| jobs | UPDATE status → completed | (side effect) |
| applications | INSERT | application_created |
| assignments | INSERT (status=offered) | assignment_offered |
| assignments | UPDATE status → accepted | assignment_accepted |
| assignments | UPDATE status → in_progress | assignment_started |
| assignments | UPDATE status → completed | assignment_completed |
| contracts | INSERT (status=draft) | contract_created |
| contracts | UPDATE status → signed | contract_signed |
| contracts | UPDATE status → active | contract_activated |
| contracts | UPDATE status → archived | contract_archived |

### 5.2 Channel-Subscriptions pro Rolle

**Worker subscriptions (nach Auth):**

| Channel | Daten | Wann subscriben | Wann unsubscribe |
|---------|-------|-----------------|------------------|
| `jobs:public` (Supabase Realtime: jobs WHERE status='published') | Published Jobs | immer wenn idle | nie (solange auth) |
| `assignments:worker:{userId}` (assignments WHERE worker_id=me) | Assignment Updates | immer wenn auth | logout |
| `contracts:{contractId}` | Contract Updates | wenn Contract existiert | wenn archived/void |

**Employer subscriptions (nach Auth):**

| Channel | Daten | Wann subscriben | Wann unsubscribe |
|---------|-------|-----------------|------------------|
| `jobs:employer:{userId}` (jobs WHERE employer_id=me) | Eigene Jobs | immer wenn auth | logout |
| Applications für eigene Jobs | Bewerbungen | wenn Job published | wenn Job assigned |
| `assignments:employer:{userId}` | Assignment Updates | wenn Assignment existiert | wenn completed |
| `contracts:{contractId}` | Contract Updates | wenn Contract existiert | wenn archived |

### 5.3 Client-Reaktionen auf Statusänderungen

| Event | Worker App Reaktion | Employer App Reaktion |
|-------|--------------------|-----------------------|
| job_published | Neuer Job im Feed (prepend) | Job-Status in Liste updaten |
| application_created | — | Neue Bewerbung in Liste + Badge |
| assignment_offered | BLOCKING Modal: OfferDetailScreen | Waiting State für diesen Job |
| assignment_accepted | Navigate → Contract (wenn vorhanden) | Status Update in Monitor |
| assignment_started | ActiveAssignment: Status → "in_progress" | Monitor: Start-Time anzeigen |
| assignment_completed | CompletionSummary anzeigen | CompletionFlow starten |
| contract_created | BLOCKING Modal: ContractSigner | ContractLifecycle anzeigen |
| contract_signed | Wenn beide: navigate → assigned | Wenn beide: Monitor aktiv |
| contract_activated | Info-Update im ActiveAssignment | Info-Update im Monitor |
| contract_archived | Info in CompletionSummary | abgeschlossen |

### 5.4 Resync-Strategie

**Cold Start (App öffnen):**
1. Token aus Secure Storage laden
2. `supabase.auth.getSession()` → Session validieren
3. Parallele Queries:
   - `profiles` WHERE id=me → Rolle + Display
   - `assignments` WHERE worker_id/employer_id=me AND status NOT IN ('completed','cancelled') → aktive Assignments
   - `contracts` WHERE (worker_id=me OR employer_id=me) AND status NOT IN ('archived','void') → aktive Contracts
4. Globalen App-State setzen basierend auf Ergebnissen
5. Subscriptions starten

**Reconnect (Connection verloren + wiederhergestellt):**
1. Supabase Client reconnected automatisch
2. Nach Reconnect: Full Resync aller subscribed Entities
3. Vergleich mit lokalem State → Diffs anwenden
4. UI updaten (kein Full Reload, nur geänderte Entities)

**Out-of-Order Events:**
- Client speichert `created_at` / `updated_at` für jede Entity
- Event mit älterem Timestamp als lokaler State → ignorieren
- Event mit neuerem Timestamp → anwenden
- Bei Unsicherheit: Refetch der Entity

**Missed Events:**
- Erkennung: Heartbeat-basiert (Supabase Presence oder eigener Timer)
- Wenn >30s ohne Event auf aktivem Channel → Resync
- Resync = Query der Entity + Vergleich + Update

---

## 6) CLIENT ARCHITECTURE

### 6.1 Layer-Architektur

```
┌──────────────────────────────────┐
│         PRESENTATION             │
│  (Screens, Components, Modals)   │
│  Keine Logik. Nur Darstellung.   │
├──────────────────────────────────┤
│         VIEW MODELS              │
│  (Screen-spezifischer State)     │
│  Derived State aus Domain State  │
├──────────────────────────────────┤
│         USE CASES                │
│  (apply, accept, sign, etc.)     │
│  Orchestriert Service-Calls      │
│  Validiert Preconditions         │
├──────────────────────────────────┤
│         STATE                    │
│  (Global App State + Caches)     │
│  Session, Entities, UI-State     │
├──────────────────────────────────┤
│         SERVICES                 │
│  (API Client, Auth, Storage)     │
│  Calls zu Edge Functions         │
├──────────────────────────────────┤
│         REALTIME MODULE          │
│  (Subscriptions, Reconnect)      │
│  Event Dedupe, State Sync        │
├──────────────────────────────────┤
│         PLATFORM                 │
│  (Secure Storage, Network Check) │
│  Device-spezifisch               │
└──────────────────────────────────┘
```

### 6.2 Layer-Regeln

| Layer | Darf zugreifen auf | Darf NICHT zugreifen auf |
|-------|--------------------|--------------------------|
| Presentation | View Models | Services, State, Realtime |
| View Models | State, Use Cases | Services, Realtime, Storage |
| Use Cases | Services, State | Presentation, View Models |
| State | — (wird befüllt) | alles |
| Services | Platform (Network, Storage) | State, Presentation |
| Realtime | State (schreibt Events) | Presentation, Services |

### 6.3 Daten-Contracts

**DTO (Data Transfer Object):** Exakt was die Edge Function zurückgibt (snake_case, DB-Format)

```
DTO: { id, employer_id, hourly_rate, created_at, ... }
```

**Domain Model:** Transformiert, typisiert, App-ready (camelCase, Enums)

```
Domain: { id, employerId, hourlyRate, createdAt, status: JobStatus.PUBLISHED, ... }
```

**Transformation:** Einmalig im Service-Layer. Danach nur noch Domain-Modelle.

**Mapping-Regeln:**
- snake_case → camelCase
- String-Status → Enum-Wert
- Timestamps → ISO String (kein Date-Objekt für Serialisierbarkeit)
- Nullable Felder → explizit `null` (kein `undefined`)

### 6.4 Idempotency Strategy (Client-Side)

| Aktion | Schutz | Mechanismus |
|--------|--------|-------------|
| Apply | DB unique constraint (job_id + worker_id) | Button disabled nach Klick. 409 → "Bereits beworben" |
| Accept Offer | Status-Check vor Call | Optimistic UI disable. 409 → Resync |
| Sign Contract | Status-Check vor Call | Loading State. 409 → Resync |
| Create Job | Kein natürlicher Key | Request-ID Header. Dedup im Service-Layer (10s Fenster) |
| Publish Job | Status-Check | Optimistic disable. 409 → Resync |

**Client-Regel:** Nach jedem Write: 500ms Cooldown auf denselben Button. Kein Double-Tap möglich.

### 6.5 Logging Strategy

**Structured Logs:**
- Format: `{ timestamp, level, component, action, correlationId, data }`
- Levels: `debug`, `info`, `warn`, `error`
- Component: Layer-Name (presentation, usecase, service, realtime)
- Correlation ID: Pro User-Action generiert, durch alle Layer durchgereicht

**Speicherung:**
- Lokaler Ring-Buffer: letzte 200 Log-Einträge
- Crash-Logs: Persist in Secure Storage (letzte 50)
- Diagnostics Screen zeigt Ring-Buffer

**Regeln:**
- Keine PII in Logs (kein Name, keine Email)
- Entity-IDs erlaubt
- Error-Logs enthalten: HTTP Status, Edge Function Name, Correlation ID
- Realtime-Events werden geloggt: Channel, Event-Type, Entity-ID (kein Payload)

---

## 7) DESIGN SYSTEM RULES

### 7.1 Spacing Scale

| Token | Wert |
|-------|------|
| `space-xxs` | 2px |
| `space-xs` | 4px |
| `space-sm` | 8px |
| `space-md` | 12px |
| `space-lg` | 16px |
| `space-xl` | 24px |
| `space-2xl` | 32px |
| `space-3xl` | 48px |
| `space-4xl` | 64px |

**Regel:** Nur diese Werte verwenden. Keine Zwischenwerte. Keine magic numbers.

### 7.2 Typography Hierarchy

| Role | Verwendung |
|------|------------|
| `display` | Hero-Zahlen (z.B. Stundenlohn groß) |
| `title` | Screen-Titel |
| `heading` | Section-Überschriften |
| `subheading` | Card-Titel, List-Header |
| `body` | Fließtext, Beschreibungen |
| `caption` | Sekundärtext, Timestamps |
| `label` | Button-Text, Tab-Labels |
| `mono` | Codes, Hashes, IDs |

**Regeln:**
- Maximal 2 Font-Families (Regular + Bold/Semibold)
- Dynamic Type Support (Accessibility)
- Kein manuelles fontSize in Screens

### 7.3 Color Roles (Semantic Tokens)

| Token | Semantik |
|-------|----------|
| `background` | App-Hintergrund |
| `surface` | Card/Container-Hintergrund |
| `surfaceElevated` | Modal/Sheet-Hintergrund |
| `textPrimary` | Haupttext |
| `textSecondary` | Sekundärtext |
| `textTertiary` | Placeholder, disabled |
| `accent` | Primäre Interaktionsfarbe |
| `accentPressed` | Accent im pressed State |
| `danger` | Fehler, destructive Actions |
| `success` | Erfolg, positive Status |
| `warning` | Hinweise, pending Status |
| `border` | Trennlinien |
| `borderFocused` | Input-Focus |
| `overlay` | Modal-Overlay |

**Regeln:**
- Keine Hex/RGB-Werte in Screens
- Dark Mode: gleiche Token, andere Werte
- Kontrast-Ratio: mindestens 4.5:1 für Text (WCAG AA)

### 7.4 Component Primitives

| Primitive | Eigenschaften |
|-----------|---------------|
| `Button` | variant (primary, secondary, danger, ghost), size (sm, md, lg), disabled, loading |
| `Input` | type (text, number, password), error state, disabled, label, helper text |
| `Card` | elevation (flat, raised), pressable (boolean), padding (compact, default) |
| `ListRow` | leading (icon/avatar), title, subtitle, trailing (badge/chevron/action), pressable |
| `Badge` | variant (info, success, warning, danger), size (sm, md) |
| `Toast` | variant (info, success, warning, error), duration, dismissable |
| `Modal` | blocking (boolean), dismissable (boolean), title |
| `BottomSheet` | snap points, dismissable, title |
| `Skeleton` | Placeholder für Loading-States (gleiche Dimension wie Content) |
| `EmptyState` | Icon, Title, Description, Action Button |
| `ErrorState` | Icon, Title, Description, Retry Button |

### 7.5 State Visualization Rules

| State | Darstellung |
|-------|-------------|
| `loading` (initial) | Skeleton-Placeholder (keine Spinner für Content) |
| `loading` (action) | Button-Loading-State (Spinner in Button) |
| `empty` | EmptyState Component (Icon + Text + optional Action) |
| `error` | ErrorState Component (Icon + Text + Retry) |
| `offline` | Banner oben: "Keine Verbindung" (persistent, nicht dismissable) |
| `blocked` | Full-Screen Modal, keine Interaktion möglich |
| `stale` | Subtle Indicator (z.B. Timestamp "Aktualisiert vor 5min") |

**Regeln:**
- Kein nackter Spinner (immer mit Kontext: "Lade Jobs...")
- Loading → Content Transition: kein Layout-Shift (Skeleton = gleiche Maße)
- Error immer mit Retry-Möglichkeit
- Offline-Banner verschwindet automatisch bei Reconnect

### 7.6 Accessibility Rules

| Regel | Anforderung |
|-------|-------------|
| Tap Target | Mindestens 44x44pt |
| Contrast | 4.5:1 für normalen Text, 3:1 für großen Text |
| Dynamic Type | Alle Texte skalierbar (keine festen px) |
| Screen Reader | Alle interaktiven Elemente haben Labels |
| Focus Order | Logische Tab-Reihenfolge (top-to-bottom, left-to-right) |
| Motion | `prefers-reduced-motion` respektieren |
| Farbe | Information nie nur durch Farbe vermitteln (immer +Icon oder +Text) |

---

## 8) SECURITY & PRIVACY IM CLIENT

### 8.1 Daten, die NIE lokal gespeichert werden

| Daten | Grund |
|-------|-------|
| Contract PDF-Inhalt | Rechtlich sensibel, nur on-demand laden |
| Contract Hash | Manipulationsgefahr |
| Andere User Profile (Name, etc.) | DSGVO / Minimierung |
| Audit-Log Daten | Admin-only |
| Service-Role Keys | Dürfen nie im Client existieren |
| Andere Worker/Employer IDs | Nur eigene ID lokal |

### 8.2 Token Handling

| Aspekt | Regel |
|--------|-------|
| Storage | Secure Storage (Keychain/Keystore), nie AsyncStorage |
| Refresh | Supabase Auto-Refresh. Bei Fehler: Logout |
| Invalidation | Bei Logout: Token löschen + alle Subscriptions beenden + State clearen |
| Multi-Device | Server entscheidet (Supabase Session Management) |

### 8.3 PII-Minimierung

- Client cached nur: eigene Profile-ID, eigene Rolle, Display-Name
- Job-Daten: cached für Feed-Performance, gelöscht bei Logout
- Application/Assignment/Contract-IDs: cached, keine personenbezogenen Daten anderer User
- Bei Logout: kompletter State-Wipe (kein "Remember me" für sensible Daten)

### 8.4 Screenshot/Clipboard Policy

| Screen | Screenshot erlaubt | Clipboard erlaubt |
|--------|-------------------|-------------------|
| Job Feed | ja | ja |
| Job Detail | ja | ja |
| Contract Signer | nein (FLAG_SECURE / preventCapture) | nein |
| Contract Viewer | nein | nein |
| Diagnostics | ja | ja (für Support) |
| alle anderen | ja | ja |

### 8.5 Rate-Limit UX (429 Response)

| Verhalten | UI-Reaktion |
|-----------|-------------|
| 429 auf Auth | Cooldown-Timer anzeigen: "Versuche es in X Sekunden erneut" |
| 429 auf Apply | Info-Toast: "Zu viele Anfragen. Bitte warten." + Button disabled für 30s |
| 429 auf allgemein | Banner: "Zu viele Anfragen" + exponential Backoff (automatisch) |
| Retry-After Header vorhanden | Header-Wert verwenden für Timer |

---

## 9) DEFINITION OF DONE – CHECKLISTE

### 9.1 Pro Screen

- [ ] Responsibility klar definiert (1 Satz)
- [ ] Reads: Datenquellen identifiziert und getestet
- [ ] Writes: Edge Function Calls identifiziert, Error Handling definiert
- [ ] Realtime: Channels subscribed, Events verarbeitet, Disconnect handled
- [ ] Loading State: Skeleton oder Spinner definiert
- [ ] Empty State: Darstellung definiert
- [ ] Error State: Darstellung + Retry definiert
- [ ] Offline State: Verhalten definiert (cached data oder blocking)
- [ ] Analytics: Events definiert und eingebaut
- [ ] Accessibility: Tap targets, labels, contrast geprüft
- [ ] Security: PII-Check, keine sensiblen Daten gecached
- [ ] Idempotency: Doppel-Klick-Schutz, Retry-Sicherheit verifiziert

### 9.2 Pro Flow (Multi-Screen)

- [ ] Happy Path: komplett durchgetestet
- [ ] Error Path: alle bekannten Fehler abgefangen
- [ ] Offline Path: Verhalten bei Verbindungsverlust definiert
- [ ] Interrupt Path: Was passiert bei App-Kill während Flow
- [ ] Resume Path: Was passiert bei App-Restart während offenem Flow
- [ ] Concurrent Path: Was passiert bei gleichzeitiger Aktion eines anderen Users

### 9.3 Realtime

- [ ] Subscription startet nach Auth
- [ ] Subscription stoppt bei Logout
- [ ] Reconnect führt zu Resync
- [ ] Out-of-order Events werden korrekt behandelt
- [ ] Missed Events werden erkannt und resync'd
- [ ] Duplicate Events werden ignoriert (Dedupe)
- [ ] Connection Status ist sichtbar für User (Offline-Banner)

### 9.4 Offline/Retry

- [ ] Netzwerkstatus wird überwacht
- [ ] Offline-Banner wird angezeigt
- [ ] Lese-Operationen fallen auf Cache zurück (wenn vorhanden)
- [ ] Schreib-Operationen werden geblockt mit Hinweis (kein Silent Fail)
- [ ] Bei Reconnect: automatischer Resync
- [ ] Retry-Logik: max 3 Versuche, exponential Backoff, dann Error State

### 9.5 Analytics

- [ ] Screen Views werden getrackt
- [ ] User Actions werden getrackt (Apply, Accept, Sign, etc.)
- [ ] Errors werden getrackt (mit Correlation ID)
- [ ] Timing wird getrackt (Response Times, Time-to-Action)
- [ ] Keine PII in Analytics Events

### 9.6 Security

- [ ] Tokens in Secure Storage
- [ ] Kein PII im lokalen Cache
- [ ] Contract-Screens: Screenshot Prevention aktiv
- [ ] Logout löscht allen lokalen State
- [ ] 429 wird dem User erklärt (kein Silent Retry ohne Feedback)
- [ ] Kein Service-Role Key im Client-Bundle
