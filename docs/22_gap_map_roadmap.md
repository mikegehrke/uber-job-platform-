# 22 – Gap Map, Feature Inventory & Execution Roadmap

> Step 26 — Vollständige Bestandsaufnahme, Lückenanalyse, Phasenplan

---

## 1. Full Capability Map (IST vs. SOLL)

### Identity & Trust

| Feature | Status | Gap | Backend Ready | App Ready | Notes |
|---|---|---|---|---|---|
| Email/Password Login | ✅ Done | — | ✅ | ✅ | Supabase Auth + SecureStore |
| User Registration (Sign-Up) | ❌ Missing | Kein Sign-Up Screen | ✅ (Supabase Auth) | ❌ | Nur Login implementiert, Registration fehlt komplett |
| Session Restore | ✅ Done | — | ✅ | ✅ | SecureStore → Token → Session |
| Profile (View) | ✅ Done | — | ✅ | ✅ | Store + Display |
| Profile Edit | ❌ Missing | Profil nicht editierbar | ✅ (RLS allows) | ❌ | Kein Edit-Screen |
| Role Guard (Worker/Employer) | ✅ Done | — | ✅ (RLS) | ✅ (State Machine) | |
| Email Verification | ❌ Missing | Keine E-Mail-Verifizierung | ⚠️ (Supabase kann) | ❌ | Standard bei Arbeitsvermittlung |
| Phone Verification | ❌ Missing | Keine SMS-Verifizierung | ❌ | ❌ | Uber-Level: SMS OTP nötig |
| ID Verification (KYC) | ❌ Missing | Kein Identity Check | ❌ | ❌ | Phase 3+ |
| Social Login (Google/Apple) | ❌ Missing | Kein OAuth | ⚠️ (Supabase kann) | ❌ | Apple könnte SIWA verlangen |
| Password Reset | ❌ Missing | Kein Forgot-Password Flow | ✅ (Supabase kann) | ❌ | Store-Pflicht |
| Account Deletion | ✅ Done | — | ⚠️ (nur E-Mail) | ✅ | Compliance-Screen vorhanden |
| Account Suspension | ✅ Done | — | ✅ | ✅ | Suspended Screen + Phase |

### User Lifecycle

| Feature | Status | Gap | Backend Ready | App Ready | Notes |
|---|---|---|---|---|---|
| Onboarding Flow | ❌ Missing | Kein Onboarding | ❌ | ❌ | Uber hat 15+ Onboarding-Screens |
| Worker Profile Completeness | ❌ Missing | Kein Profil-Vollständigkeitscheck | ❌ | ❌ | Skills, Erfahrung, Foto |
| Employer Company Profile | ❌ Missing | Kein Firmen-Profil | ❌ | ❌ | Firmenname, Logo, Beschreibung |
| Settings Screen | ⚠️ Partial | Nur Links zu Legal | — | ⚠️ | Kein Dark Mode Toggle, keine Sprache |
| Logout | ✅ Done | — | ✅ | ✅ | |

### Job Lifecycle

| Feature | Status | Gap | Backend Ready | App Ready | Notes |
|---|---|---|---|---|---|
| Job Create (Employer) | ⚠️ Shell | UI da, Edge Function nicht aufgerufen | ✅ | ❌ Wiring fehlt | `handleSave` ruft keine Edge Function |
| Job Publish (Employer) | ⚠️ Shell | UI da, Edge Function nicht aufgerufen | ✅ | ❌ Wiring fehlt | `handlePublish` noop |
| Job Feed (Worker) | ⚠️ Shell | UI da, `data={[]}` | ✅ | ❌ Fetch fehlt | Kein Supabase Query |
| Job Detail (Worker) | ⚠️ Shell | UI da, kein Daten-Fetch | ✅ | ❌ Fetch fehlt | |
| Job Apply (Worker) | ⚠️ Shell | Button noop | ✅ | ❌ Wiring fehlt | Edge Function existiert |
| Job Search / Filter | ❌ Missing | Keine Suchfunktion | ❌ | ❌ | Uber-Level: Location-based, Filter, Sortierung |
| Job Edit (Employer) | ❌ Missing | Kein Edit nach Erstellung | ❌ | ❌ | |
| Job Cancel / Close | ❌ Missing | Kein Cancel-Mechanismus | ❌ | ❌ | |
| Applicant List (Employer) | ⚠️ Shell | UI da, keine Daten | ✅ | ❌ Fetch fehlt | |
| Applicant Detail (Employer) | ⚠️ Shell | UI da, keine Daten | ✅ | ❌ Fetch fehlt | |

