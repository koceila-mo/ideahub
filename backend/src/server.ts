import { app } from './app';
import { pool } from './config/database';
import { env } from './config/env';

async function startServer(): Promise<void> {
  // Fail early if the database settings are wrong.
  await pool.query('SELECT 1');

  app.listen(env.port, () => {
    console.log(`IdeaHub backend running at http://localhost:${env.port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
