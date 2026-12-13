# RemoteLink — Deployment Guide

Deploy the **web frontend + backend API** to Vercel for free, using your existing Neon PostgreSQL database.  
The Electron desktop app connects to the same deployed backend.

> **Important:** RustDesk's hbbs/hbbr relay servers are **not** deployed here — they require a persistent VPS.  
> RemoteLink's backend (device registry, pairing, auth) works fine on Vercel. Only screen-sharing traffic goes through RustDesk.

---

## Architecture Overview

```
Browser / Electron app
       │
       ▼
  Vercel (free tier)
  ├── web/dist/        ← React frontend (static)
  └── api/index.ts     ← Express API wrapped in a serverless function
       │
       ▼
  Neon PostgreSQL      ← device registry, pairing codes, sessions
       
  (separate, your VPS)
  └── RustDesk hbbs/hbbr   ← ID/relay server for screen sharing
```

**Socket.IO limitation:** Vercel serverless functions cannot hold persistent WebSocket connections.  
Real-time pairing notifications are therefore **not available** in the web client.  
The web `Connect` page polls `GET /api/pairing/status/:requestId` every 2.5 s instead.  
The Electron desktop app still uses Socket.IO when connecting to a local or VPS backend.

---

## Step 1 — Push to GitHub

```bash
git init                      # if not already a repo
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USER/remotelink.git
git push -u origin main
```

---

## Step 2 — Import Project into Vercel

1. Go to <https://vercel.com> → **Add New Project**
2. Import your GitHub repository
3. Set the following in the project settings:

| Setting | Value |
|---|---|
| **Framework Preset** | Other |
| **Root Directory** | `.` (project root, not a subdirectory) |
| **Build Command** | `npm run build:vercel` |
| **Output Directory** | `web/dist` |
| **Install Command** | `npm install` |

Vercel will also read these from `vercel.json` automatically — the UI values just confirm they match.

---

## Step 3 — Configure Neon PostgreSQL

If you haven't already:

1. Create a free database at <https://neon.tech>
2. In your Neon dashboard, copy the **Pooler connection string** (the hostname ends in `-pooler`):
   ```
   postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/dbname?sslmode=require&channel_binding=require
   ```
3. Run the schema migration **once** from your local machine:
   ```bash
   cd backend
   npx prisma db push
   ```

---

## Step 4 — Add Environment Variables in Vercel

In your Vercel project → **Settings → Environment Variables**, add:

| Variable | Example value | Notes |
|---|---|---|
| `NODE_ENV` | `production` | |
| `JWT_SECRET` | _(64-byte hex)_ | Run: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `DATABASE_URL` | _(Neon pooler URL)_ | Must be the `-pooler` hostname |
| `CORS_ORIGIN` | `https://your-app.vercel.app,file://,app://` | Comma-separated; include Electron's origin |
| `PAIRING_CODE_EXPIRY_MINUTES` | `5` | |
| `RATE_LIMIT_WINDOW_MS` | `900000` | 15 minutes |
| `RATE_LIMIT_MAX_REQUESTS` | `100` | |
| `PAIRING_RATE_LIMIT_MAX` | `10` | |
| `RUSTDESK_SERVER_HOST` | _(your VPS IP or domain, or empty)_ | Leave empty to use public RustDesk network |
| `VITE_BACKEND_URL` | _(leave empty)_ | Empty = same-origin relative URLs; correct for Vercel |

> **Security:** Never commit real secrets to your repo. All secrets go in Vercel's environment variable UI only.

---

## Step 5 — Deploy

Click **Deploy** in Vercel (or push a commit — Vercel deploys on every push to `main` automatically).

Watch the build log — it runs `npm run build:vercel` which does:
1. `tsc` on the shared types package
2. `tsc --noEmit` TypeScript check on the web package
3. `vite build` for the frontend

A clean build ends with `✓ built in X.XXs`.

---

## Step 6 — Verify the Deployment

Once deployed, your app URL is something like `https://remotelink-xyz.vercel.app`.

### 6a — Check the API health

```bash
curl https://remotelink-xyz.vercel.app/api/health
# Expected: {"status":"ok","timestamp":"..."}
```

### 6b — Register a test device

```bash
curl -X POST https://remotelink-xyz.vercel.app/api/devices/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","rustdeskId":"000000000","platform":"web"}'
# Expected: {"success":true,"data":{"device":{...},"token":"..."}}
```

### 6c — Open the web app

Navigate to `https://remotelink-xyz.vercel.app` in a browser.  
You should see the RemoteLink setup screen.

---

## Step 7 — Configure CORS for Electron

The Electron app sends requests from `file://` (Windows packaged) or `app://` (depending on build).  
Make sure your `CORS_ORIGIN` env var in Vercel includes both:

```
https://your-app.vercel.app,file://,app://
```

You can update env vars in Vercel without redeploying by clicking **Redeploy** after saving.

---

## Step 8 — Update the Electron App for Production

In your Electron project, set the backend URL before packaging:

**Option A — Build-time env var (recommended)**

Create `desktop/.env.production`:
```env
VITE_BACKEND_URL=https://your-app.vercel.app
```

The Zustand store picks this up via `import.meta.env.VITE_BACKEND_URL`.

**Option B — User-configurable**

Users can change the backend URL in the app → **Settings → Backend URL**.  
The default (`http://localhost:3001`) is fine for local dev; set it to the Vercel URL after deployment.

**To build the Electron installer:**
```bash
npm run build:desktop     # or: npm -w desktop run build
```

---

## Step 9 — RustDesk Infrastructure (optional)

RemoteLink's backend works without a self-hosted RustDesk server — devices will use the public  
RustDesk relay network by default.

If you want **private relay** (required for some corporate networks):

1. Provision a VPS (any Linux cloud provider — DigitalOcean, Hetzner, etc.)
2. Install RustDesk server: <https://rustdesk.com/docs/en/self-host/>
3. Set `RUSTDESK_SERVER_HOST` in Vercel to your VPS IP/domain
4. Configure RustDesk on each client machine to use your server

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `502 Bad Gateway` on `/api/*` | Vercel function crashed | Check **Functions** tab in Vercel logs |
| `PrismaClientInitializationError` | Wrong `DATABASE_URL` | Use the `-pooler` Neon URL, not the direct URL |
| `Origin X not allowed by CORS` | Missing origin in `CORS_ORIGIN` | Add the origin, redeploy |
| Web app stuck loading | Vite build failed | Check build log for TS errors |
| `401 Unauthorized` on API calls | JWT secret mismatch | Ensure `JWT_SECRET` is set in Vercel |
| Pairing never shows "approved" | Host is on Vercel (no Socket.IO push) | Web host must poll; Electron host gets push notifications |

---

## Known Limitations

- **No real-time push on web:** The web client polls for pairing status every 2.5 s. This means hosts using the web UI will not see incoming pairing request modals — only the Electron desktop app receives Socket.IO push events (when connected to a non-Vercel backend).
- **In-memory rate limiting:** Each Vercel Lambda instance has its own in-memory rate-limit counter. Under high traffic, different instances may each allow up to `PAIRING_RATE_LIMIT_MAX` requests before limiting kicks in.
- **Remote desktop requires RustDesk:** The web client can initiate connections and display the host's RustDesk ID + one-time password, but the actual screen-sharing session must be established in the RustDesk application.
