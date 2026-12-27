# Deploying the CVSH MAG coming-soon page on Coolify (VPS) — the playbook

This is the full click-by-click guide for putting the waiting page on `cvshmag.com`
with Coolify on the VPS (the production setup). The README has the short version;
this file has every field, the Cloudflare part, how to check it worked, and the fixes
for the things that have gone wrong on this server before.

The app is a Next.js 14 server (not a static site) with a local SQLite file, packed
as a Docker image in this repo (`Dockerfile` at the root). It needs one small Node
container and a persistent disk. **No environment variables are required.**

---

## 0. Before you start

- Coolify is installed and reachable on the VPS (you're logged in to its dashboard).
- The repo `therzzzn/nextjs-notion-waitlist-template-cvshglobal` is on GitHub and
  **public** — so Coolify can clone it without a GitHub App or token.
- You know the VPS's public IP address.
- `cvshmag.com` is on Cloudflare DNS.
- Note: at the time of writing `cvshmag.com` answers **Cloudflare 400 "Invalid URL"** —
  the domain is not serving anything yet. Step 4 replaces/fixes that.

---

## 1. Create the application in Coolify

1. Open Coolify → your project (or create one, e.g. `cvsh-mag`).
2. **+ Add Resource** → **Git Repository** → **Public Repository**.
3. Repository URL: `https://github.com/therzzzn/nextjs-notion-waitlist-template-cvshglobal`
4. Branch: `yoda` (the default branch; it and `cvsh-coming-soon` are the same commit).
5. **Build Pack**: `Dockerfile` (not Nixpacks).
6. Click **Check repository** / **Continue**.
7. On the Configuration page set:
   - **Name**: `cvshmag-coming-soon`
   - **Ports Exposes**: `3000` (the image listens on 3000)
   - **Domains**: `https://cvshmag.com` (and add `https://www.cvshmag.com` if you want www)
   - **Base Directory**: `/` (leave empty)
8. Do **not** change the Start Command or the Dockerfile settings.

> Coolify's domain field sometimes fails to save or builds a broken Traefik label.
> After saving, **refresh the page and check the domain is still there**. If it is
> not, or the site later shows "no available server" / "404 from Traefik": delete the
> domain field, Save, wait 10 seconds, type the domain again, Save, refresh to confirm,
> then Redeploy. If it still fails, on the VPS run `docker restart coolify-proxy`
> and try once more. (This is the same Traefik-label quirk Ghost hit on this server.)

---

## 2. Persistent storage (do not skip)

The waiting list lives in a SQLite file at `/app/data/waitlist.db` inside the container.
Without a volume it is lost on every redeploy.

1. In the app → **Persistent Storage** (or **Storages**).
2. **+ Add**:
   - **Name**: `cvshmag-waitlist-data` (anything)
   - **Mount Path**: `/app/data`
   - Type: Volume
3. Save.

The Dockerfile declares `VOLUME /app/data`, so the mount path must be `/app/data`.
No other folder needs a volume.

---

## 3. Environment variables

None needed. `PORT=3000`, `HOSTNAME=0.0.0.0` and `WAITLIST_DB_PATH=/app/data/waitlist.db`
are already set in the image.

Optional: add `WAITLIST_DB_PATH=/app/data/waitlist.db` yourself on the
**Environment Variables** tab if you want it visible in Coolify — the value is the
same as the default.

---

## 4. Point cvshmag.com at the VPS (Cloudflare)

1. In Cloudflare → **DNS** → **Records**, find the record for `cvshmag.com`.
   Right now it sends visitors to a dead origin (hence the 400 Invalid URL) — remove
   whatever `cvshmag.com` / `www` record points somewhere else.
2. Add an **A** record:
   - Name: `@` (this is `cvshmag.com`)
   - Content: **the VPS public IP**
   - Proxy status: **DNS only** (grey cloud) for the first deploy — this lets
     Coolify's Traefik get the Let's Encrypt certificate.
   - TTL: Auto.
3. (If you add `www`: a CNAME `www` → `cvshmag.com`, same proxy status.)
4. Wait a minute or two, then **Deploy** the app in Coolify (big **Deploy** button).
5. Watch the deployment log until it finishes. First deploy takes a couple of minutes
   (installs npm packages and builds the Next app; the SQLite native module is built
   during the image build).
6. Once the site loads on `https://cvshmag.com` with a padlock, you may optionally
   turn the Cloudflare proxy back **on (orange cloud)**: then set Cloudflare
   **SSL/TLS → Overview → Encryption mode: Full** (not Flexible, not Full strict).

> If Let's Encrypt fails the first time, it is almost always because the DNS record
> is still proxied or still points somewhere else. Set the A record to the VPS IP,
> DNS-only, save, wait 2–5 minutes, and Redeploy.

---

## 5. Check that it worked

1. Open **https://cvshmag.com** — you should see the black CVSH MAG page with the
   waiting-list form.
2. Open **https://cvshmag.com/api/health** — it should say `{"status":"ok"}`.
3. Submit a test signup on the page (name + email).
4. In Coolify → your app → **Terminal** (or `docker exec -it <container> sh` on the VPS) run:

   ```bash
   node scripts/export-waitlist.mjs
   ```

   Your test signup should be printed as a CSV row. (Add `--out /app/data/waitlist.csv`
   to write a file instead.)
5. Redeploy the app once (Redeploy / or wait for a git push) and check the same row is
   still there after the restart — that proves the volume is mounted right.

---

## 6. Putting updates live — deploy on every GitHub push

The app has no admin/content to edit — the page code is in GitHub. To make a push
deploy the site automatically, wire the Coolify app to GitHub **once**:

**Option A — the webhook (works on the public repo, no GitHub App needed):**

1. In Coolify → your app → **Webhooks** tab. Copy the **GitHub webhook URL**
   (the `…/webhooks/source/github/events/…` one, not the Manual Deploy URL).
2. On GitHub → repo → **Settings → Webhooks → Add webhook**:
   - **Payload URL**: paste the Coolify URL
   - **Content type**: `application/json`
   - **Which events?**: "Just the push event"
   - keep **Active** ticked → **Add webhook** (GitHub sends a ping — Coolify answers it)
3. That is it. Every push to the branch Coolify is set to (`yoda`, or
   `cvsh-coming-soon` — the branch configured in step 1.7) rebuilds and restarts the app.

**Option B — Coolify GitHub App (optional, for all repos at once):**
Coolify → **Sources** → **GitHub App** → follow the wizard, pick the repo; Coolify then
deploys automatically on push with no per-repo webhook to paste.

After either, test it: make any small commit (or ask Isaac to), watch the deployment
run by itself. The redeploy rebuilds the image and restarts the container; the waitlist
file stays in the `/app/data` volume, so signups survive every deploy.

**Which GitHub account holds the repo?** As of 2026-12-26 there is no CVSH GitHub
organisation — the repo lives under the personal account
[`therzzzn/nextjs-notion-waitlist-template-cvshglobal`](https://github.com/therzzzn/nextjs-notion-waitlist-template-cvshglobal)
(public). If it is moved under an organisation later, just re-check the webhook URL on
that account's repo settings. Coolify can also clone from a Codeberg repo
(the CVSH Codeberg org is `codeberg.org/cvsh`; the Elysian theme itself is on Codeberg
under `rzzzn`) — the same Dockerfile playbook applies, point the app at the Codeberg URL.

Rolling back: in GitHub, `git revert` the bad commit (or ask Isaac to), then push — the
webhook redeploys. Coolify's **Deployments** list also lets you redeploy an earlier
successful build by hand.

---

## 7. Getting the list out / backups

From Coolify's app **Terminal** (or `docker exec` on the VPS):

```bash
# print every signup as CSV
node scripts/export-waitlist.mjs

# or write a file into the mounted volume
node scripts/export-waitlist.mjs --out /app/data/waitlist.csv
```

Then copy it out from the VPS:

```bash
docker cp <container-name>:/app/data/waitlist.csv ./cvshmag-waitlist.csv
```

The raw database is the single file `waitlist.db` inside that volume — back it up by
copying it (or just export the CSV) after big pushes to the list.

---

## 8. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| "No available server" / Traefik 404 / 502 | Coolify's domain label didn't generate. Remove + re-add the domain (save twice and verify it stuck), Redeploy; if still stuck run `docker restart coolify-proxy` on the VPS. |
| Cloudflare "400 Invalid URL" | A DNS record / redirect rule is sending `cvshmag.com` somewhere that returns that. Replace the record with the A record to the VPS IP (step 4). |
| Certificate warning / "not secure" | DNS still proxied or not yet pointing at the VPS; set DNS-only, wait, Redeploy. If proxied, Cloudflare SSL mode must be **Full** (not Flexible). |
| Deploy build fails at `npm ci` / better-sqlite3 | Check the build log on Coolify; the image needs to pull `node:24-bookworm-slim` from Docker Hub. Retry the deploy. |
| Container restarts / is unhealthy | Check the deployment log; hit `/api/health`. The healthcheck runs `node -e fetch(...)` against `/api/health` inside the container. |
| Signup POST returns 500 | The `/app/data` volume is missing or not writable by the container user (`node`, uid 1000). Re-add the storage to `/app/data` and Redeploy. |
| Site shows the old template / wrong page | Wrong branch selected (must be `yoda` or `cvsh-coming-soon`) or old build; Redeploy. |
| Forgot the volume | Re-add it BEFORE real signups: without `/app/data` every redeploy starts an empty list. |

Rule of thumb: **one instance only** — the waitlist is one SQLite file, so don't
scale the app to multiple replicas in Coolify.

---

## 9. Quick reference — the values Coolify needs

| Field | Value |
|---|---|
| Repository | `https://github.com/therzzzn/nextjs-notion-waitlist-template-cvshglobal` |
| Branch | `yoda` (same as `cvsh-coming-soon`) |
| Build Pack | `Dockerfile` |
| Port | `3000` |
| Domain | `https://cvshmag.com` |
| Volume mount | `/app/data` |
| Env vars | none (optional `WAITLIST_DB_PATH=/app/data/waitlist.db`) |
| Health check | `GET /api/health` → `{"status":"ok"}` |
| Export list | `node scripts/export-waitlist.mjs` (in the container Terminal) |
