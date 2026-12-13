import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

const renderer = resolve(__dirname, '../desktop/src/renderer/src')
const sharedSrc = resolve(__dirname, '../shared/src')

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Re-use renderer source directly — only the files that differ (App, platform,
      // Setup, Connect, Settings) are overridden in web/src/.
      '@renderer': renderer,
      '@remotelink/shared': sharedSrc,
      '@shared': sharedSrc,
    },
  },
  define: {
    // Make VITE_BACKEND_URL injectable at build time (used by useStore default)
    'import.meta.env.VITE_BACKEND_URL': JSON.stringify(process.env.VITE_BACKEND_URL || ''),
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
})
