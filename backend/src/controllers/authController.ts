import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { queryRows, executeSql } from '../config/database';
import { UserRow } from '../types/models';
import { AppError } from '../utils/AppError';
import { createToken, toPublicUser } from '../utils/userMapper';
import { isValidEmail, optionalNullableString, requireString } from '../utils/validation';

/** POST /api/auth/register - create a regular member account. */
export async function register(req: Request, res: Response): Promise<void> {
  const username = requireString(req.body.username, 'Username', 30);
  const email = requireString(req.body.email, 'Email', 255).toLowerCase();
  const password = requireString(req.body.password, 'Password', 100);
  const fullName = optionalNullableString(req.body.full_name, 'Full name', 100) ?? null;

  if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) {
    throw new AppError(400, 'Username must be 3-30 characters using letters, numbers or underscores.');
  }

  if (!isValidEmail(email)) {
    throw new AppError(400, 'Please provide a valid email address.');
  }

  if (password.length < 8) {
    throw new AppError(400, 'Password must be at least 8 characters.');
  }

  const existingUsers = await queryRows<UserRow>(
    'SELECT id FROM users WHERE username = ? OR email = ? LIMIT 1',
    [username, email]
  );

  if (existingUsers.length > 0) {
    throw new AppError(409, 'That username or email is already registered.');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  // Role is always 'member'. Public registration can never create an admin.
  const result = await executeSql(
    `INSERT INTO users (username, email, password_hash, full_name, role)
     VALUES (?, ?, ?, ?, 'member')`,
    [username, email, passwordHash, fullName]
  );

  const newUsers = await queryRows<UserRow>('SELECT * FROM users WHERE id = ?', [result.insertId]);
  const user = newUsers[0];

  res.status(201).json({
    message: 'Account created successfully.',
    token: createToken(user),
    user: toPublicUser(user),
  });
}

/** POST /api/auth/login - log in with email (or username) and password. */
export async function login(req: Request, res: Response): Promise<void> {
  const identifier = requireString(req.body.email ?? req.body.username, 'Email', 255);
  const password = requireString(req.body.password, 'Password', 100);

  const users = await queryRows<UserRow>(
    'SELECT * FROM users WHERE email = ? OR username = ? LIMIT 1',
    [identifier.toLowerCase(), identifier]
  );

  const user = users[0];

  if (!user) {
    throw new AppError(401, 'Invalid email/username or password.');
  }

  const passwordMatches = await bcrypt.compare(password, user.password_hash);

  if (!passwordMatches) {
    throw new AppError(401, 'Invalid email/username or password.');
  }

  res.json({
    message: 'Logged in successfully.',
    token: createToken(user),
    user: toPublicUser(user),
  });
}

/** GET /api/auth/me - return the logged-in user's account. */
export async function getMe(req: Request, res: Response): Promise<void> {
  const users = await queryRows<UserRow>('SELECT * FROM users WHERE id = ?', [req.user!.id]);

  if (users.length === 0) {
    throw new AppError(404, 'Account not found.');
  }

  res.json({ user: toPublicUser(users[0]) });
}
