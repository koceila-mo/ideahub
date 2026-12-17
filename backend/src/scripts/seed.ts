import bcrypt from 'bcryptjs';
import { executeSql, pool, queryRows } from '../config/database';
import { env } from '../config/env';
import { IdeaRow, UserRow } from '../types/models';

async function ensureUser(
  username: string,
  email: string,
  password: string,
  fullName: string,
  role: 'member' | 'admin'
): Promise<UserRow> {
  const existingByEmail = await queryRows<UserRow>('SELECT * FROM users WHERE email = ?', [email]);

  if (existingByEmail.length > 0) {
    const existing = existingByEmail[0];
    const passwordHash = await bcrypt.hash(password, 10);

    await executeSql('UPDATE users SET role = ?, password_hash = ? WHERE id = ?', [
      role,
      passwordHash,
      existing.id,
    ]);

    return { ...existing, role, password_hash: passwordHash };
  }

  const existingByUsername = await queryRows<UserRow>('SELECT id FROM users WHERE username = ?', [
    username,
  ]);

  if (existingByUsername.length > 0) {
    throw new Error(`Username "${username}" is already used by another account.`);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const result = await executeSql(
    `INSERT INTO users (username, email, password_hash, full_name, bio, role)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      username,
      email,
      passwordHash,
      fullName,
      role === 'admin' ? 'IdeaHub administrator' : 'IdeaHub member',
      role,
    ]
  );

  const newUsers = await queryRows<UserRow>('SELECT * FROM users WHERE id = ?', [result.insertId]);
  return newUsers[0];
}

async function seedAdmin(): Promise<UserRow> {
  const admin = await ensureUser(
    env.adminUsername,
    env.adminEmail,
    env.adminPassword,
    'IdeaHub Admin',
    'admin'
  );

  console.log(`Admin account ready: ${admin.email}`);
  return admin;
}

async function seedDemoData(): Promise<void> {
  const ahmed = await ensureUser('ahmed', 'ahmed@ideahub.local', 'member12345', 'Ahmed', 'member');
  const sara = await ensureUser('sara', 'sara@ideahub.local', 'member12345', 'Sara', 'member');

  const existingDemoIdeas = await queryRows<IdeaRow>(
    "SELECT id FROM ideas WHERE user_id = ? AND title = 'Monthly Hackathon'",
    [ahmed.id]
  );

  if (existingDemoIdeas.length > 0) {
    console.log('Demo data already exists, skipping.');
    return;
  }

  const approvedResult = await executeSql(
    `INSERT INTO ideas
       (user_id, title, description, category, status, is_featured, published_at)
     VALUES (?, ?, ?, ?, 'approved', 0, NOW())`,
    [
      ahmed.id,
      'Monthly Hackathon',
      'A monthly club hackathon where members build small projects in teams.',
      'Event',
    ]
  );

  await executeSql(
    `INSERT INTO ideas (user_id, title, description, category, status)
     VALUES (?, ?, ?, ?, 'pending')`,
    [
      sara.id,
      'Linux Workshop',
      'A beginner-friendly workshop about installing and using Linux.',
      'Workshop',
    ]
  );

  await executeSql(
    `INSERT INTO ideas
       (user_id, title, description, category, status, rejection_reason)
     VALUES (?, ?, ?, ?, 'rejected', ?)`,
    [
      ahmed.id,
      'Tech Podcast',
      'A weekly podcast about technology news.',
      'Project',
      'Please add a budget and a list of planned episodes.',
    ]
  );

  // Unique (user_id, idea_id) prevents duplicate votes.
  await executeSql('INSERT IGNORE INTO votes (user_id, idea_id) VALUES (?, ?)', [
    ahmed.id,
    approvedResult.insertId,
  ]);
  await executeSql('INSERT IGNORE INTO votes (user_id, idea_id) VALUES (?, ?)', [
    sara.id,
    approvedResult.insertId,
  ]);

  await executeSql('INSERT INTO comments (user_id, idea_id, content) VALUES (?, ?, ?)', [
    sara.id,
    approvedResult.insertId,
    'Great idea!',
  ]);
  await executeSql('INSERT INTO comments (user_id, idea_id, content) VALUES (?, ?, ?)', [
    ahmed.id,
    approvedResult.insertId,
    'Thank you!',
  ]);

  console.log('Demo data inserted (users: ahmed / sara, password: member12345).');
}

async function runSeed(): Promise<void> {
  await seedAdmin();

  if (env.seedDemo) {
    await seedDemoData();
  }
}

runSeed()
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
