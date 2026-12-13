# RemoteLink

A secure Windows 11 remote desktop application that lets two computers on different networks connect via RustDesk's screen-sharing engine, with a custom pairing-code flow, host approval, persistent authorization, and instant revocation.

## Architecture

```
remotelink/
├── shared/      TypeScript types shared by backend and desktop
├── backend/     Node.js + Express + Socket.IO + SQLite (Prisma)
├── desktop/     Electron + React + Tailwind CSS (electron-vite)
└── infrastructure/  Docker Compose + VPS setup script
```

## Prerequisites

| Tool | Version | Purpose |
|---|---|---|
| Node.js | ≥ 20 LTS | Backend + build tooling |
| npm | ≥ 10 | Package management |
| RustDesk | Latest | Actual screen-sharing engine |
| Ubuntu VPS | 22.04+ | Self-hosted RustDesk + backend server |

### Install RustDesk on every Windows PC

Download from https://github.com/rustdesk/rustdesk/releases/latest

Install `rustdesk-<version>-x86_64.exe`. After installation RustDesk shows a 9-digit ID in its main window — you'll paste this into RemoteLink's setup screen.

## Local Development

### 1. Clone and install

```bash
git clone <repo>
cd remotelink
npm install          # installs all workspaces and builds shared/
```

### 2. Configure backend

```bash
cp .env.example backend/.env
# Edit backend/.env — set JWT_SECRET to a strong random string
```

### 3. Initialize database

```bash
cd backend
npx prisma db push
cd ..
```

### 4. Start both servers

```bash
npm run dev:backend   # starts API on http://localhost:3001
# In a second terminal:
npm run dev:desktop   # starts Electron app
```

On first launch, the app opens a Setup screen where you enter:
- **Device Name** — friendly name (e.g. "Home PC")
- **RustDesk ID** — click "Auto" to read it from RustDesk automatically
- **Backend URL** — `http://localhost:3001` for local dev

## Cross-Network Connection (requires VPS)

For two computers on different internet connections:

### 1. Deploy to Ubuntu VPS

```bash
# On your Ubuntu VPS (as root):
scp infrastructure/docker-compose.yml root@your-vps:/opt/remotelink/
scp infrastructure/setup.sh root@your-vps:/tmp/

ssh root@your-vps
chmod +x /tmp/setup.sh && /tmp/setup.sh
```

This starts:
- **RemoteLink backend** on port 3001
- **RustDesk hbbs** (ID server) on ports 21115–21116
- **RustDesk hbbr** (relay) on port 21117

### 2. Configure both PCs

In RemoteLink → Settings:
- **Backend URL**: `http://YOUR-VPS-IP:3001`
- **RustDesk Server Host**: `YOUR-VPS-IP`

Click "Save Settings" — this writes the RustDesk config file so the RustDesk client uses your server.

### Required VPS firewall ports

| Port | Protocol | Purpose |
|---|---|---|
| 3001 | TCP | RemoteLink backend API + WebSocket |
| 21115 | TCP | RustDesk NAT type test |
| 21116 | TCP+UDP | RustDesk ID server (hbbs) |
| 21117 | TCP | RustDesk relay (hbbr) |
| 21118 | TCP | RustDesk websocket |

## Two-PC Remote Desktop Walkthrough

### On PC A (host — the computer to be controlled):

1. Launch RemoteLink → complete setup with your RustDesk ID
2. Go to **My Devices** → click **Start RustDesk Server** → click **Generate Pairing Code**
3. A 6-digit code appears (valid 5 minutes)
4. Wait — a notification will appear when PC B requests to connect

### On PC B (client — the computer doing the controlling):

1. Launch RemoteLink → complete setup with your RustDesk ID
2. Go to **Connect to PC** → enter the 6-digit code from PC A → click **Connect**
3. Wait for host approval

### On PC A (host — approve the request):

A modal appears: **"Client PC wants to connect"**
- Optionally check **"Remember this device"** for future passwordless reconnects
- Click **Approve**
- RemoteLink generates a one-time RustDesk password, starts the RustDesk server, and sends the credentials to PC B via the backend

### On PC B:

