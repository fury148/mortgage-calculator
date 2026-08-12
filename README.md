# Mortgage & Rental Property Tracker

Track a shared household mortgage — contributions, current balance, and a
projected payoff date — plus rent and expenses across multiple rental
properties. Multi-user: everyone in a household shares the same data.

## Getting the code

```bash
git clone https://github.com/fury148/mortgage-calculator.git
cd mortgage-calculator
```

## Local development

```bash
npm install
cp .env.example .env   # then edit DATABASE_URL to an absolute path and generate JWT_SECRET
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

### Option A: pull the prebuilt image (default)

`docker-compose.yml` uses the prebuilt
[`fury148/mortgage-calculator`](https://hub.docker.com/r/fury148/mortgage-calculator)
image from Docker Hub, so no build step is needed:

```bash
cp .env.example .env
# edit .env: set JWT_SECRET (openssl rand -base64 32)
docker compose up -d
```

Or run it directly without compose:

```bash
docker run -d \
  --name mortgage-calculator \
  -p 3000:3000 \
  -e JWT_SECRET="$(openssl rand -base64 32)" \
  -e DATABASE_URL="file:/data/app.db" \
  -v mortgage_data:/data \
  --restart unless-stopped \
  fury148/mortgage-calculator:latest
```

### Option B: build from source

To build a local image instead (e.g. after making code changes), replace
`image: fury148/mortgage-calculator:latest` in `docker-compose.yml` with
`build: .`, then:

```bash
cp .env.example .env
docker compose up --build -d
```

### Notes

The app listens on port 3000 and stores its SQLite database in the
`mortgage_data` named volume (mounted at `/data` inside the container), so
data persists across restarts / `docker compose down` + `up`. Migrations are
applied automatically on container start.

To stop (compose): `docker compose down` (add `-v` only if you intend to
delete all data). To stop (plain `docker run`): `docker stop mortgage-calculator
&& docker rm mortgage-calculator` (the named volume survives unless you also
`docker volume rm mortgage_data`).

## Tech stack

Next.js 14 (App Router, Server Components, API routes) + Prisma + SQLite +
jose (JWT auth) + Tailwind CSS. Ships as a single Docker container — the
SQLite database lives on a mounted volume, no separate database container
required.
