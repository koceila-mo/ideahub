# IdeaHub Frontend

Plain React + TypeScript + React Router, built with Vite.

## Run

Requirements: Node.js 18+. The backend must be running on `http://localhost:3000`.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create the environment file:
   ```bash
   cp .env.example .env
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

Open the URL Vite prints (usually `http://localhost:5173`).

## Build

```bash
npm run build
npm run preview
```

## Accounts

Use the accounts created by the backend seed:

- Admin: `admin@ideahub.local` / `admin12345`
- Demo members (if `SEED_DEMO=true`): `ahmed` / `member12345`, `sara` / `member12345`
