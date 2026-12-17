import dotenv from 'dotenv';

dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 3000),

  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',

  dbHost: process.env.DB_HOST ?? '127.0.0.1',
  dbPort: Number(process.env.DB_PORT ?? 3306),
  dbUser: process.env.DB_USER ?? 'root',
  dbPassword: process.env.DB_PASSWORD ?? '',
  dbName: process.env.DB_NAME ?? 'ideahub',

  corsOrigin: process.env.CORS_ORIGIN ?? '*',

  adminUsername: process.env.ADMIN_USERNAME ?? 'admin',
  adminEmail: process.env.ADMIN_EMAIL ?? 'admin@ideahub.local',
  adminPassword: process.env.ADMIN_PASSWORD ?? 'admin12345',
  seedDemo: (process.env.SEED_DEMO ?? 'false').toLowerCase() === 'true',
};
