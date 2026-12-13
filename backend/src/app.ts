import express, { NextFunction, Request, Response } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import devicesRouter from './routes/devices'
import pairingRouter from './routes/pairing'
import sessionsRouter from './routes/sessions'
import authorizedRouter from './routes/authorized'
import auditRouter from './routes/audit'
import signalRouter from './routes/signal'

export function createApp() {
  const app = express()

  app.use(helmet())

  // Support comma-separated list of allowed origins, e.g.
  // CORS_ORIGIN=https://remotelink.vercel.app,http://localhost:5173
  // Set CORS_ORIGIN=* to allow all origins (useful for Electron in production).
  const rawOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (Electron file://, curl, server-to-server)
        if (!origin) return callback(null, true)
        if (rawOrigins.includes('*') || rawOrigins.includes(origin)) {
          callback(null, true)
        } else {
          callback(new Error(`Origin ${origin} not allowed by CORS`))
        }
      },
      credentials: true,
    })
  )

  app.use(express.json({ limit: '1mb' }))

  // Global rate limiter — shared across all /api routes
  const limiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'),
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '2000'),
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many requests, please slow down.' },
  })
  app.use('/api', limiter)

  // Stricter rate limiter on the pairing routes to slow brute-force of 6-digit codes.
  // In Vercel serverless each warm Lambda has its own counter; effective limit scales
  // with concurrency. This is a known serverless limitation — documented in DEPLOYMENT.md.
  const pairingLimiter = rateLimit({
    windowMs: 60_000,
    max: parseInt(process.env.PAIRING_RATE_LIMIT_MAX || '50'),
    message: { success: false, error: 'Too many pairing attempts, please wait a moment.' },
    standardHeaders: true,
    legacyHeaders: false,
  })

  app.use('/api/devices', devicesRouter)
  app.use('/api/pairing', pairingLimiter, pairingRouter)
  app.use('/api/sessions', sessionsRouter)
  app.use('/api/authorized', authorizedRouter)
  app.use('/api/audit', auditRouter)
  app.use('/api/signal', signalRouter)

  app.get('/api/health', (_req, res) => {
    res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } })
  })

  app.use((_req, res) => {
    res.status(404).json({ success: false, error: 'Not found' })
  })

  // Global error handler — catches sync throws and next(err) calls from route handlers.
  // Express 4 async handlers that throw unhandled rejections bypass this; routes should
  // wrap awaits in try/catch and call next(err).
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[API error]', err)
    res.status(500).json({ success: false, error: 'Internal server error' })
  })

  return app
}
