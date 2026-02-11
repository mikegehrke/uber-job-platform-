# 18 – TestFlight: First Upload

> iOS Build → App Store Connect → TestFlight → Interne Tester

---

## Voraussetzungen

| Anforderung | Status | Aktion |
|---|---|---|
| Apple Developer Account (aktive Membership, $99/Jahr) | Erforderlich | https://developer.apple.com/account |
| Apple ID mit Admin/App Manager Rolle | Erforderlich | Team → People → Rolle zuweisen |
| App Store Connect: Apps angelegt | Erforderlich | Siehe unten |
| EAS CLI installiert | `npm install -g eas-cli` | Einmalig |
| EAS Login | `eas login` | Einmalig |
| EAS Projekt initialisiert | `eas init` in jedem App-Ordner | Einmalig |
| EAS Secrets gesetzt | Supabase URL, Anon Key, Edge URL | `eas secret:create` |
| EAS Project ID in `.env` | `EAS_PROJECT_ID=...` | Pro App |

### App Store Connect: Apps erstellen

1. Öffne https://appstoreconnect.apple.com → My Apps → **+** → New App
2. Worker App:
   - Name: `UberJob Worker`
   - Bundle ID: `com.uberjob.worker`
   - SKU: `uberjob-worker-ios`
   - Primary Language: German
3. Employer App:
   - Name: `UberJob Employer`
   - Bundle ID: `com.uberjob.employer`
   - SKU: `uberjob-employer-ios`
   - Primary Language: German
4. Notiere die **ASC App ID** (z.B. `1234567890`) für `eas.json`

### eas.json Placeholder ersetzen

```bash
# Worker App — apps/worker-app/eas.json
"ios": {
  "appleId": "deine@apple-id.com",
  "ascAppId": "1234567890",        ← App Store Connect App ID
  "appleTeamId": "ABCDE12345"      ← Developer Team ID
}

# Employer App — gleiche Felder in apps/employer-app/eas.json
```

Team ID finden: https://developer.apple.com/account → Membership → Team ID

---

## Build & Upload

### Schritt 1: Production Build starten

```bash
# Worker App
cd apps/worker-app
eas build --platform ios --profile production

# Employer App
cd apps/employer-app
eas build --platform ios --profile production
```

Oder via Root-Scripts:

```bash
pnpm build:worker:ios:prod
pnpm build:employer:ios:prod
```

**Was passiert:**
- EAS kompiliert die App in der Cloud
- Distribution Certificate wird automatisch erstellt (oder vorhandenes genutzt)
- Provisioning Profile wird automatisch erstellt
- Build dauert ca. 10–20 Minuten
- `autoIncrement: true` → Build-Nummer wird automatisch inkrementiert

### Schritt 2: Build Status prüfen

```bash
eas build:list --platform ios
```

Oder unter: https://expo.dev → Builds

### Schritt 3: Submit zu App Store Connect

```bash
# Worker App
cd apps/worker-app
eas submit --platform ios --latest

# Employer App
cd apps/employer-app
eas submit --platform ios --latest
```

Oder via Root-Scripts:

```bash
pnpm submit:worker:ios
pnpm submit:employer:ios
```

**Was passiert:**
- EAS lädt den letzten erfolgreichen Build zu App Store Connect hoch
- Build erscheint unter App Store Connect → TestFlight → Builds
- Apple Processing dauert ca. 5–30 Minuten

---

## TestFlight: Interne Tester

### Schritt 4: Interne Tester hinzufügen

1. App Store Connect → TestFlight → Internal Testing
2. **+** → Neue Gruppe erstellen: „UberJob Team"
3. Tester per E-Mail einladen (max. 100 interne Tester)
4. Tester installieren TestFlight aus dem App Store
5. Tester akzeptieren Einladung → App wird installierbar

### Schritt 5: TestFlight Review Notes

Für den **ersten** TestFlight Build (externer Test) ist ein Beta App Review nötig. Interne Tests haben **kein** Review.

Für externen Test, Review Notes eintragen:

```
UberJob is a two-app system for job placement:
- "UberJob Worker" – workers find and accept jobs
- "UberJob Employer" – employers create and manage jobs

Test with provided demo accounts.
No camera, location, or microphone access required.
AI is used for contract text generation only (no PII sent to AI).
Account deletion available in Settings → Account & Data.

Demo: reviewer-worker@uberjob.dev / reviewer-employer@uberjob.dev
(Passwords provided separately)
```

---

## Typische Review-Fehler & Fixes

| Fehler | Ursache | Fix |
|---|---|---|
| `ITMS-90078: Missing Push Notification Entitlement` | expo-notifications Plugin ohne APN Setup | Entfernen oder APN konfigurieren. Aktuell: kein Push → kein Problem. |
| `ITMS-90717: Invalid Info.plist` | Fehlende Permission-Strings für nicht genutzte APIs | `infoPlist: {}` ist korrekt — keine ungenutzten Strings. |
| `ITMS-90474: Bundle ID mismatch` | Bundle ID in Xcode ≠ App Store Connect | `getBundleId()` liefert dynamisch korrekte ID. |
| `ITMS-90062: Missing CFBundleVersion` | buildNumber nicht gesetzt | `buildNumber: process.env.BUILD_NUMBER ?? '1'` ist gesetzt. |
| `Missing Privacy Policy URL` | URL nicht in App Store Connect eingetragen | URL: `https://uberjob.dev/privacy` — eintragen unter App Information. |
| `Sign in with Apple required` | App mit Social Login → SIWA Pflicht | Kein Social Login → SIWA nicht Pflicht. Falls Apple es verlangt: als Exception beantragen (Business-App). |
| `Guideline 4.3: Spam (duplicate app)` | Zwei ähnliche Apps | Reviewer Notes erklären Two-App-Architektur (Worker ≠ Employer). |
| `Binary does not contain arm64` | Falsches Build-Profil | Production-Profil nutzt `universal` → arm64 enthalten. |

---

## Zusammenfassung: Befehle in Reihenfolge

```bash
# 1. Placeholder in eas.json ersetzen (appleId, ascAppId, appleTeamId)
# 2. Build
eas build --platform ios --profile production    # pro App

# 3. Submit
eas submit --platform ios --latest               # pro App

# 4. App Store Connect → TestFlight → Interne Tester einladen
# 5. TestFlight App installieren → Build installieren → Testen
```
