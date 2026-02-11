/**
 * Employer Payment Service — Client-side API calls to payment edge functions.
 *
 * PCI-safe: No card data flows through this service.
 * Card details are collected via Stripe.js / Stripe Elements on the client
 * and converted to a PaymentMethod ID before being sent to our backend.
 */

import { callEdgeFunction } from './api';
import { addBreadcrumb } from './sentry';
import { logger } from './logger';
import type { PaymentMethod, PaymentIntent, PaymentCustomer } from '@shared/domain/payment';

// ─── Create Stripe Customer ───────────────────────────

export async function createPaymentCustomer(): Promise<PaymentCustomer> {
  addBreadcrumb('payments', 'create_customer_start');
  logger.info('payments', 'create_customer');

  const result = await callEdgeFunction<PaymentCustomer>({
    functionName: 'payments-createCustomer',
    body: {},
  });

  addBreadcrumb('payments', 'create_customer_done', { customerId: result.stripeCustomerId });
  return result;
}

// ─── Attach Payment Method ────────────────────────────

export async function attachPaymentMethod(paymentMethodId: string): Promise<PaymentMethod> {
  addBreadcrumb('payments', 'attach_pm_start', { paymentMethodId });
  logger.info('payments', 'attach_payment_method', { paymentMethodId });

  const result = await callEdgeFunction<PaymentMethod>({
    functionName: 'payments-attachPaymentMethod',
    body: { paymentMethodId },
  });

  addBreadcrumb('payments', 'attach_pm_done', { brand: result.brand, last4: result.last4 });
  return result;
}

// ─── Set Default Payment Method ───────────────────────

export async function setDefaultPaymentMethod(paymentMethodId: string): Promise<{ success: boolean }> {
  addBreadcrumb('payments', 'set_default_pm', { paymentMethodId });
  logger.info('payments', 'set_default_payment_method', { paymentMethodId });

  return callEdgeFunction<{ success: boolean }>({
    functionName: 'payments-setDefaultPaymentMethod',
    body: { paymentMethodId },
  });
}

// ─── Create Payment Intent (Escrow Authorization) ────

export async function authorizePayment(
  assignmentId: string,
  idempotencyKey: string,
): Promise<PaymentIntent> {
  addBreadcrumb('payments', 'authorize_start', { assignmentId });
  logger.info('payments', 'authorize_payment', { assignmentId, idempotencyKey });

  const result = await callEdgeFunction<PaymentIntent>({
    functionName: 'payments-createPaymentIntent',
    body: { assignmentId, idempotencyKey },
  });

  addBreadcrumb('payments', 'authorize_done', {
    status: result.status,
    amount: result.amount,
  });
  return result;
}

// ─── Capture Payment Intent (After Completion) ───────

export async function capturePayment(paymentIntentId: string): Promise<PaymentIntent> {
  addBreadcrumb('payments', 'capture_start', { paymentIntentId });
  logger.info('payments', 'capture_payment', { paymentIntentId });

  const result = await callEdgeFunction<PaymentIntent>({
    functionName: 'payments-capturePaymentIntent',
    body: { paymentIntentId },
  });

  addBreadcrumb('payments', 'capture_done', { status: result.status });
  return result;
}

// ─── Void / Refund ────────────────────────────────────

export async function voidOrRefundPayment(paymentIntentId: string): Promise<PaymentIntent> {
  addBreadcrumb('payments', 'void_refund_start', { paymentIntentId });
  logger.info('payments', 'void_or_refund', { paymentIntentId });

  const result = await callEdgeFunction<PaymentIntent>({
    functionName: 'payments-voidOrRefund',
    body: { paymentIntentId },
  });

  addBreadcrumb('payments', 'void_refund_done', { status: result.status });
  return result;
}

// ─── Queries (via Supabase direct) ────────────────────

import { getSupabaseClient } from './supabase';

export async function getPaymentMethods(): Promise<PaymentMethod[]> {
  const supabase = getSupabaseClient();
  const { data: session } = await supabase.auth.getSession();
  const userId = session?.session?.user?.id;
  if (!userId) return [];

  const { data, error } = await supabase
    .from('payment_methods')
    .select('*')
    .eq('employer_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    logger.error('payments', 'get_payment_methods_error', { error: error.message });
    throw new Error(error.message);
  }

  return (data ?? []).map(mapPaymentMethodRow);
}

export async function getPaymentIntents(assignmentId?: string): Promise<PaymentIntent[]> {
  const supabase = getSupabaseClient();
  const { data: session } = await supabase.auth.getSession();
  const userId = session?.session?.user?.id;
  if (!userId) return [];

  let query = supabase
    .from('payment_intents')
    .select('*')
    .eq('employer_id', userId)
    .order('created_at', { ascending: false });

  if (assignmentId) {
    query = query.eq('assignment_id', assignmentId);
  }

  const { data, error } = await query;

  if (error) {
    logger.error('payments', 'get_payment_intents_error', { error: error.message });
    throw new Error(error.message);
  }

  return (data ?? []).map(mapPaymentIntentRow);
}

// ─── Row Mappers ──────────────────────────────────────

function mapPaymentMethodRow(row: Record<string, unknown>): PaymentMethod {
  return {
    id: row.id as string,
    employerId: row.employer_id as string,
    stripePaymentMethodId: row.stripe_payment_method_id as string,
    brand: row.brand as string,
    last4: row.last4 as string,
    expMonth: row.exp_month as number,
    expYear: row.exp_year as number,
    isDefault: row.is_default as boolean,
    createdAt: row.created_at as string,
  };
}

function mapPaymentIntentRow(row: Record<string, unknown>): PaymentIntent {
  return {
    id: row.id as string,
    assignmentId: row.assignment_id as string,
    employerId: row.employer_id as string,
    workerId: row.worker_id as string,
    stripePaymentIntentId: row.stripe_payment_intent_id as string,
    amount: row.amount as number,
    currency: row.currency as string,
    platformFee: row.platform_fee as number,
    status: row.status as PaymentIntent['status'],
    captureMethod: row.capture_method as string,
    idempotencyKey: row.idempotency_key as string,
    capturedAt: row.captured_at as string | undefined,
    cancelledAt: row.cancelled_at as string | undefined,
    refundedAt: row.refunded_at as string | undefined,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}
