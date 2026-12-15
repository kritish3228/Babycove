import type { Currency } from "@prisma/client";

export type OnlinePaymentProviderCode = "ESEWA" | "KHALTI";

export interface OnlinePaymentRequest {
  orderId: string;
  idempotencyKey: string;
  amountMinor: number;
  currency: Currency;
  returnUrl: string;
}

export interface OnlinePaymentInitiation {
  redirectUrl: string;
  providerReference: string;
}

export interface OnlinePaymentWebhookRequest {
  rawBody: string;
  headers: Headers;
}

export interface OnlinePaymentVerificationRequest {
  orderId: string;
  providerReference: string;
}

export interface VerifiedOnlinePayment {
  orderId: string;
  providerReference: string;
  amountMinor: number;
  currency: Currency;
}

export interface OnlinePaymentProvider {
  readonly code: OnlinePaymentProviderCode;
  initiatePayment(
    request: OnlinePaymentRequest,
  ): Promise<OnlinePaymentInitiation>;
  verifyPayment(
    request: OnlinePaymentVerificationRequest,
  ): Promise<VerifiedOnlinePayment>;
  verifyWebhook(
    request: OnlinePaymentWebhookRequest,
  ): Promise<VerifiedOnlinePayment>;
}
