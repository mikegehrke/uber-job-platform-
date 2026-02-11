# Step 26 — Payments & Monetization v1.0

## Ziel

Escrow-ähnlicher Payment-Flow mit Stripe Connect:

1. Employer autorisiert Zahlung bei Assignment-Angebot (funds held)
2. Worker arbeitet, Employer bestätigt Completion
3. Nach Completion → Capture + Transfer an Worker + Platform-Fee
4. Cancel/Refund vor Completion → Void oder Erstattung

## Architektur

```
┌─────────────┐    ┌──────────────┐    ┌───────────────┐
│ Employer App │───▶│ Edge Functions│───▶│ Stripe API    │
│  (Billing)   │    │  (payments/) │    │ (Connect)     │
└─────────────┘    └──────────────┘    └───────────────┘
                          │
                   ┌──────┴──────┐
                   │ Supabase DB │
                   │ (RLS-gated) │
                   └─────────────┘
                          │
┌─────────────┐    ┌──────┴──────┐
│ Worker App  │───▶│ Edge Functions│
│ (Earnings)  │    │ (payments/) │
└─────────────┘    └─────────────┘
```

## Payment Flow (State Machine)

```
┌────────────────────────────────────────────────────────────────┐
│                    PAYMENT INTENT LIFECYCLE                      │
│                                                                  │
│  requires_payment_method                                        │
│        │                                                         │
│        ▼                                                         │
│  requires_confirmation ───▶ requires_action                     │
│        │                          │                              │
│        ▼                          ▼                              │
│  processing ─────────────▶ authorized (funds held = ESCROW)     │
│                                   │                              │
│                       ┌───────────┼───────────┐                 │
│                       ▼           ▼           ▼                 │
│                   captured    cancelled    failed                │
│                       │                                          │
│                       ▼                                          │
│               refunded / partially_refunded                     │
└────────────────────────────────────────────────────────────────┘
```

## Datenbank (Migration 004)

### Tabellen

| Tabelle | Zweck |
|---------|-------|
| `payment_customers` | Employer → Stripe Customer ID |
| `payment_methods` | Karten (brand, last4, exp, is_default) |
| `connected_accounts` | Worker → Stripe Express Account |
| `payment_intents` | Pro Assignment: Betrag, Fee, Status |
| `payouts` | Worker-Auszahlungen (Transfer + Payout) |

### RLS-Policies

- **Employer**: Eigene Customers, Methods, Payment Intents (read + insert)
- **Worker**: Eigene Connected Accounts (read + insert), eigene Payouts (read), eigene Payment Intents (status only, read)
- **Service Role**: Vollzugriff (für Edge Functions + Webhooks)
- **Kein Worker-Zugriff** auf Payment Secrets (Stripe-IDs, Customer-IDs etc.)

## Edge Functions

| Funktion | Auslöser | Aktion |
|----------|----------|--------|
| `createCustomer` | Employer Setup | Stripe Customer anlegen (idempotent) |
| `attachPaymentMethod` | Employer Setup | PM an Customer binden, auto-default |
| `setDefaultPaymentMethod` | Employer UI | Standard-PM setzen |
| `createPaymentIntent` | Assignment Offer | Manual-Capture PI erstellen (Escrow) |
| `capturePaymentIntent` | Assignment Complete | Autorisierung einziehen + Transfer |
| `voidOrRefund` | Cancel/Dispute | Storno oder Erstattung |
| `createConnectedAccount` | Worker Setup | Stripe Express Account (idempotent) |
| `createOnboardingLink` | Worker UI | Stripe Onboarding URL |
| `stripeWebhook` | Stripe Events | Status-Sync + Notifications |

## Platform Fee

- **15%** (`PLATFORM_FEE_PERCENT = 15`)
- Berechnung: `platformFee = Math.round(amount * 15 / 100)`
- Worker erhält: `amount - platformFee`
- Über Stripe `application_fee_amount` + `transfer_data.destination`

## Stripe Connect

- **Kontotyp**: Express (Stripe hosted onboarding)
- **Land**: DE (Deutschland)
- **Capabilities**: `card_payments`, `transfers`
- **Onboarding**: Via `AccountLink` → Externes Stripe-Formular
- **Webhook-Events**: `account.updated` → Sync `onboarding_status` + `payouts_enabled`

## Webhook Events

