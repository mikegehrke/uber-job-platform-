import { PaymentIntentStatus, PayoutStatus, OnboardingStatus } from '../enums';

export interface PaymentCustomer {
  id: string;
  employerId: string;
  stripeCustomerId: string;
  createdAt: string;
}

export interface PaymentMethod {
  id: string;
  employerId: string;
  stripePaymentMethodId: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  isDefault: boolean;
  createdAt: string;
}

export interface ConnectedAccount {
  id: string;
  workerId: string;
  stripeAccountId: string;
  onboardingStatus: OnboardingStatus;
  payoutsEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentIntent {
  id: string;
  assignmentId: string;
  employerId: string;
  workerId: string;
  stripePaymentIntentId: string;
  amount: number;
  currency: string;
  platformFee: number;
  status: PaymentIntentStatus;
  captureMethod: string;
  idempotencyKey: string;
  capturedAt?: string;
  cancelledAt?: string;
  refundedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payout {
  id: string;
  paymentIntentId: string;
  workerId: string;
  amount: number;
  currency: string;
  status: PayoutStatus;
  stripeTransferId?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}
