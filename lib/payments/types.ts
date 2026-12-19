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
  /** Mobile Money number of the payer, E.164 (+225…). */
  customerPhone: string;
  customerName: string;
  /** Where the provider sends the user back (our subscription page). */
  returnUrl: string;
  /** Where the provider notifies us (our webhook). */
  notifyUrl: string;
};

export type ProviderStatus = "paid" | "failed" | "pending";

/** What the provider itself says about a transaction (never what a notification says). */
export type VerifiedPayment = {
  status: ProviderStatus;
  /** Our payment reference (payments.provider_ref), as the provider holds it. */
  providerRef: string | null;
  /** Amount the provider received, in FCFA, when it says so. */
  amountFcfa: number | null;
  /** The transaction was created by this site (it returns to our own page). */
  trusted: boolean;
  /** Stored with the payment for support (no personal data). */
  check: Record<string, unknown>;
};

/**
 * Mobile Money aggregator (CLAUDE.md §12). A notification is only a hint: the
 * transaction is always checked again with the provider (status, reference, amount)
 * before a pass is activated. No automatic debit, ever.
 */
export interface PaymentProvider {
  name: string;
  /** Test providers never take real money; they are refused in production. */
  test: boolean;
  createCheckout(input: CheckoutInput): Promise<{ redirectUrl: string }>;
  /** Reads a notification and returns what to look the transaction up with. */
  parseWebhook(
    request: Request,
  ): Promise<{ ok: true; lookup: string; cancelled: boolean } | { ok: false }>;
  /** Asks the provider for the real status of a transaction. */
  verify(
    lookup: string,
    opts?: { cancelled?: boolean },
  ): Promise<VerifiedPayment>;
}
