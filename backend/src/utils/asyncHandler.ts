import { NextFunction, Request, RequestHandler, Response } from 'express';

/**
 * Wraps an async route handler so any thrown error is passed to Express's
 * error handler instead of crashing the server.
 */
export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
