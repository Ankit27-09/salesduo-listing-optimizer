import { rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/AppError.ts';

/** Each optimization spends Gemini quota and hits Amazon, so one visitor cannot use it all up. */
export const optimizeLimiter = rateLimit({
  windowMs: 60_000,
  limit: 6,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(
      new AppError(429, 'RATE_LIMITED', 'Too many optimizations in a row. Wait a minute and try again.'),
    ),
});
