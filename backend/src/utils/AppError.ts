export type ErrorCode =
  | 'INVALID_ASIN'
  | 'INVALID_JSON'
  | 'ROUTE_NOT_FOUND'
  | 'RATE_LIMITED'
  | 'ASIN_NOT_FOUND'
  | 'AMAZON_BLOCKED'
  | 'AMAZON_UNREACHABLE'
  | 'LISTING_UNREADABLE'
  | 'LLM_KEY_REJECTED'
  | 'LLM_UNAVAILABLE'
  | 'LLM_INVALID_OUTPUT'
  | 'DATABASE_UNAVAILABLE'
  | 'INTERNAL_ERROR';

/** An expected failure with an HTTP status, a stable code and a message that is safe to show users. */
export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;

  constructor(status: number, code: ErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }
}
