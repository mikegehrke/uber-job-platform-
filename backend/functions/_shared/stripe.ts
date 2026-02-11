/**
 * Stripe SDK Wrapper — Server-only
 *
 * Uses the Stripe REST API directly (Deno-compatible, no Node SDK dependency).
 * All calls are authenticated with STRIPE_SECRET_KEY env var.
 */

const STRIPE_BASE = 'https://api.stripe.com/v1';

function getStripeKey(): string {
  const key = Deno.env.get('STRIPE_SECRET_KEY');
  if (!key) throw new Error('STRIPE_SECRET_KEY not set');
  return key;
}

function headers(idempotencyKey?: string): Record<string, string> {
  const h: Record<string, string> = {
    'Authorization': `Bearer ${getStripeKey()}`,
    'Content-Type': 'application/x-www-form-urlencoded',
  };
  if (idempotencyKey) {
    h['Idempotency-Key'] = idempotencyKey;
  }
  return h;
}

function encodeParams(params: Record<string, string | number | boolean | undefined>): string {
  return Object.entries(params)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
}

export interface StripeCustomer {
  id: string;
  email?: string;
}

export interface StripePaymentMethod {
  id: string;
  card?: {
    brand: string;
    last4: string;
    exp_month: number;
    exp_year: number;
  };
}

export interface StripePaymentIntent {
  id: string;
  status: string;
  amount: number;
  currency: string;
  client_secret?: string;
  capture_method?: string;
}

export interface StripeAccount {
  id: string;
  charges_enabled: boolean;
  payouts_enabled: boolean;
  details_submitted: boolean;
}

export interface StripeAccountLink {
  url: string;
  expires_at: number;
}

export interface StripeTransfer {
  id: string;
  amount: number;
  currency: string;
  destination: string;
}

export interface StripeRefund {
  id: string;
  amount: number;
  status: string;
}

async function stripeRequest<T>(
  method: string,
  path: string,
  params?: Record<string, string | number | boolean | undefined>,
  idempotencyKey?: string,
): Promise<T> {
  const url = `${STRIPE_BASE}${path}`;
  const body = params ? encodeParams(params) : undefined;

  const resp = await fetch(url, {
    method,
    headers: headers(idempotencyKey),
    body,
  });

  const data = await resp.json();

  if (!resp.ok) {
    const msg = data?.error?.message ?? `Stripe error: ${resp.status}`;
    const err = new Error(msg);
    (err as unknown as Record<string, unknown>).stripeCode = data?.error?.code;
    (err as unknown as Record<string, unknown>).status = resp.status;
    throw err;
  }

  return data as T;
}

// ─── CUSTOMERS ─────────────────────────────────────────────────

export function createCustomer(email: string, metadata?: Record<string, string>): Promise<StripeCustomer> {
  const params: Record<string, string> = { email };
  if (metadata) {
    for (const [k, v] of Object.entries(metadata)) {
      params[`metadata[${k}]`] = v;
    }
  }
  return stripeRequest<StripeCustomer>('POST', '/customers', params);
}

// ─── PAYMENT METHODS ───────────────────────────────────────────

export function attachPaymentMethod(pmId: string, customerId: string): Promise<StripePaymentMethod> {
  return stripeRequest<StripePaymentMethod>('POST', `/payment_methods/${pmId}/attach`, {
    customer: customerId,
  });
}

export function detachPaymentMethod(pmId: string): Promise<StripePaymentMethod> {
  return stripeRequest<StripePaymentMethod>('POST', `/payment_methods/${pmId}/detach`);
}

export function setDefaultPaymentMethod(customerId: string, pmId: string): Promise<StripeCustomer> {
  return stripeRequest<StripeCustomer>('POST', `/customers/${customerId}`, {
    'invoice_settings[default_payment_method]': pmId,
  });
}

// ─── PAYMENT INTENTS ───────────────────────────────────────────