| Event | Aktion |
|-------|--------|
| `payment_intent.amount_capturable_updated` | Status → authorized |
| `payment_intent.succeeded` | Status → captured |
| `payment_intent.payment_failed` | Status → failed + Push |
| `payment_intent.canceled` | Status → cancelled |
| `charge.refunded` | Status → refunded/partially_refunded |
| `account.updated` | Connected Account Status sync |
| `transfer.paid` | Payout → paid + Push |

## Idempotency

- `payment_intents.idempotency_key` — Unique per Assignment
- Stripe `Idempotency-Key` Header auf allen Write-Operationen
- Doppelte Aufrufe → Bestehenden Datensatz zurückgeben

## Feature Flag

- `EXPO_PUBLIC_FF_PAYMENTS` (default: `false`)
- `enablePayments` in `featureFlags.ts`
- Alle UI-Screens prüfen `isEnabled('enablePayments')` als Gate

## Client Services

### Employer (`services/payments.ts`)

- `createPaymentCustomer()` → Stripe Customer
- `attachPaymentMethod(pmId)` → Karte binden
- `setDefaultPaymentMethod(pmId)` → Standard setzen
- `authorizePayment(assignmentId, idempotencyKey)` → Escrow
- `capturePayment(piId)` → Einziehen nach Completion
- `voidOrRefundPayment(piId)` → Storno/Erstattung
- `getPaymentMethods()` → Karten-Liste (Supabase direct)
- `getPaymentIntents(assignmentId?)` → Payment-Historie

### Worker (`services/payments.ts`)

- `createConnectedAccount()` → Express Account
- `getOnboardingLink()` → Onboarding URL
- `getConnectedAccount()` → Account-Status
- `getPayouts()` → Auszahlungshistorie
- `getMyPaymentIntents()` → Eigene Zahlungen (nur Status)

## UI Screens

### Employer: `app/billing.tsx`
- Zahlungskonto einrichten (Customer Setup)
- Zahlungsmethoden-Liste (Karten mit Brand/Last4)
- Zahlungshistorie (PI-Status mit Badges)

### Worker: `app/earnings.tsx`
- Gesamtverdienst-Anzeige
- Auszahlungskonto einrichten (Connected Account)
- Onboarding-Link öffnen
- Account-Status + Payouts-Enabled
- Auszahlungshistorie

## Push Notifications (DE)

| Event | Titel | Text |
|-------|-------|------|
| `payment_authorized` | Zahlung autorisiert | Die Zahlung wurde erfolgreich autorisiert. |
| `payment_captured` | Zahlung abgeschlossen | Die Zahlung wurde erfolgreich abgebucht. |
| `payment_failed` | Zahlung fehlgeschlagen | Die Zahlung konnte nicht verarbeitet werden. |
| `payment_refunded` | Erstattung durchgeführt | Eine Erstattung wurde veranlasst. |
| `payout_initiated` | Auszahlung gestartet | Deine Auszahlung wird verarbeitet. |
| `payout_completed` | Auszahlung abgeschlossen | Deine Auszahlung ist auf dem Weg. |

## Security

- **PCI-konform**: Keine Kartendaten im Client — Card Details via Stripe.js → PM-ID
- **Webhook-Verifikation**: HMAC-SHA256 via `crypto.subtle` (Deno Web Crypto)
- **RLS**: Worker sieht niemals Stripe-IDs oder Customer-Daten
- **Audit**: Jede Payment-Aktion wird in `audit_logs` protokolliert
- **Sentry**: Breadcrumbs auf allen Payment-Operationen

## Store-Erweiterungen

- **Employer**: `hasPaymentCustomer`, `hasPaymentMethod`, `setPaymentReady()`
- **Worker**: `hasConnectedAccount`, `payoutsEnabled`, `setPayoutStatus()`

## Diagnostics

- Payment FF Status (ON/OFF)
- Customer/Method Status (Employer)
- Connected Account / Payouts Enabled (Worker)

## Definition of Done

- [x] DB Schema + RLS (004_payments.sql)
- [x] Stripe Helper (_shared/stripe.ts)
- [x] 8 Edge Functions (payments/*)
- [x] Webhook Handler (stripeWebhook.ts)
- [x] Feature Flag (enablePayments)
- [x] Shared Types (PaymentIntentStatus, PayoutStatus, OnboardingStatus)
- [x] Notification Content (6 Events, DE)
- [x] Employer Client Service
- [x] Worker Client Service
- [x] Employer UI (billing.tsx)
- [x] Worker UI (earnings.tsx)
- [x] Store Updates (beide Apps)
- [x] Diagnostics (Payment-Sektion)
- [x] services/index.ts Exports
- [x] docs/26_payments_flow.md
- [x] tsc 0 / eslint 0
