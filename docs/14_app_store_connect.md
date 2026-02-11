# 14 – App Store Connect – Feld-Mapping

Gilt für beide Apps: **UberJob Worker** und **UberJob Employer**.

---

## App Information

### Worker App

| Feld | Wert |
|---|---|
| App Name | UberJob Worker |
| Subtitle | Jobs finden, annehmen, arbeiten |
| Bundle ID | com.uberjob.worker |
| SKU | uberjob-worker-ios |
| Primary Language | German |
| Category | Business |
| Secondary Category | Productivity |
| Content Rights | Does not contain third-party content |

### Employer App

| Feld | Wert |
|---|---|
| App Name | UberJob Employer |
| Subtitle | Jobs erstellen, Talente finden |
| Bundle ID | com.uberjob.employer |
| SKU | uberjob-employer-ios |
| Primary Language | German |
| Category | Business |
| Secondary Category | Productivity |
| Content Rights | Does not contain third-party content |

---

## Privacy Nutrition Label (App Privacy)

Referenz: `docs/08_store_compliance.md`

### Datentypen – Beide Apps

| Data Type | Collected | Linked to User | Used for Tracking | Purpose |
|---|---|---|---|---|
| Name | Yes | Yes | No | App Functionality |
| Email Address | Yes | Yes | No | App Functionality |
| Phone Number | Yes | Yes | No | App Functionality |
| User ID | Yes | Yes | No | App Functionality |
| Crash Data | Yes | No | No | Analytics |
| Performance Data | Yes | No | No | Analytics |

### Nicht erhoben

- Location, Contacts, Photos, Health, Financial Info, Browsing History, Search History, Identifiers (Advertising), Diagnostics (beyond crash/performance)

---

## App Review Information

### Demo Account – Worker App

| Feld | Wert |
|---|---|
| Demo Username | reviewer-worker@uberjob.dev |
| Demo Password | Wird vor Einreichung generiert |
| Notes | Demo-Account hat vorkonfigurierte Test-Jobs |

### Demo Account – Employer App

| Feld | Wert |
|---|---|
| Demo Username | reviewer-employer@uberjob.dev |
| Demo Password | Wird vor Einreichung generiert |
| Notes | Demo-Account hat vorkonfigurierte Worker-Matches |

### Reviewer Notes (beide Apps)

```
UberJob is a two-app system:
- "UberJob Worker" – for workers to find and accept jobs
- "UberJob Employer" – for employers to create and manage jobs

Architecture:
- Real-time updates via Supabase Realtime (WebSocket)
- Digital contract signing with SHA-256 hash verification
- AI-assisted features (optional, user-consented, no automated decisions)
- All data stored in EU (Supabase EU region)

The companion app is required for full workflow testing.
Demo accounts are pre-configured with test data.

No background location, camera, microphone, or photo library access is required.
No third-party advertising SDKs are included.
No cryptocurrency or NFT functionality.
```

### Contact Information

| Feld | Wert |
|---|---|
| First Name | (vor Einreichung ergänzen) |
| Last Name | (vor Einreichung ergänzen) |
| Phone | (vor Einreichung ergänzen) |
| Email | support@uberjob.dev |

---

## Export Compliance

| Frage | Antwort | Begründung |
|---|---|---|
| Uses encryption? | Yes | TLS für API-Kommunikation, Supabase Auth (bcrypt), Expo SecureStore |
| Qualifies for exemption? | Yes | Verwendet nur Standard-Verschlüsselung (HTTPS/TLS). Keine proprietäre Kryptografie. Exempt unter Category 5 Part 2 |
| Contains proprietary encryption? | No | — |
| Available on French App Store? | Yes | Keine Einschränkung |

---

## Age Rating

| Frage | Antwort |
|---|---|
| Made for Kids? | No |
| Age Rating | 17+ |
| Begründung | Arbeitsvermittlung (Employment), Verträge → 17+ wegen rechtlicher Bindung |
| Unrestricted Web Access | No |
| Gambling | No |
| Contests | No |
| Alcohol/Tobacco/Drug Reference | No |
| Mature/Suggestive Themes | No |
| Horror/Fear | No |
| Medical/Treatment | No |
| Profanity/Crude Humor | No |
| Simulated Gambling | No |
| Sexual Content/Nudity | No |
| Graphic Violence | No |

---

## Sign-in Requirement

| Feld | Wert |
|---|---|
| Requires Sign-In | Yes |
| Sign-In Method | Email + Password (Supabase Auth) |
| Sign in with Apple erforderlich? | Nein – App ist nicht consumer-facing im klassischen Sinn (Business-Kategorie, B2B-Arbeitsvermittlung). Falls Apple es verlangt: als Future-Feature planen. |
| Begründung | Supabase Auth (Email/Password), kein Social Login. Business-Use-Case. |

---

## URLs in App Store Connect

| Feld | URL |
|---|---|
| Privacy Policy URL | https://uberjob.dev/privacy |
| Support URL | https://uberjob.dev/support |
| Marketing URL | https://uberjob.dev |
