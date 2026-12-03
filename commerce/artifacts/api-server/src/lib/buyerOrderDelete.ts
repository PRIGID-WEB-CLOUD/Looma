export interface BuyerDeleteOrderCandidate {
  status?: string | null;
  paymentStatus?: string | null;
}

export interface PostgresErrorDetails {
  code?: string;
  message?: string;
  constraint?: string;
  detail?: string;
  table?: string;
}

export const BUYER_ORDER_DELETE_ERRORS = {
  MISSING_ID: {
    status: 400,
    body: {
      error: "Order ID is required.",
      code: "ORDER_ID_REQUIRED",
    },
  },
  NOT_FOUND: {
    status: 404,
    body: {
      error: "Order not found.",
      code: "ORDER_NOT_FOUND",
    },
  },
  FORBIDDEN: {
    status: 403,
    body: {
      error: "You can only delete your own orders.",
      code: "ORDER_FORBIDDEN",
    },
  },
  NOT_DELETABLE: {
    status: 409,
    body: {
      error:
        "Only cancelled, refunded, or delivered orders can be deleted. Request a refund or cancel the order first.",
      code: "ORDER_NOT_DELETABLE",
    },
  },
  INTERNAL: {
    status: 500,
    body: {
      error: "Couldn't delete this order",
      code: "ORDER_DELETE_FAILED",
    },
  },
} as const;

const BUYER_DELETABLE_ORDER_STATUSES = new Set([
  "CANCELLED",
  "REFUNDED",
  "DELIVERED",
]);

/**
 * Only completed or terminated orders (cancelled, refunded, or delivered)
 * can be removed from a buyer's order history. Paid/confirmed or in-progress
 * orders are blocked so buyers retain refund/dispute visibility.
 */
export function isOrderDeletableByBuyer(
  order: BuyerDeleteOrderCandidate | null | undefined
): boolean {
  if (!order) return false;
  const normalizedStatus = String(order.status || "").trim().toUpperCase();
  const normalizedPaymentStatus = String(order.paymentStatus || "").trim().toUpperCase();
  return (
    BUYER_DELETABLE_ORDER_STATUSES.has(normalizedStatus) ||
    normalizedPaymentStatus === "REFUNDED"
  );
}

/**
 * Drizzle wraps the underlying node-postgres DatabaseError on `err.cause`.
 * Extract the real Postgres error fields for server-side diagnostics only.
 */
export function extractPostgresErrorDetails(err: unknown): PostgresErrorDetails {
  const errorObj = err && typeof err === "object" ? (err as Record<string, any>) : null;
  if (!errorObj) return {};

  const cause =
    errorObj.cause && typeof errorObj.cause === "object"
      ? (errorObj.cause as Record<string, any>)
      : null;

  const pickString = (...values: unknown[]): string | undefined => {
    for (const v of values) {
      if (typeof v === "string" && v.trim().length > 0) return v;
    }
    return undefined;
  };

  return {
    code: pickString(cause?.code, errorObj.code),
    message: pickString(cause?.message, errorObj.message),
    constraint: pickString(cause?.constraint, errorObj.constraint),
    detail: pickString(cause?.detail, errorObj.detail),
    table: pickString(cause?.table, errorObj.table),
  };
}

export function logAndFormatBuyerOrderDeleteError(
  err: unknown,
  orderId: string,
  log: { error: (obj: Record<string, unknown>, msg: string) => void }
): {
  status: number;
  body: { error: string; code: string };
} {
  const pgError = extractPostgresErrorDetails(err);
  log.error(
    {
      orderId,
      causeCode: pgError.code,
      causeMessage: pgError.message,
      causeConstraint: pgError.constraint,
      causeDetail: pgError.detail,
      causeTable: pgError.table,
      err,
    },
    "Failed to delete marketplace order for buyer"
  );
  return {
    status: BUYER_ORDER_DELETE_ERRORS.INTERNAL.status,
    body: { ...BUYER_ORDER_DELETE_ERRORS.INTERNAL.body },
  };
}
