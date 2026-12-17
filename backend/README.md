# IdeaHub Backend

Express + TypeScript + MySQL API for the IdeaHub community idea platform.

## Run

Requirements: Node.js 18+ and MySQL 8+.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create your environment file and fill in `DB_USER`, `DB_PASSWORD` and `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```
3. Create the database and tables:
   ```bash
   npm run db:setup
   ```
4. Create the admin account (set `SEED_DEMO=true` in `.env` first if you also want sample data):
   ```bash
   npm run seed
   ```
5. Start the development server:
   ```bash
   npm run dev
   ```

API runs at `http://localhost:3000/api` (health check: `/api/health`).

For production: `npm run build` then `npm start`.

## Default accounts

- Admin: `admin@ideahub.local` / `admin12345`
- Demo members (when `SEED_DEMO=true`): `ahmed` / `member12345`, `sara` / `member12345`