### Contracts & Legal

| Feature | Status | Gap | Backend Ready | App Ready | Notes |
|---|---|---|---|---|---|
| Contract Create | ✅ Done | — | ✅ (Edge Function) | ⚠️ Shell | Button noop |
| Contract Sign | ✅ Done | — | ✅ (Edge Function) | ⚠️ Shell | Button noop |
| Contract Activate | ✅ Done | — | ✅ (Edge Function) | — (automatisch) | |
| Contract Archive | ✅ Done | — | ✅ (Edge Function) | — (automatisch) | |
| Contract PDF | ✅ Done | — | ✅ (pdf-lib) | ❌ Download fehlt | Serverseitige Generierung implementiert |
| Contract Hash (SHA-256) | ✅ Done | — | ✅ | — | Integritätssicherung |
| Contract Templates (DE/EN) | ✅ Done | — | ✅ | — | Template-Rendering |
| AI Contract Text | ⚠️ Stub | `generateContractText()` gibt statischen String zurück | ⚠️ Guardrails da | ❌ | Kein LLM-Provider angebunden |

### Payments & Escrow

| Feature | Status | Gap | Backend Ready | App Ready | Notes |
|---|---|---|---|---|---|
| Payment Processing | ❌ Missing | Keine Integration | ❌ | ❌ | Kein Stripe/PayPal |
| Escrow System | ❌ Missing | Kein Treuhand-System | ❌ | ❌ | Uber-Level Feature |
| Invoice Generation | ❌ Missing | Keine Rechnungserstellung | ❌ | ❌ | |
| Payout to Worker | ❌ Missing | Kein Auszahlungs-Flow | ❌ | ❌ | |
| Payment History | ❌ Missing | Keine Historie | ❌ | ❌ | |
| Pricing Model | ❌ Missing | Kein Plattform-Fee definiert | ❌ | ❌ | Commissionsmodell fehlt |
| hourlyRate Feld | ✅ Done | — | ✅ (DB) | ⚠️ (nur Display) | Wird nur gespeichert, nicht verrechnet |

### Notifications

| Feature | Status | Gap | Backend Ready | App Ready | Notes |
|---|---|---|---|---|---|
| Notification Queue | ✅ Done | — | ✅ (Tabelle + Enqueue) | — | |
| Rate Limiter | ✅ Done | — | ✅ | — | |
| Queue Worker | ⚠️ Grundgerüst | Polling da, `sendExpoPush()` leer | ⚠️ | ❌ | |
| Expo Push SDK | ❌ Missing | Keine Push-Zustellung | ❌ | ❌ | Feature Flag `enableNotifications=false` |
| In-App Notifications | ❌ Missing | Kein Notification-Center | ❌ | ❌ | |
| Email Notifications | ❌ Missing | Keine Transactional E-Mails | ❌ | ❌ | |
| Admin: Queue Monitor | ✅ Done | — | ✅ | — (kein UI) | Nur Edge Function |
| Admin: Dead Letter | ✅ Done | — | ✅ | — (kein UI) | Nur Edge Function |

### Messaging / Chat

| Feature | Status | Gap | Backend Ready | App Ready | Notes |
|---|---|---|---|---|---|
| Direct Messaging | ❌ Missing | Keine Chat-Infrastruktur | ❌ | ❌ | Keine Tabelle, kein UI |
| Message History | ❌ Missing | — | ❌ | ❌ | |
| File Sharing | ❌ Missing | — | ❌ | ❌ | |
| Read Receipts | ❌ Missing | — | ❌ | ❌ | |

### Location / Maps / GPS

| Feature | Status | Gap | Backend Ready | App Ready | Notes |
|---|---|---|---|---|---|
| Map View | ❌ Missing | Kein Location-Feature | ❌ | ❌ | Bewusste Entscheidung (keine Permission) |
| GPS Tracking | ❌ Missing | — | ❌ | ❌ | |
| Geofencing | ❌ Missing | — | ❌ | ❌ | |
| Location-based Search | ❌ Missing | Standort nur Text-Feld | ❌ | ❌ | |
| Route/Navigation | ❌ Missing | — | ❌ | ❌ | |

