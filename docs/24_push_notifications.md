# 24 — Real Push Notifications

> Expo Push Tokens → Supabase → Queue Worker → Expo Push API → Device

## Überblick

Push-Benachrichtigungen werden über die bestehende `notification_queue`-Tabelle
(polling-basiert) ausgeliefert. Edge Functions enqueuen Events, der Queue-Worker
liest sie ab, schlägt Push-Tokens nach und sendet über die Expo Push API.

```
Edge Function → notification_queue INSERT
                       ↓
              worker.ts (Polling, 5 s)
                       ↓
        push_tokens Lookup (recipientId)
                       ↓
           sendExpoPush (Expo Push API)
                       ↓
                    Device
```

## Feature-Flag

`enableNotifications` (default: `false` in allen EAS-Profilen).

```bash
# In eas.json env-Block oder lokal:
EXPO_PUBLIC_FF_NOTIFICATIONS=true
```

Push-Token-Registrierung wird nur ausgeführt, wenn das Flag aktiv ist.

## Datenbankschema

### push_tokens (003_push_tokens.sql)

| Spalte       | Typ                        | Beschreibung               |
| ------------ | -------------------------- | -------------------------- |
| id           | bigserial PK               | Auto-ID                    |
| user_id      | uuid FK → profiles         | Besitzer                   |
| expo_token   | text NOT NULL               | `ExponentPushToken[…]`     |
| platform     | text CHECK (ios \| android) | Geräteplattform            |
| created_at   | timestamptz                | Registrierungszeitpunkt    |

**Unique Constraint:** `(user_id, expo_token)` — Upsert-sicher.

**RLS-Policies:**
- User darf eigene Tokens lesen / einfügen / löschen
- `service_role` darf alle lesen (für Worker)

## Backend

### push.ts — Expo Push API

`sendExpoPush(expoToken, title, body, data?)` → POST an
`https://exp.host/--/api/v2/push/send`.

- Sound: `default`, Channel: `default`
- Gibt `ExpoPushTicket` zurück (status `ok` oder `error`)
- Wirft bei HTTP-Fehlern oder `error`-Status

### content.ts — Push-Inhalte (Deutsch)

`getPushContent(eventType)` → `{ title, body }`

| Event Type             | Titel                  | Body                                    |
| ---------------------- | ---------------------- | --------------------------------------- |
| assignment_offered     | Neues Jobangebot       | Du hast ein neues Jobangebot erhalten.  |
| assignment_completed   | Auftrag abgeschlossen  | Ein Auftrag wurde als erledigt markiert.|
| contract_created       | Vertrag bereit         | Ein neuer Vertrag wartet auf dich.      |
| contract_signed        | Vertrag unterschrieben | Der Vertrag wurde unterschrieben.       |
| shift_reminder         | Schicht-Erinnerung     | Deine Schicht beginnt bald.             |
| payment_received       | Zahlung eingegangen    | Eine Zahlung wurde verbucht.            |
| message_received       | Neue Nachricht         | Du hast eine neue Nachricht erhalten.   |
| rating_received        | Neue Bewertung         | Du hast eine neue Bewertung erhalten.   |
| document_required      | Dokument benötigt      | Bitte lade ein Dokument hoch.           |
| system_announcement    | Mitteilung             | Es gibt eine neue Mitteilung.           |

Fallback für unbekannte Events: `Benachrichtigung` / `Du hast eine neue Benachrichtigung.`

### worker.ts — Queue Worker

1. Liest `pending`-Jobs (Batch 10, LIMIT + FOR UPDATE SKIP LOCKED)
2. Setzt Status `processing`
3. Extrahiert `recipientId` aus `payload`
4. Sucht alle `push_tokens` für den Empfänger
5. Ruft `getPushContent(event_type)` auf
6. Sendet `sendExpoPush()` für jedes Token
7. Markiert `sent` oder `retry` (max 5 Versuche, 60 s Backoff)

## Edge-Function Trigger

| Edge Function            | Event Type             | Empfänger           |
| ------------------------ | ---------------------- | ------------------- |
| assignments/offer.ts     | assignment_offered     | Worker              |
| assignments/complete.ts  | assignment_completed   | Worker              |
| contracts/create.ts      | contract_created       | Worker              |
| contracts/sign.ts        | contract_signed        | Gegenpartei         |

Jeder Trigger fügt per `notification_queue.insert()` ein:
- `channel`: z. B. `assignments:worker:{workerId}`
- `event_type`: Siehe Tabelle
- `payload`: `{ entity, entityId, recipientId, … }`

## Client — Push-Token Service

### pushToken.ts (beide Apps identisch)

**`registerPushToken(userId)`**
1. Prüft `Device.isDevice` (Simulatoren können keine Push empfangen)
2. Fragt Berechtigung ab (`getPermissionsAsync` / `requestPermissionsAsync`)
3. Android: Erstellt Notification-Channel `default`
4. Holt Expo Push Token via `getExpoPushTokenAsync({ projectId })`
5. Upsert in `push_tokens`-Tabelle (ON CONFLICT DO NOTHING)
6. Gibt Token-String zurück

**`removePushToken(userId)`**
- Löscht alle `push_tokens` für den User (Logout)

### Bootstrap-Wiring

In `bootstrap()` und `bootstrapAfterLogin()` beider Apps:
```ts
if (isEnabled('enableNotifications')) {
  registerPushToken(user.id).catch(() => {});
}
```
Fire-and-Forget — Fehler werden geloggt, blockieren aber nicht den Start.

### app.config.ts

`expo-notifications` als Plugin hinzugefügt für native Konfiguration.

## Datei → Zweck

| Datei                                                | Zweck                                     |
| ---------------------------------------------------- | ----------------------------------------- |
| `backend/supabase/migrations/003_push_tokens.sql`   | Push-Token-Tabelle + RLS                  |
| `backend/functions/notifications/push.ts`            | Expo Push API Integration                 |
| `backend/functions/notifications/content.ts`         | Event → deutscher Push-Text               |
| `backend/functions/notifications/worker.ts`          | Queue Worker: Token-Lookup → Push senden  |
| `backend/functions/assignments/offer.ts`             | Trigger: assignment_offered enqueue        |
| `backend/functions/assignments/complete.ts`          | Trigger: assignment_completed enqueue      |
| `backend/functions/contracts/create.ts`              | Trigger: contract_created enqueue          |
| `backend/functions/contracts/sign.ts`                | Trigger: contract_signed enqueue           |
| `apps/*/src/services/pushToken.ts`                   | Client: Token registrieren / entfernen    |
| `apps/*/src/runtime/bootstrap.ts`                    | Fire-and-forget Push-Registrierung        |
| `apps/*/app.config.ts`                               | expo-notifications Plugin                 |
| `apps/*/src/services/index.ts`                       | Exports: registerPushToken, removePushToken|

## Voraussetzungen für Produktion

1. **EAS Project ID** — `getExpoPushTokenAsync` benötigt `projectId` aus
   `Constants.expoConfig?.extra?.eas?.projectId`. EAS Build setzt das automatisch.
2. **Feature-Flag aktivieren** — `EXPO_PUBLIC_FF_NOTIFICATIONS=true` im EAS-Profil.
3. **APNS/FCM konfigurieren** — iOS Push-Zertifikat / Android FCM-Key in Expo
   Dashboard hinterlegen.
4. **Worker deployen** — Supabase Edge Function `notification-worker` mit Cron
   oder dauerhaftem Invoke.