export function createPaymentIntent(params: {
  amount: number;
  currency: string;
  customerId: string;
  paymentMethodId: string;
  captureMethod: 'manual' | 'automatic';
  description?: string;
  applicationFeeAmount?: number;
  transferDestination?: string;
  idempotencyKey: string;
}): Promise<StripePaymentIntent> {
  const p: Record<string, string | number | boolean> = {
    amount: params.amount,
    currency: params.currency,
    customer: params.customerId,
    payment_method: params.paymentMethodId,
    capture_method: params.captureMethod,
    confirm: true,
    off_session: true,
  };
  if (params.description) p.description = params.description;
  if (params.applicationFeeAmount) p.application_fee_amount = params.applicationFeeAmount;
  if (params.transferDestination) p['transfer_data[destination]'] = params.transferDestination;

  return stripeRequest<StripePaymentIntent>('POST', '/payment_intents', p, params.idempotencyKey);
}

export function capturePaymentIntent(piId: string, amountToCapture?: number): Promise<StripePaymentIntent> {
  const params: Record<string, string | number | boolean | undefined> = {};
  if (amountToCapture !== undefined) params.amount_to_capture = amountToCapture;
  return stripeRequest<StripePaymentIntent>('POST', `/payment_intents/${piId}/capture`, params);
}

export function cancelPaymentIntent(piId: string): Promise<StripePaymentIntent> {
  return stripeRequest<StripePaymentIntent>('POST', `/payment_intents/${piId}/cancel`);
}

// ─── REFUNDS ───────────────────────────────────────────────────

export function createRefund(piId: string, amount?: number, idempotencyKey?: string): Promise<StripeRefund> {
  const params: Record<string, string | number | boolean | undefined> = {
    payment_intent: piId,
  };
  if (amount !== undefined) params.amount = amount;
  return stripeRequest<StripeRefund>('POST', '/refunds', params, idempotencyKey);
}

// ─── CONNECT ACCOUNTS ──────────────────────────────────────────

export function createConnectAccount(email: string, metadata?: Record<string, string>): Promise<StripeAccount> {
  const params: Record<string, string> = {
    type: 'express',
    'capabilities[card_payments][requested]': 'true',
    'capabilities[transfers][requested]': 'true',
    email,
    country: 'DE',
  };
  if (metadata) {
    for (const [k, v] of Object.entries(metadata)) {
      params[`metadata[${k}]`] = v;
    }
  }
  return stripeRequest<StripeAccount>('POST', '/accounts', params);
}

export function createAccountLink(accountId: string, refreshUrl: string, returnUrl: string): Promise<StripeAccountLink> {
  return stripeRequest<StripeAccountLink>('POST', '/account_links', {
    account: accountId,
    type: 'account_onboarding',
    refresh_url: refreshUrl,
    return_url: returnUrl,
  });
}

export function getAccount(accountId: string): Promise<StripeAccount> {
  return stripeRequest<StripeAccount>('GET', `/accounts/${accountId}`);
}

// ─── TRANSFERS ─────────────────────────────────────────────────

export function createTransfer(params: {
  amount: number;
  currency: string;
  destination: string;
  sourceTransaction?: string;
  idempotencyKey: string;
}): Promise<StripeTransfer> {
  const p: Record<string, string | number | boolean | undefined> = {
    amount: params.amount,
    currency: params.currency,
    destination: params.destination,
  };
  if (params.sourceTransaction) p.source_transaction = params.sourceTransaction;
  return stripeRequest<StripeTransfer>('POST', '/transfers', p, params.idempotencyKey);
}

// ─── WEBHOOK VERIFICATION ──────────────────────────────────────

export async function verifyWebhookSignature(
  payload: string,
  sigHeader: string,
): Promise<boolean> {
  const secret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  if (!secret) throw new Error('STRIPE_WEBHOOK_SECRET not set');

  const parts = sigHeader.split(',');
  const timestamp = parts.find(p => p.startsWith('t='))?.slice(2);
  const signatures = parts.filter(p => p.startsWith('v1=')).map(p => p.slice(3));

  if (!timestamp || signatures.length === 0) return false;

  // Check timestamp tolerance (5 min)
  const ts = parseInt(timestamp, 10);
  if (Math.abs(Date.now() / 1000 - ts) > 300) return false;

  const signedPayload = `${timestamp}.${payload}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );

  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signedPayload));
  const expected = Array.from(new Uint8Array(sig))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  return signatures.some(s => s === expected);
}