### Ratings & Reviews

| Feature | Status | Gap | Backend Ready | App Ready | Notes |
|---|---|---|---|---|---|
| Worker rates Employer | ❌ Missing | Keine DB-Tabelle | ❌ | ❌ | |
| Employer rates Worker | ❌ Missing | — | ❌ | ❌ | |
| Rating Display | ❌ Missing | — | ❌ | ❌ | |
| Review Text | ❌ Missing | — | ❌ | ❌ | |
| Rating Aggregation | ❌ Missing | — | ❌ | ❌ | |

### Fraud & Abuse

| Feature | Status | Gap | Backend Ready | App Ready | Notes |
|---|---|---|---|---|---|
| Account Suspension | ✅ Done | — | ✅ | ✅ | Phase + Screen |
| Report User | ❌ Missing | Kein Melde-Mechanismus | ❌ | ❌ | |
| Content Moderation | ❌ Missing | Job-Texte werden nicht geprüft | ❌ | ❌ | |
| Duplicate Detection | ❌ Missing | — | ❌ | ❌ | |
| Audit Logging | ✅ Done | — | ✅ | — | Alle Mutations geloggt |

### AI & Matching

| Feature | Status | Gap | Backend Ready | App Ready | Notes |
|---|---|---|---|---|---|
| Contract Text Generation | ⚠️ Stub | Guardrails da, kein LLM | ⚠️ | ❌ | Statischer String |
| Job-Worker Matching | ❌ Missing | Kein Matching-Algorithmus | ❌ | ❌ | |
| Smart Recommendations | ❌ Missing | — | ❌ | ❌ | |
| Skill Extraction | ❌ Missing | — | ❌ | ❌ | |

### Admin / Ops

| Feature | Status | Gap | Backend Ready | App Ready | Notes |
|---|---|---|---|---|---|
| Health Check | ✅ Done | — | ✅ | — | Edge Function |
| Queue Monitor | ✅ Done | — | ✅ | — | Edge Function |
| Dead Letter Management | ✅ Done | — | ✅ | — | Edge Function |
| Admin Dashboard (UI) | ❌ Missing | Kein Web-UI | ❌ | ❌ | Nur API-Endpoints |
| User Management | ❌ Missing | — | ❌ | ❌ | |
| Job Management | ❌ Missing | — | ❌ | ❌ | |
| Metrics Dashboard | ❌ Missing | — | ❌ | ❌ | |

### Analytics / Metrics

| Feature | Status | Gap | Backend Ready | App Ready | Notes |
|---|---|---|---|---|---|
| Crash Reporting | ❌ Missing | Nur lokaler Logger | ❌ | ❌ | Kein Sentry/Crashlytics |
| Usage Analytics | ❌ Missing | — | ❌ | ❌ | Kein Mixpanel/Amplitude |
| Business Metrics | ❌ Missing | — | ❌ | ❌ | |
| Performance Monitoring | ❌ Missing | — | ❌ | ❌ | |
| Logger (local) | ✅ Done | — | — | ✅ | Ring Buffer + PII Redaction |

### Compliance / Legal

| Feature | Status | Gap | Backend Ready | App Ready | Notes |
|---|---|---|---|---|---|
| Privacy Policy | ✅ Done | — | — | ✅ | In-App + hosted |
| Terms of Service | ✅ Done | — | — | ✅ | In-App + hosted |
| AI Disclosure | ✅ Done | — | — | ✅ | In-App + hosted |
| Contracts Policy | ✅ Done | — | — | ✅ | Hosted |
| Account Deletion | ✅ Done | — | ⚠️ (E-Mail only) | ✅ | Keine Selbst-Löschung |
| DSGVO Compliance | ✅ Done | — | — | ✅ | Docs vollständig |
| Store Compliance | ✅ Done | — | — | ✅ | Nutrition Labels, Data Safety |
| Cookie/Tracking Compliance | ✅ Done | Kein Tracking = kein Problem | — | ✅ | |

### Scaling / Cost Control

