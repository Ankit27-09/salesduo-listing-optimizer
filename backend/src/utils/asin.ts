import { AppError } from './AppError.ts';

const ASIN_PATTERN = /^[A-Z0-9]{10}$/;

/** Normalizes user input to a canonical ASIN, or throws before any network call is made. */
export function parseAsin(input: unknown): string {
  const asin = typeof input === 'string' ? input.trim().toUpperCase() : '';

  if (!ASIN_PATTERN.test(asin)) {
    throw new AppError(
      400,
      'INVALID_ASIN',
      'An ASIN is exactly 10 letters and numbers, for example B09B8V1LZ3.',
    );
  }
  return asin;
}
