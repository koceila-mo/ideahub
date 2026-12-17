import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { PublicUser, UserRow } from '../types/models';

/** Remove private fields (like password_hash) before sending a user to the client. */
export function toPublicUser(user: UserRow): PublicUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    full_name: user.full_name,
    bio: user.bio,
    avatar_url: user.avatar_url,
    role: user.role,
    created_at: user.created_at,
  };
}

/** Create a login token for a user. */
export function createToken(user: UserRow): string {
  return jwt.sign({ id: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}