| Feature | Status | Gap | Backend Ready | App Ready | Notes |
|---|---|---|---|---|---|
| CDN (Legal Pages) | ✅ Done | — | — | — | Vercel/GitHub Pages |
| OTA Updates (EAS) | ⚠️ Config | runtimeVersion gesetzt | — | ⚠️ | Nicht getestet |
| Database Indexing | ✅ Done | — | ✅ | — | Indexes auf FK-Columns |
| Connection Pooling | ⚠️ Default | Supabase Default Pooler | ⚠️ | — | Nicht konfiguriert |
| Rate Limiting (API) | ❌ Missing | Keine API Throttling | ❌ | ❌ | Nur Notification-Rate-Limiter |
| Cost Monitoring | ❌ Missing | Kein Budget Alert | ❌ | ❌ | |

---

## 2. Critical Path — Commercial Blockers

### Blocker 1: Screen-Wiring (Die „Letzte Meile")

**Was fehlt:** Kein einziger Daten-Screen ruft tatsächlich das Backend auf. Alle Listen zeigen `data={[]}`, alle Action-Buttons haben `onPress={() => {}}`.

**Warum kritisch:** Ohne Wiring ist die App eine Attrappe. Kein User kann einen Job erstellen, finden, oder annehmen.

**Abhängigkeiten:** Edge Functions existieren bereits. Shared Types existieren. `callEdgeFunction()` existiert. Nur das Wiring Screen → Edge Function fehlt.

**Risiko bei Verschiebung:** App ist unbenutzbar. Kein Store-Reviewer akzeptiert eine App ohne Funktionalität.

**Aufwand:** M (jeder Screen 1–3h, ca. 10 Screens × 2 Apps)

---

### Blocker 2: User Registration (Sign-Up)

**Was fehlt:** Kein Sign-Up Screen. Nur Login existiert. Neue User können keinen Account erstellen.

**Warum kritisch:** Ohne Registration kein Nutzerwachstum. Demo-Accounts allein funktionieren nicht.

**Abhängigkeiten:** Supabase Auth unterstützt Sign-Up out-of-the-box. Nur UI fehlt.

**Risiko bei Verschiebung:** App ist für neue Nutzer unzugänglich.

**Aufwand:** S

---

### Blocker 3: Password Reset

**Was fehlt:** Kein „Passwort vergessen"-Flow.

**Warum kritisch:** Apple verlangt Account-Recovery. User, die ihr Passwort vergessen, sind locked out.

**Abhängigkeiten:** Supabase Auth `resetPasswordForEmail()` existiert. Nur UI fehlt.

**Risiko bei Verschiebung:** Store Rejection wahrscheinlich (Apple Guideline 4.0).

**Aufwand:** S

---

### Blocker 4: Payment Integration

**Was fehlt:** Kein Zahlungs-Flow. `hourlyRate` wird gespeichert, aber nie verrechnet.

**Warum kritisch:** Ohne Payment kein Geschäftsmodell. Kein Geldfluss = kein Unternehmen.

**Abhängigkeiten:** Stripe/PayPal-Integration, Plattform-Fee-Modell, Steuerrecht.

**Risiko bei Verschiebung:** Akzeptabel für Soft Launch (manuelle Abrechnung möglich), aber nicht für echten Betrieb.

**Aufwand:** L

---

### Blocker 5: Push Notifications

**Was fehlt:** `sendExpoPush()` ist leer. Feature Flag deaktiviert.

**Warum kritisch:** Ohne Push-Notifications verpasst der Worker Job-Angebote. Employer erhält keine Bestätigung.

**Abhängigkeiten:** Expo Push SDK, Expo Push Token Registration, APN/FCM Setup.

**Risiko bei Verschiebung:** App funktioniert, aber Engagement sinkt drastisch.

**Aufwand:** M

---

### Blocker 6: Crash Reporting

**Was fehlt:** Kein Sentry/Crashlytics. Crashes werden nur lokal geloggt (Ring Buffer, flüchtig).

**Warum kritisch:** Ohne Remote Crash Reporting ist Debugging in der Produktion blind.

**Abhängigkeiten:** Sentry SDK oder Firebase Crashlytics.

**Risiko bei Verschiebung:** Bugs in Produktion bleiben unentdeckt.

**Aufwand:** S

---

## 3. Phasen-Roadmap

### Phase 1 — Real Go-Live (kommerziell nutzbar)

