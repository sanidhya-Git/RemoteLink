import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

const sharedSrc = resolve(__dirname, '..', 'shared', 'src')

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin({ exclude: ['@remotelink/shared'] })],
    resolve: {
      alias: {
        '@remotelink/shared': sharedSrc,
        '@shared': sharedSrc,
      },
    },
    build: {
      rollupOptions: {
        external: ['keytar'],
      },
    },
  },
  preload: {
    plugins: [externalizeDepsPlugin({ exclude: ['@remotelink/shared'] })],
    resolve: {
      alias: {
        '@remotelink/shared': sharedSrc,
        '@shared': sharedSrc,
      },
    },
  },
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve(__dirname, 'src', 'renderer', 'src'),
        '@remotelink/shared': sharedSrc,
        '@shared': sharedSrc,
      },
    },
    plugins: [react()],
  },
})
