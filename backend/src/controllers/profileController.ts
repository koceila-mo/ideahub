import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { executeSql, queryRows } from '../config/database';
import { UserRow } from '../types/models';
import { AppError } from '../utils/AppError';
import { toPublicUser } from '../utils/userMapper';
import {
  isValidEmail,
  optionalNullableString,
  requireString,
} from '../utils/validation';

async function findUserById(userId: number): Promise<UserRow> {
  const users = await queryRows<UserRow>('SELECT * FROM users WHERE id = ?', [userId]);

  if (users.length === 0) {
    throw new AppError(404, 'Account not found.');
  }

  return users[0];
}

/** GET /api/profile - return the logged-in user's profile. */
export async function getProfile(req: Request, res: Response): Promise<void> {
  const user = await findUserById(req.user!.id);
  res.json({ user: toPublicUser(user) });
}

/** PUT /api/profile - update the logged-in user's profile fields. */
export async function updateProfile(req: Request, res: Response): Promise<void> {
  const user = await findUserById(req.user!.id);

  const newUsername =
    req.body.username === undefined
      ? user.username
      : requireString(req.body.username, 'Username', 30);

  const newEmail =
    req.body.email === undefined
      ? user.email
      : requireString(req.body.email, 'Email', 255).toLowerCase();

  const newFullName = optionalNullableString(req.body.full_name, 'Full name', 100);
  const newBio = optionalNullableString(req.body.bio, 'Bio', 1000);
  const newAvatarUrl = optionalNullableString(req.body.avatar_url, 'Avatar URL', 500);

  if (!/^[a-zA-Z0-9_]{3,30}$/.test(newUsername)) {
    throw new AppError(400, 'Username must be 3-30 characters using letters, numbers or underscores.');
  }

  if (!isValidEmail(newEmail)) {
    throw new AppError(400, 'Please provide a valid email address.');
  }

  const duplicateUsers = await queryRows<UserRow>(
    'SELECT id FROM users WHERE (username = ? OR email = ?) AND id <> ? LIMIT 1',
    [newUsername, newEmail, user.id]
  );

  if (duplicateUsers.length > 0) {
    throw new AppError(409, 'That username or email is already registered.');
  }

  await executeSql(
    `UPDATE users
     SET username = ?, email = ?, full_name = ?, bio = ?, avatar_url = ?
     WHERE id = ?`,
    [
      newUsername,
      newEmail,
      newFullName === undefined ? user.full_name : newFullName,
      newBio === undefined ? user.bio : newBio,
      newAvatarUrl === undefined ? user.avatar_url : newAvatarUrl,
      user.id,
    ]
  );

  const updatedUser = await findUserById(user.id);

  res.json({
    message: 'Profile updated successfully.',
    user: toPublicUser(updatedUser),
  });
}

/** PUT /api/profile/password - change the logged-in user's password. */
export async function changePassword(req: Request, res: Response): Promise<void> {
  const user = await findUserById(req.user!.id);
  const currentPassword = requireString(req.body.current_password, 'Current password', 100);
  const newPassword = requireString(req.body.new_password, 'New password', 100);

  if (newPassword.length < 8) {
    throw new AppError(400, 'New password must be at least 8 characters.');
  }

  const passwordMatches = await bcrypt.compare(currentPassword, user.password_hash);

  if (!passwordMatches) {
    throw new AppError(400, 'Current password is incorrect.');
  }

  const newPasswordHash = await bcrypt.hash(newPassword, 10);

  await executeSql('UPDATE users SET password_hash = ? WHERE id = ?', [
    newPasswordHash,
    user.id,
  ]);

  res.json({ message: 'Password changed successfully.' });
}