**Ziel:** App ist tatsächlich benutzbar. Ein User kann sich registrieren, einen Job finden, bewerben, und zugewiesen werden.

| Feature | Aufwand | Abhängigkeit |
|---|---|---|
| Sign-Up Screen (beide Apps) | S | Supabase Auth |
| Password Reset Flow | S | Supabase Auth |
| Screen-Wiring: alle Daten-Screens an Edge Functions anbinden | M | Edge Functions existieren |
| Job Create → Publish Flow (Employer, end-to-end) | M | Edge Functions existieren |
| Job Browse → Apply Flow (Worker, end-to-end) | M | Edge Functions existieren |
| Offer → Accept → Contract → Sign Flow (end-to-end) | M | Edge Functions existieren |
| Assignment Start → Complete Flow (end-to-end) | S | Edge Functions existieren |
| Push Notifications (Expo Push) | M | Expo Push SDK, APN/FCM |
| Crash Reporting (Sentry) | S | Sentry SDK |
| AI Contract Text: LLM anbinden | M | OpenAI/Anthropic API Key |
| Profile Edit Screen | S | Supabase RLS erlaubt |
| Email Verification Flow | S | Supabase Auth |

**Ergebnis Phase 1:** Vollständig funktionale App. Echter Workflow end-to-end. Daten fließen.

---

### Phase 2 — Trust & Monetization

**Ziel:** Vertrauen aufbauen, Geld verdienen, Qualität sichern.

| Feature | Aufwand | Abhängigkeit |
|---|---|---|
| Ratings & Reviews (Worker ↔ Employer) | M | Neue DB-Tabelle, UI |
| Payment Integration (Stripe Connect) | L | Stripe Account, KYC, Steuerrecht |
| Plattform-Fee Modell (Commission) | M | Payment Integration |
| Invoice Generation | M | Payment Integration |
| Job Search / Filter (Text + Location) | M | Supabase Full-Text-Search oder Algolia |
| Worker Profile: Skills, Erfahrung, Foto | M | Supabase Storage (Upload) |
| Employer Company Profile | S | DB Update |
| In-App Notification Center | M | Notification Queue |
| Transactional E-Mails (Welcome, Contract signed, etc.) | M | Resend/SendGrid |
| Report User / Content Moderation | S | Neue DB-Tabelle |
| Usage Analytics (Mixpanel/Amplitude) | S | SDK Integration |

**Ergebnis Phase 2:** Monetarisierbare Plattform mit Bewertungen und Zahlungen.

---

### Phase 3 — Uber-Differenzierung

**Ziel:** Features, die UberJob von Kleinanzeigen/Indeed unterscheiden.

| Feature | Aufwand | Abhängigkeit |
|---|---|---|
| GPS/Maps: Jobs auf Karte anzeigen | L | react-native-maps, Location Permission |
| Location-based Job Search (Radius) | L | PostGIS oder Geocoding API |
| Real-Time Job Tracking (Worker unterwegs) | L | GPS Permission, Background Location |
| Smart Matching (AI-basiert) | L | ML Pipeline, Training Data |
| Chat / Direct Messaging | L | Supabase Realtime oder Stream |
| Escrow Payment System | L | Stripe Connect, Treuhand-Logik |
| Worker Verification (ID/KYC) | L | Onfido/Jumio Integration |
| Social Login (Google, Apple) | M | OAuth, Supabase Auth Provider |
| Onboarding Wizard (Multi-Step) | M | UI-Arbeit |
| Admin Dashboard (Web) | L | Separates Web-Frontend |
| Multi-Language UI (DE/EN Runtime) | M | i18n Framework |

**Ergebnis Phase 3:** Echte Uber-Level-Plattform mit Differenzierung.

---

### Phase 4 — Scale & Automation

**Ziel:** Skalierbar, automatisiert, cost-efficient.

