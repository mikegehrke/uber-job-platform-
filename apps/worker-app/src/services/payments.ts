/**
 * Worker Payment Service — Client-side API calls to payment edge functions.
 *
 * Workers interact with:
 * - Connected Account creation + onboarding
 * - Payout status queries
 *
 * No card data here. Workers receive money, they don't pay.
 */

import { callEdgeFunction } from './api';
import { addBreadcrumb } from './sentry';
import { logger } from './logger';
import type { ConnectedAccount, Payout, PaymentIntent } from '@shared/domain/payment';

// ─── Create Connected Account (Stripe Express) ───────

export async function createConnectedAccount(): Promise<ConnectedAccount> {
  addBreadcrumb('payments', 'create_connected_account_start');
  logger.info('payments', 'create_connected_account');

  const result = await callEdgeFunction<ConnectedAccount>({
    functionName: 'payments-createConnectedAccount',
    body: {},
  });

  addBreadcrumb('payments', 'create_connected_account_done', {
    accountId: result.stripeAccountId,
  });
  return result;
}

// ─── Get Onboarding Link ─────────────────────────────

interface OnboardingLinkResult {
  url: string;
  expiresAt: string;
}

export async function getOnboardingLink(): Promise<OnboardingLinkResult> {
  addBreadcrumb('payments', 'get_onboarding_link');
  logger.info('payments', 'get_onboarding_link');

  return callEdgeFunction<OnboardingLinkResult>({
    functionName: 'payments-createOnboardingLink',
    body: {},
  });
}

// ─── Queries (via Supabase direct) ────────────────────

import { getSupabaseClient } from './supabase';

export async function getConnectedAccount(): Promise<ConnectedAccount | null> {
  const supabase = getSupabaseClient();
  const { data: session } = await supabase.auth.getSession();
  const userId = session?.session?.user?.id;
  if (!userId) return null;

  const { data, error } = await supabase
    .from('connected_accounts')
    .select('*')
    .eq('worker_id', userId)
    .maybeSingle();

  if (error) {
    logger.error('payments', 'get_connected_account_error', { error: error.message });
    throw new Error(error.message);
  }

  if (!data) return null;

  return mapConnectedAccountRow(data);
}

export async function getPayouts(): Promise<Payout[]> {
  const supabase = getSupabaseClient();
  const { data: session } = await supabase.auth.getSession();
  const userId = session?.session?.user?.id;
  if (!userId) return [];

  const { data, error } = await supabase
    .from('payouts')
    .select('*')
    .eq('worker_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    logger.error('payments', 'get_payouts_error', { error: error.message });
    throw new Error(error.message);
  }

  return (data ?? []).map(mapPayoutRow);
}

export async function getMyPaymentIntents(): Promise<PaymentIntent[]> {
  const supabase = getSupabaseClient();
  const { data: session } = await supabase.auth.getSession();
  const userId = session?.session?.user?.id;
  if (!userId) return [];

  const { data, error } = await supabase
    .from('payment_intents')
    .select('id, assignment_id, status, amount, currency, created_at, updated_at')
    .eq('worker_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    logger.error('payments', 'get_my_payment_intents_error', { error: error.message });
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => ({
    id: row.id as string,
    assignmentId: row.assignment_id as string,
    employerId: '',
    workerId: userId,
    stripePaymentIntentId: '',
    amount: row.amount as number,
    currency: row.currency as string,
    platformFee: 0,
    status: row.status as PaymentIntent['status'],
    captureMethod: '',
    idempotencyKey: '',
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  }));
}

// ─── Row Mappers ──────────────────────────────────────

function mapConnectedAccountRow(row: Record<string, unknown>): ConnectedAccount {
  return {
    id: row.id as string,
    workerId: row.worker_id as string,
    stripeAccountId: row.stripe_account_id as string,
    onboardingStatus: row.onboarding_status as ConnectedAccount['onboardingStatus'],
    payoutsEnabled: row.payouts_enabled as boolean,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function mapPayoutRow(row: Record<string, unknown>): Payout {
  return {
    id: row.id as string,
    paymentIntentId: row.payment_intent_id as string,
    workerId: row.worker_id as string,
    amount: row.amount as number,
    currency: row.currency as string,
    status: row.status as Payout['status'],
    stripeTransferId: row.stripe_transfer_id as string | undefined,
    paidAt: row.paid_at as string | undefined,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}
