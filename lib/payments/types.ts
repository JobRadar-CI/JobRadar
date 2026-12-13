export const OPERATORS = [
  { id: "wave", label: "Wave" },
  { id: "orange", label: "Orange" },
  { id: "mtn", label: "MTN" },
  { id: "moov", label: "Moov" },
] as const;
export type Operator = (typeof OPERATORS)[number]["id"];
export const isOperator = (v: unknown): v is Operator =>
  OPERATORS.some((o) => o.id === v);

export type CheckoutInput = {
  providerRef: string;
  amountFcfa: number;
  planName: string;
  operator: Operator;
  /** Where the provider sends the user back (our subscription page). */
  returnUrl: string;
  /** Where the provider notifies us (our webhook). */
  notifyUrl: string;
};

export type ProviderStatus = "paid" | "failed" | "pending";

/**
 * Mobile Money aggregator (CLAUDE.md §12). The webhook is the only source of truth:
 * its signature is checked, then the transaction is checked again with the provider
 * before a pass is activated. No automatic debit, ever.
 */
export interface PaymentProvider {
  name: string;
  /** Test providers never take real money; they are refused in production. */
  test: boolean;
  createCheckout(input: CheckoutInput): Promise<{ redirectUrl: string }>;
  /** Checks the notification's signature and returns the transaction reference. */
  parseWebhook(
    request: Request,
  ): Promise<{ ok: true; providerRef: string } | { ok: false }>;
  /** Asks the provider for the real status of a transaction. */
  verify(
    providerRef: string,
  ): Promise<{ status: ProviderStatus; check: Record<string, unknown> }>;
}