| Feature | Aufwand | Abhängigkeit |
|---|---|---|
| API Rate Limiting | S | Edge Function Middleware |
| Database Sharding / Read Replicas | L | Supabase Pro Plan |
| Worker Scheduling (recurring Jobs) | L | Kalender-Integration |
| Automated Fraud Detection | L | ML, Regelerkennung |
| Cost Monitoring & Alerts | S | Supabase Dashboard / Custom |
| Performance Monitoring (APM) | M | Sentry Performance / Datadog |
| CI/CD Pipeline (GitHub Actions) | M | GitHub Actions |
| OTA Update Pipeline (EAS Update) | M | EAS Update konfigurieren |
| Automated E2E Tests (Detox/Maestro) | L | Test-Framework |
| Internationalization (mehr Sprachen) | M | i18n |
| Referral System | M | Incentive-Logik |
| Subscription Tier (Employer Premium) | M | Stripe Subscriptions |

**Ergebnis Phase 4:** Plattform skaliert, automatisiert, profitabel.

---

## 4. Architecture Risks & Technical Debt

### Bewusste Vereinfachungen

| Vereinfachung | Auswirkung | Wann lösen |
|---|---|---|
| Screens sind Shells (UI ohne Daten) | App ist Attrappe | Phase 1 (sofort) |
| Sign-Up fehlt | Keine neuen User | Phase 1 (sofort) |
| AI gibt statischen Text zurück | Vertrags-Feature ist Fake | Phase 1 |
| Push Notifications deaktiviert | Kein proaktives Engagement | Phase 1 |
| Kein Payment | Kein Revenue | Phase 2 |
| Kein Chat | Kommunikation nur außerhalb der App | Phase 3 |
| Standort ist reines Text-Feld | Kein Location-basiertes Matching | Phase 3 |
| Account Deletion nur per E-Mail | Kein Self-Service Delete | Phase 2 |

### Skalierungsrisiken

| Risiko | Beschreibung | Mitigation |
|---|---|---|
| Supabase Free Tier Limits | 500MB DB, 2GB Transfer, 50k Auth Users | Upgrade auf Pro Plan bei Wachstum |
| Realtime Connections | Supabase Free: 200 concurrent connections | Pool Connections, Upgrade Plan |
| Edge Function Cold Starts | Deno Cold Start ~200ms | Akzeptabel bis ~10k Daily Users |
| Kein Connection Pooling (explizit) | Supabase Default Pooler wird genutzt | PgBouncer konfigurieren ab Phase 3 |
| Einzelne Datenbank-Region | EU only, Latenz für nicht-EU User | Multi-Region erst bei globalem Launch |
| EAS Build Queue | Kostenlose Builds: Queue-Wartezeiten | Priority Plan ab regelmäßigen Releases |

### Rechtliche Risiken

| Risiko | Beschreibung | Mitigation |
|---|---|---|
| Scheinselbstständigkeit | Plattform könnte als Arbeitgeber gelten (§ 611a BGB) | Klare AGB: UberJob ist Vermittler, nicht Arbeitgeber |
| Schwarzarbeit | Kein Verifizierungsmechanismus für Arbeitsgenehmigung | Phase 3: KYC/ID-Verification |
| Steuerliche Pflichten | Rechnungsstellung ohne Steuer-System | Phase 2: Payment + Invoice |
| Arbeitszeitgesetz | Keine Kontrolle der Arbeitszeiten | Disclaimer in AGB |
| Mindestlohn-Prüfung | `hourlyRate` wird nicht gegen Mindestlohn geprüft | Phase 2: Validation Rule |

### Performance-Risiken

| Risiko | Beschreibung | Mitigation |
|---|---|---|
| Kein Remote Crash Reporting | Blind in Production | Phase 1: Sentry |
| Kein APM | Performance-Probleme unsichtbar | Phase 4: Sentry Performance |
| Kein CDN für API | Edge Functions in einer Region | Akzeptabel für Deutschland-Launch |
| Logger Ring Buffer (200) | Lokale Logs gehen schnell verloren | Akzeptabel + Sentry ergänzt |

### Betriebskosten-Risiken

| Risiko | Beschreibung | Monatliche Kosten (Schätzung) |
|---|---|---|
| Supabase Free → Pro | 500MB DB reicht für ~50k Jobs | $25/mo (Pro Plan) |
| EAS Build | Kostenlos mit Wartezeit, Priority $99 | $0–99/mo |
| Sentry | Free Tier: 5k Events/mo | $0–26/mo |
| LLM API (Contract Text) | ~$0.01 pro Vertrag (GPT-4o-mini) | $10–50/mo bei 1000–5000 Verträgen |
| Expo Push | Kostenlos bis 10k Notifications/mo | $0 |
| Domain (uberjob.dev) | .dev Domain | ~$15/Jahr |
| Apple Developer | Jährlich | $99/Jahr |
| Google Play Developer | Einmalig | $25 einmalig |
| **Gesamt (Start)** | | **~$50–175/mo** |
| **Gesamt (Phase 2, 10k User)** | | **~$200–500/mo** |

