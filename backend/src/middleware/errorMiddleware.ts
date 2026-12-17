import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';

/** Handles requests that do not match any route. */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

/** Converts thrown errors into JSON error responses. */
export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }

  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ error: 'Request body must be valid JSON.' });
    return;
  }

  const databaseError = error as { code?: string };

  if (databaseError.code === 'ER_DUP_ENTRY') {
    res.status(409).json({ error: 'That value is already in use.' });
    return;
  }

  console.error('Unexpected error:', error);
  res.status(500).json({ error: 'Internal server error.' });
}
