import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError.ts';

export function notFound(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, 'ROUTE_NOT_FOUND', `No route for ${req.method} ${req.path}`));
}

const isBadJson = (error: unknown) =>
  error instanceof SyntaxError && 'type' in error && error.type === 'entity.parse.failed';

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (isBadJson(error)) return new AppError(400, 'INVALID_JSON', 'The request body is not valid JSON.');
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong on our side.', { cause: error });
}

/** Single exit for every failure: clients always receive { error: { code, message } }. */
export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  const { status, code, message, cause } = toAppError(error);

  if (status >= 500) {
    // Gemini errors keep the useful text in `body`
    const { body, stack } = (cause ?? {}) as { body?: string; stack?: string };
    console.error(`[${code}]`, body ?? stack ?? message);
  }
  res.status(status).json({ error: { code, message } });
}
