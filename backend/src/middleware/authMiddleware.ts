import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthUser, UserRole } from '../types/models';
import { AppError } from '../utils/AppError';

interface TokenPayload {
  id: number;
  role: UserRole;
}

function readToken(req: Request): string | null {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }

  return header.slice('Bearer '.length).trim() || null;
}

function verifyToken(token: string): AuthUser {
  try {
    const payload = jwt.verify(token, env.jwtSecret) as TokenPayload;

    if (typeof payload.id !== 'number' || (payload.role !== 'member' && payload.role !== 'admin')) {
      throw new Error('Invalid token payload');
    }

    return { id: payload.id, role: payload.role };
  } catch {
    throw new AppError(401, 'Your session is invalid or has expired. Please log in again.');
  }
}

/** Sets req.user when a valid token is sent, otherwise continues as a visitor. */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = readToken(req);

  if (token) {
    try {
      req.user = verifyToken(token);
    } catch {
      // Ignore invalid tokens on public routes and treat the caller as a visitor.
    }
  }

  next();
}

/** Requires a valid login token. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = readToken(req);

  if (!token) {
    next(new AppError(401, 'You must be logged in to do this.'));
    return;
  }

  try {
    req.user = verifyToken(token);
    next();
  } catch (error) {
    next(error);
  }
}

/** Requires a logged-in administrator. Always use after requireAuth. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new AppError(401, 'You must be logged in to do this.'));
    return;
  }

  if (req.user.role !== 'admin') {
    next(new AppError(403, 'Administrator access is required.'));
    return;
  }

  next();
}