---

## 5. Decision Matrix — What Next?

| Feature | Business Impact | Tech Complexity | Risk if Delayed | Recommendation |
|---|---|---|---|---|
| Screen-Wiring (alle Shells → live) | 🔴 Critical | 🟢 Low (Edge Functions existieren) | 🔴 App unbenutzbar | **Phase 1 — SOFORT** |
| Sign-Up Screen | 🔴 Critical | 🟢 Low | 🔴 Keine neuen User | **Phase 1 — SOFORT** |
| Password Reset | 🔴 Critical | 🟢 Low | 🔴 Store Rejection | **Phase 1 — SOFORT** |
| Crash Reporting (Sentry) | 🟡 High | 🟢 Low | 🟡 Blind in Prod | **Phase 1 — SOFORT** |
| Push Notifications | 🟡 High | 🟡 Medium | 🟡 Kein Engagement | **Phase 1** |
| AI LLM anbinden | 🟡 High | 🟡 Medium | 🟡 Feature ist Fake | **Phase 1** |
| Profile Edit | 🟡 High | 🟢 Low | 🟡 Profil statisch | **Phase 1** |
| Email Verification | 🟡 High | 🟢 Low | 🟡 Spam-Accounts | **Phase 1** |
| Ratings & Reviews | 🟡 High | 🟡 Medium | 🟡 Kein Vertrauen | **Phase 2** |
| Payment (Stripe) | 🔴 Critical | 🔴 High | 🟡 Kein Revenue | **Phase 2** |
| Job Search / Filter | 🟡 High | 🟡 Medium | 🟡 Schlechte UX | **Phase 2** |
| Chat / Messaging | 🟡 High | 🔴 High | 🟢 Workaround möglich | **Phase 3** |
| GPS / Maps | 🟡 High | 🔴 High | 🟢 Text-Standort reicht | **Phase 3** |
| Admin Dashboard | 🟡 Medium | 🔴 High | 🟢 Edge Functions reichen | **Phase 3** |
| KYC / ID Verification | 🟡 Medium | 🔴 High | 🟡 Trust-Problem | **Phase 3** |
| Smart Matching (AI) | 🟡 Medium | 🔴 High | 🟢 Manuell möglich | **Phase 3** |
| Automated E2E Tests | 🟢 Medium | 🟡 Medium | 🟢 Manuell testbar | **Phase 4** |
| CI/CD Pipeline | 🟡 High | 🟡 Medium | 🟢 Manuell möglich | **Phase 4** |
| Escrow System | 🟡 Medium | 🔴 High | 🟢 Direkte Zahlung reicht | **Phase 4** |

---

## Empfehlung: Phase 1 — Start hier

**Reihenfolge für Phase 1 (geschätzter Zeitraum: 4–6 Wochen):**

1. **Sign-Up + Password Reset** (2 Tage) → User können sich registrieren
2. **Screen-Wiring Employer** (1 Woche) → Job Create, Publish, Applicants, Offer, Contract
3. **Screen-Wiring Worker** (1 Woche) → Job Feed, Apply, Accept Offer, Sign Contract, Activity
4. **Sentry Integration** (1 Tag) → Crash Reporting ab sofort
5. **Push Notifications** (3 Tage) → Expo Push, Token Registration, APN/FCM
6. **AI LLM anbinden** (2 Tage) → OpenAI API Key, Edge Function ergänzen
7. **Profile Edit** (2 Tage) → Worker: Skills/Bio, Employer: Firmenname
8. **Email Verification** (1 Tag) → Supabase Auth Confirm
9. **End-to-End Test** (2 Tage) → Kompletten Flow manuell testen
10. **Store Re-Submit** (1 Tag) → TestFlight + Play Internal mit echtem Flow

**Nach Phase 1:** App ist real nutzbar. Echter Workflow. Echte Daten. Echte Notifications. Bereit für erste User.
