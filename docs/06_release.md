# 06 — Release & Distribution

> EAS Build + Submit — Staging & Production

---

## Übersicht

| App | Bundle ID (Prod) | Bundle ID (Staging) |
|-----|------------------|---------------------|
| Worker | `com.uberjob.worker` | `com.uberjob.worker.stg` |
| Employer | `com.uberjob.employer` | `com.uberjob.employer.stg` |

---

## Voraussetzungen

```bash
# EAS CLI installieren
npm install -g eas-cli

# Einloggen
eas login

# Pro App: Projekt initialisieren (einmalig)
cd apps/worker-app && eas init
cd apps/employer-app && eas init
```

---

## EAS Secrets

Secrets werden **nicht** im Repo gespeichert. Stattdessen über EAS Secrets:

```bash
# Worker App
cd apps/worker-app
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL --value "https://xxx.supabase.co"
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "eyJ..."
eas secret:create --scope project --name EXPO_PUBLIC_EDGE_FUNCTION_BASE_URL --value "https://xxx.supabase.co/functions/v1"

# Employer App — gleiche Befehle in apps/employer-app
cd apps/employer-app
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL --value "https://xxx.supabase.co"
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "eyJ..."
eas secret:create --scope project --name EXPO_PUBLIC_EDGE_FUNCTION_BASE_URL --value "https://xxx.supabase.co"
```

Secrets prüfen:

```bash
eas secret:list
```

---

## Build Commands

### Worker App

```bash
# Staging
pnpm build:worker:ios:staging
pnpm build:worker:android:staging

# Production
pnpm build:worker:ios:prod
pnpm build:worker:android:prod
```

### Employer App

```bash
# Staging
pnpm build:employer:ios:staging
pnpm build:employer:android:staging

# Production
pnpm build:employer:ios:prod
pnpm build:employer:android:prod
```

### Alle auf einmal

```bash
pnpm build:all:staging
pnpm build:all:prod
```

---

## Submit Commands

```bash
# Worker
pnpm submit:worker:ios
pnpm submit:worker:android

# Employer
pnpm submit:employer:ios
pnpm submit:employer:android
```

---

## iOS Provisioning

1. **Apple Developer Account** mit aktiver Membership
2. **Certificates**: EAS erstellt automatisch Distribution Certificates bei `eas build`
3. **Provisioning Profiles**:
   - Staging: Ad-Hoc Profile → Install via QR/Link
   - Production: App Store Profile → Submit via `eas submit`
4. **Geräte registrieren** (Staging/Internal):
   ```bash
   eas device:create
   ```
5. App Store Connect: App anlegen mit Bundle ID `com.uberjob.worker` / `com.uberjob.employer`

---

## Android Keystore

1. **Upload Keystore**: EAS generiert automatisch beim ersten Build
   - EAS verwaltet den Keystore sicher in der Cloud
   - Alternativ eigenen Keystore hochladen:
     ```bash
     eas credentials
     ```
2. **Google Play Console**:
   - App anlegen mit Package `com.uberjob.worker` / `com.uberjob.employer`
   - Service Account Key für automatischen Upload:
     ```bash
     # google-services-key.json NICHT committen!
     # In eas.json referenziert unter submit.production.android.serviceAccountKeyPath
     ```
3. **Play App Signing**: Empfohlen — Google verwaltet den Release Key

---

## Build Profiles

| Profile | Distribution | iOS | Android | Channel |
|---------|-------------|-----|---------|---------|
| `development` | internal | Simulator | APK | — |
| `staging` | internal | Ad-Hoc | APK | `staging` |
| `production` | store | Universal | AAB | `production` |

---

## Preflight-Check

```bash
# Vor jedem Build
pnpm release:check

# Ergebnis: ✅ Release-Ready
# → tsc 0 Fehler, ESLint 0 Fehler
```

---

## Environment-Trennung

- `APP_ENV` wird via `eas.json` → `build.{profile}.env` gesetzt
- `app.config.ts` liest `APP_ENV` und setzt dynamisch:
  - Bundle ID (`.dev` / `.stg` / prod)
  - App Name (`[DEV]` / `[STG]` / clean)
- Feature Flags via `EXPO_PUBLIC_FF_*` in `eas.json` pro Profile
- Secrets via `eas secret` — nie im Repo

---

## Datei-Referenz

| Datei | Zweck |
|-------|-------|
| `apps/*/eas.json` | Build Profiles (dev/staging/prod) |
| `apps/*/app.config.ts` | Dynamische Expo Config |
| `apps/*/.env.example` | Template für lokale Env |
| `apps/*/.env.development` | Lokale Dev-Werte (gitignored) |
| `package.json` (root) | Build/Submit Scripts |
| `.gitignore` | Secrets + Build Outputs ausgeschlossen |
