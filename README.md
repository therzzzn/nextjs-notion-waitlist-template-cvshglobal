# CVSH MAG — Coming Soon

The coming-soon waitlist page for [cvshmag.com](https://cvshmag.com), the home of **CVSH MAG**.

> A curated lens of art, music, fashion, and culture.

Built with Next.js 14 (App Router), Tailwind CSS, shadcn/ui-style components, framer-motion, and a local SQLite database. Signups need **no third-party account, no API key, and no environment variables**.

## Getting started

Requires Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

Copy `.env.example` to `.env.local` only if you want to move the database file:

```bash
cp .env.example .env.local
```

| Variable           | Default              | Purpose                                                                                                                               |
| ------------------ | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `WAITLIST_DB_PATH` | `./data/waitlist.db` | Optional path to the SQLite database file. Relative paths resolve from the project root. The default `data/` directory is gitignored. |

The app starts and accepts signups with zero environment variables set.

## Reading the waitlist

```bash
# Print all signups as CSV to stdout
npm run export:waitlist

# Write CSV to a file instead
npm run export:waitlist -- --out waitlist.csv
```

The CSV columns are `id,name,email,created_at`. The database lives at `WAITLIST_DB_PATH` (default `./data/waitlist.db`).

## Verify the flow

```bash
npm run verify
```

This builds the production app, starts it on a free localhost port with a temporary database, and checks:

- `GET /` returns 200 and displays CVSH MAG with no template leftovers.
- A valid `POST /api/waitlist` returns 200 and stores the row in SQLite.
- A duplicate email is handled without creating another row.
- Invalid, empty, and oversized submissions are rejected and not stored.
- The honeypot is silently accepted and not stored.
- Per-IP rate limiting returns 429.
- `npm run export:waitlist` prints the stored signup as CSV.

## Deploy on Coolify

Full click-by-click playbook for the VPS (Coolify + Cloudflare DNS + verification + troubleshooting): **[docs/COOLIFY-DEPLOY.md](docs/COOLIFY-DEPLOY.md)**.

The repo ships a multi-stage `Dockerfile` (Next.js standalone output, non-root user, port 3000) and a `docker-compose.yml` for a local stand-in.

Local stand-in:

```bash
docker compose up -d --build   # http://localhost:3000
```

Production on Coolify:

1. Push the repo and deploy the branch you want live (`yoda`, or `cvsh-coming-soon` — they are the same commit).
2. In Coolify: **New Resource → Git Repository** → pick the repo and branch → set **Build Pack** to `Dockerfile`.
3. Set the container port to `3000` (the app listens on `0.0.0.0:3000`; the image `EXPOSE`s 3000).
4. Add **persistent storage**: mount a volume at `/app/data`. The SQLite file lives at `/app/data/waitlist.db`, so signups survive redeploys. No env vars are required; `WAITLIST_DB_PATH` defaults to that path inside the image.
5. Add the domain `cvshmag.com` to the resource. Coolify's Traefik handles HTTPS automatically. If DNS for the domain is proxied through Cloudflare, set the record to **DNS only** (grey cloud) at least for the first deploy so the Let's Encrypt challenge can complete, and keep Cloudflare SSL/TLS mode at **Full** (or Full strict) if you re-enable the proxy later.

Export the waitlist from the running container (Coolify terminal, or `docker exec` on the host):

```bash
# Print CSV to stdout
node scripts/export-waitlist.mjs

# Or write a CSV file and copy it out
node scripts/export-waitlist.mjs --out /app/data/waitlist.csv
docker cp <container>:/app/data/waitlist.csv ./waitlist.csv
```

## Scripts

| Script                    | Purpose                                       |
| ------------------------- | --------------------------------------------- |
| `npm run dev`             | Start the development server.                 |
| `npm run build`           | Create a production build.                    |
| `npm run start`           | Serve the production build.                   |
| `npm run lint`            | Run ESLint.                                   |
| `npm run verify`          | Build and run the end-to-end localhost check. |
| `npm run export:waitlist` | Print or write every signup as CSV.           |

## Signup API

`POST /api/waitlist` accepts JSON:

```json
{ "name": "Ada Lovelace", "email": "ada@example.com" }
```

- Names are trimmed/normalized and limited to 80 characters.
- Emails are normalized to lowercase, validated, limited to 254 characters, and unique (case-insensitive).
- Duplicate emails return 200 with `"duplicate": true` and a friendly message; no second row is created.
- Invalid input returns 400, oversized bodies return 413, and rate limiting returns 429.
- A hidden `website` honeypot field is silently accepted without storing the submission.
- Rate limiting is in-process and per IP (10 requests per minute); it resets when the server restarts.
