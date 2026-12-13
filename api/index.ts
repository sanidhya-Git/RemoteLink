/**
 * Vercel Serverless Function — catches all /api/* requests and delegates
 * them to the Express app.  Socket.IO is NOT initialised here; the socket/index.ts
 * module returns a silent no-op facade in its place, so every route that calls
 * getSocketServer().to().emit() becomes a no-op rather than throwing.
 *
 * Real-time events (pairing notifications, session events) require a persistent
 * server.  For the web client, polling GET /api/pairing/status/:requestId
 * provides the equivalent information without WebSockets.
 */
import 'dotenv/config'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createApp } from '../backend/src/app'

// createApp() is called once per warm Lambda instance and reused across
// invocations, keeping the Prisma connection pool alive between requests.
const app = createApp()

export default function handler(req: VercelRequest, res: VercelResponse) {
  // Express expects a standard Node.js IncomingMessage/ServerResponse — Vercel's
  // VercelRequest/VercelResponse are compatible, so the cast is safe.
  return app(req as unknown as Parameters<typeof app>[0], res as unknown as Parameters<typeof app>[1])
}