RustDesk launches automatically and connects to PC A's screen. You have full keyboard and mouse control.

### Disconnect:

- **PC A (host)**: Dashboard → Active Sessions → **Disconnect Now**
- **PC B (client)**: Close the RustDesk window

## Remember This Device / Persistent Authorization

When the host checks "Remember this device" on approval:
- An `AuthorizedDevice` record is created in the database
- The device appears in **Authorized Devices**
- Future connections from that device skip the manual pairing-code step (backend identifies it by device token)
- The host can revoke access at any time with the **Revoke Access** button, which:
  1. Marks the authorization inactive immediately
  2. Terminates all active sessions with that device
  3. Sends a Socket.IO event to the client telling it the session ended
  4. Prevents future reconnections

## Security Implementation

| Feature | Implementation |
|---|---|
| Device tokens | JWT (HS256), stored in Windows Credential Manager via `keytar` |
| Pairing codes | 6-digit random, 5-minute expiry, single-use |
| Rate limiting | 100 req/15 min global; 10/min on pairing endpoints |
| Transport security | HTTPS/WSS in production (reverse-proxy TLS termination) |
| Session passwords | Random 16-char alphanumeric, generated fresh per session |
| Audit logs | Every action logged with device ID, action, details, IP |
| Input validation | All endpoints validated with Zod schemas |
| SQL injection | Prisma parameterized queries throughout |
| Host approval | Every connection requires explicit host approval (no silent access) |

## Build Windows Installer

```bash
cd desktop
npm run package
# → release/RemoteLink-Setup-1.0.0.exe
```

The NSIS installer creates a desktop shortcut, Start Menu entry, and uninstaller.

## Backend Production Deployment

```bash
cd backend
npm run build         # compiles TypeScript to dist/
# Then use docker-compose or PM2:
NODE_ENV=production DATABASE_URL="file:/data/prod.db" JWT_SECRET="your-secret" node dist/index.js
```

## Limitations and Notes

### RustDesk ID Server Key

By default, the self-hosted hbbs generates a keypair on first run. After it starts, check:
```bash
docker exec -it <hbbs-container> cat /root/id_ed25519.pub
```
This key ensures clients only connect to your server. For production, configure it in the RustDesk client via Settings → Network → Key.

### Unattended Access

Enabling "Unattended Access" in Security settings lets authorized devices connect without host approval. However, the host's PC must still have:
- RustDesk running (either as a service or started via RemoteLink)
- RemoteLink's RustDesk server component active

For a full always-on host, install RustDesk as a Windows service: `rustdesk.exe --install-service`

### RustDesk --password flag

`rustdesk.exe --password <pass>` sets the permanent access password in RustDesk. RemoteLink sets this to a fresh random value before each approved session, then changes it again after the session ends (via the next approve call), preventing replay attacks.

### Licensing

RustDesk is licensed under AGPL-3.0. For commercial use in a closed product you must comply with AGPL terms (source disclosure) or obtain a commercial license from RustDesk. RemoteLink itself is MIT licensed.

## Troubleshooting

| Problem | Solution |
|---|---|
| "RustDesk not found" | Download and install from rustdesk.com; or browse to custom path in Settings |
| Cannot auto-detect RustDesk ID | Open RustDesk manually, copy the ID shown, paste it in Setup |
| Pairing code invalid | Codes expire in 5 minutes. Generate a new one. |
| Connection approved but RustDesk doesn't open | Check RustDesk is installed; check Windows firewall isn't blocking it |
| Backend unreachable | Ensure the backend is running and the URL in Settings is correct |
| Cross-network not working | Confirm VPS ports 21115–21118 are open; check RustDesk Server Host is set |

## Socket.IO Events Reference

| Event | Direction | Payload |
|---|---|---|
| `pairing:new_request` | Server → Host | `{requestId, clientId, clientName, ...}` |
| `pairing:approved` | Server → Client | `{rustdeskHostId, rustdeskPassword, sessionId, serverHost}` |
| `pairing:rejected` | Server → Client | `{requestId, reason}` |
| `session:ended` | Server → Both | `{sessionId}` |
| `authorization:revoked` | Server → Client | `{authorizationId, hostName}` |
