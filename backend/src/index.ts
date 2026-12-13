import 'dotenv/config'
import { createServer } from 'http'
import { createApp } from './app'
import { createSocketServer } from './socket'
import { prisma } from './lib/prisma'

const PORT = parseInt(process.env.PORT || '3001', 10)

async function main() {
  await prisma.$connect()
  console.log('Database connected')

  const app = createApp()
  const httpServer = createServer(app)
  createSocketServer(httpServer)

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`RemoteLink backend running on http://0.0.0.0:${PORT}`)
    console.log(`Environment: ${process.env.NODE_ENV}`)
  })

  process.on('SIGINT', async () => {
    await prisma.$disconnect()
    process.exit(0)
  })

  process.on('SIGTERM', async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
}

main().catch((err) => {
  console.error('Fatal startup error:', err)
  process.exit(1)
})
