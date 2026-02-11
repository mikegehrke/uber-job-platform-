# 23 — Auth Flows

## Übersicht

Beide Apps (Worker + Employer) nutzen identische Auth-Flows auf Basis von Supabase Auth.  
Keine Custom-Backend-Logik — ausschließlich Supabase Auth Client SDK.

## Auth Service (`src/services/auth.ts`)

| Funktion | Supabase-Methode | Beschreibung |
|---|---|---|
| `signIn(email, password)` | `auth.signInWithPassword` | Login, gibt `AuthResult` zurück |
| `signUp(email, password, role)` | `auth.signUp` | Registrierung mit Rolle in `user_metadata` |
| `signOut()` | `auth.signOut` | Logout |
| `resetPassword(email)` | `auth.resetPasswordForEmail` | Reset-Link per E-Mail |
| `restoreSession()` | `auth.getSession` + `auth.getUser` | Session Restore bei App-Start |
| `getProfile(userId)` | `from('profiles').select` | Profil laden |
| `updateProfile(userId, fields)` | `from('profiles').update` | Profil aktualisieren (display_name) |

## Screens

### Login (`app/auth.tsx`)
- Email + Passwort Eingabe
- `store.login(email, password)` → `signIn` → `getProfile` → Role Guard → `bootstrapAfterLogin`
- Links zu "Registrieren" (`/signup`) und "Passwort vergessen?" (`/reset-password`)

### Registrierung (`app/signup.tsx`)
- Email + Passwort + Passwort bestätigen
- Client-seitige Validierung: Passwörter gleich, min. 8 Zeichen
- `signUp(email, password, role)` mit voreingestellter Rolle (`'worker'` / `'employer'`)
- Rolle wird in `user_metadata.role` gespeichert
- Bei Erfolg: Hinweis "Prüfe E-Mails" → Link zurück zu Login
- Kein Auto-Login nach Registrierung (Email-Bestätigung erforderlich)

### Passwort zurücksetzen (`app/reset-password.tsx`)
- Email-Eingabe
- `resetPassword(email)` → Reset-Link per E-Mail
- Neutrale Bestätigung (kein Hinweis ob Account existiert)
- Link zurück zu Login

### Profil (`app/(tabs)/profile.tsx`)
- Anzeigename editierbar (Bearbeiten → Input → Speichern/Abbrechen)
- `updateProfile(userId, { display_name })` → Supabase profiles-Tabelle
- Store-State wird lokal synchron aktualisiert
- Toast-Feedback bei Erfolg/Fehler
- Logout mit `actionInFlight`-Guard (verhindert Doppel-Klick)

## Routing (phaseRouter)

Auth-bezogene Routen (`/auth`, `/signup`, `/reset-password`) werden als `auth`-Gruppe erkannt:

```typescript
if (first === 'auth' || first === 'signup' || first === 'reset-password') return 'auth';
```

- **Unauthenticated + nicht in auth-Gruppe** → Redirect zu `/auth`
- **Unauthenticated + in auth-Gruppe** → Kein Redirect (frei navigierbar)
- **Authenticated + in auth-Gruppe** → Redirect zur Phase-Route (raus aus Auth)

## Email-Bestätigung

Supabase Auth erzwingt Email-Bestätigung (wenn in Supabase-Dashboard aktiviert):
- `signUp` gibt `session: null` zurück → `requiresEmailVerification: true`
- `signIn` schlägt fehl mit "Email not confirmed" → Fehlermeldung im Login-Screen
- Bootstrap `restoreSessionFromStore()` gibt `null` zurück → `unauthenticated`

Kein separater Verify-Screen nötig — Supabase handled die Email-Links.

## Rollen-Handling

- Rolle wird bei Registrierung in `user_metadata.role` gesetzt
- Login-Flow: `getProfile(userId)` → `profile.role` prüfen
  - Employer-App: `role !== 'employer'` → Logout + Fehlermeldung
  - Worker-App: `role !== 'worker'` → Logout + Fehlermeldung
- Bootstrap: Gleicher Role-Guard bei Session-Restore

## Toast-System

- Employer: `<Toast>` in `_layout.tsx` (war bereits vorhanden)
- Worker: `<Toast>` in `_layout.tsx` (Step 28 hinzugefügt)
- Store: `showToast(message, variant?)` / `hideToast()`
- Varianten: `'info'` | `'success'` | `'error'`
- Auto-Dismiss nach 3 Sekunden

## Dateien (Step 28)

### Erstellt
- `apps/employer-app/app/signup.tsx`
- `apps/worker-app/app/signup.tsx`
- `apps/employer-app/app/reset-password.tsx`
- `apps/worker-app/app/reset-password.tsx`

### Erweitert
- `apps/*/src/services/auth.ts` — `signUp`, `resetPassword`, `updateProfile`
- `apps/*/src/services/index.ts` — Neue Exports
- `apps/*/app/auth.tsx` — Links zu Signup + Reset-Password
- `apps/*/app/(tabs)/profile.tsx` — Edit-Modus + Save
- `apps/*/src/navigation/phaseRouter.ts` — Auth-Gruppe erweitert
- `apps/worker-app/app/_layout.tsx` — Toast-Komponente hinzugefügt
