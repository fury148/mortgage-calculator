# Mortgage & Rental Property Tracker

Track a shared household mortgage — contributions, current balance, and a
projected payoff date — plus rent and expenses across multiple rental
properties. Multi-user: everyone in a household shares the same data.

## Local development

```bash
npm install
cp .env.example .env   # then edit DATABASE_URL to an absolute path and generate NEXTAUTH_SECRET
npx prisma migrate dev
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Register the first
account (creates a household), then share the invite link on the Household
page so other members can join the same household.

Note: sqlite relative paths in `DATABASE_URL` are resolved differently by
the Prisma CLI and the Next.js runtime, so use an **absolute path** to avoid
ambiguity (see the comment in `.env.example`).

## Self-hosting with Docker

```bash
cp .env.example .env
# edit .env: set NEXTAUTH_SECRET (openssl rand -base64 32) and NEXTAUTH_URL
# to the address you'll access the app at
docker compose up --build -d
```

The app listens on port 3000 and stores its SQLite database in the
`mortgage_data` named volume (mounted at `/data` inside the container), so
data persists across `docker compose down` / `up`. Migrations are applied
automatically on container start.

To stop: `docker compose down` (add `-v` only if you intend to delete all data).

## Tech stack

Next.js (App Router) + Prisma + SQLite + NextAuth (Credentials) + Tailwind CSS.
