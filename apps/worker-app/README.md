# Worker App – Setup & Test

## Voraussetzungen

- Node.js >= 18
- pnpm >= 8
- Expo CLI (wird über npx genutzt, kein globales Install nötig)
- iOS Simulator oder Android Emulator (oder Expo Go auf physischem Gerät)

## Installation

```bash
# 1. Vom Repository-Root:
cd /Users/mikegehrke/dev/uber-job-platform-

# 2. Alle Dependencies installieren (Monorepo-weit):
pnpm install

# 3. ENV konfigurieren:
cp apps/worker-app/.env.local.example apps/worker-app/.env.local
# → Supabase-Werte eintragen

# 4. Worker App starten:
pnpm worker start
# oder direkt:
cd apps/worker-app && pnpm start
```

## Verzeichnisstruktur nach Setup

```
apps/worker-app/
├── app/                          # Expo Router — file-based routing
│   ├── _layout.tsx               # Root Layout: state-driven redirects
│   ├── auth.tsx                  # W01/W02: Login Screen
│   ├── diagnostics.tsx           # W15: Diagnostics
│   ├── (tabs)/
│   │   ├── _layout.tsx           # Tab Navigator: Jobs, Activity, Profile
│   │   ├── activity.tsx          # W06/W11/W12: Applications + Assignment
│   │   ├── profile.tsx           # W13/W14: Profil + Settings
│   │   └── jobs/
│   │       ├── _layout.tsx       # Stack Navigator für Job Feed + Detail
│   │       ├── index.tsx         # W03: Job Feed
│   │       └── [id].tsx          # W04: Job Detail
│   └── modal/
│       ├── offer.tsx             # W07: Blocking Offer Modal
│       ├── contract.tsx          # W08/W09: Contract Modal
│       ├── contract-waiting.tsx  # Warte auf Gegenunterschrift
│       └── suspended.tsx         # Account gesperrt
├── src/
│   ├── config/env.ts             # Environment-Variablen
│   ├── design/                   # Design Tokens
│   │   ├── spacing.ts
│   │   ├── typography.ts
│   │   ├── colors.ts
│   │   └── index.ts
│   ├── services/                 # Infrastruktur-Layer
│   │   ├── supabase.ts           # Singleton Client + SecureStore Adapter
│   │   ├── auth.ts               # Auth Functions
│   │   ├── api.ts                # Edge Function Caller
│   │   ├── logger.ts             # Structured Logger mit Ring Buffer
│   │   ├── realtime.ts           # Realtime Manager
│   │   └── index.ts
│   ├── state/                    # Zustand Store
│   │   ├── appStore.ts           # AppPhase State Machine
│   │   └── index.ts
│   └── types/
│       └── global.d.ts           # __DEV__ Declaration
├── app.json                      # Expo Config
├── package.json                  # Dependencies
└── tsconfig.json                 # TypeScript strict: true
```

## Test-Checklist (nach `pnpm start`)

### 1. Boot-Sequenz
- [ ] App startet ohne Crash
- [ ] `phase === 'booting'` kurz sichtbar (Slot = leer)
- [ ] Automatischer Redirect zu `/auth` (weil keine Session)

### 2. Auth
- [ ] Login-Screen zeigt Brand, Email/Password-Felder, Button
- [ ] Falsche Credentials → rote Fehlermeldung
- [ ] Richtige Credentials → Redirect zu `/(tabs)/jobs`

### 3. Navigation
- [ ] Tab-Bar zeigt 3 Tabs: Jobs, Aktivität, Profil
- [ ] Jobs-Tab zeigt "Keine Jobs verfügbar"
- [ ] Activity-Tab zeigt "Noch keine Bewerbungen" (phase=idle)
- [ ] Profil-Tab zeigt Name, Email, Rolle aus Supabase Profile

### 4. Diagnostics
- [ ] Profil → "Diagnostics" öffnet Diagnostics-Screen
- [ ] Phase wird korrekt angezeigt
- [ ] User-ID und Email sichtbar
- [ ] Realtime Connection Status sichtbar
- [ ] Log-Einträge (mindestens Boot-Events)

### 5. State Machine Redirects
- [ ] Logout → sofort zurück zu `/auth`
- [ ] Wenn `phase=offer_pending` → Blocking Modal erscheint
- [ ] Wenn `phase=suspended` → Suspended Modal, keine Navigation möglich

### 6. TypeScript
- [ ] `pnpm worker lint` (= tsc --noEmit) — 0 Fehler nach install
