import './platform'
import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { ThemeProvider } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'
import { theme } from '@renderer/theme'
import App from './App'
import './globals.css'
import { useStore } from '@renderer/store/useStore'

// Force backendUrl to the value baked in at build time (or same-origin as fallback).
// This overwrites any stale http://localhost:3001 value zustand-persist may have
// loaded from a previous session's localStorage.
const correctBackendUrl = (import.meta.env.VITE_BACKEND_URL as string) || window.location.origin
useStore.getState().setSettings({ backendUrl: correctBackendUrl })

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <HashRouter>
        <App />
      </HashRouter>
    </ThemeProvider>
  </React.StrictMode>
)
