import { useEffect, useRef } from 'react'
import { useStore } from '../store/useStore'
import type { PairingRequest } from '@remotelink/shared'

const POLL_MS = 5000

// No longer used — kept so any stale import doesn't break
export function getSocket() { return null }

export function useSocket() {
  const { token, settings, addPendingRequest, setConnectedToServer } = useStore()
  const seenIds = useRef<Set<string>>(new Set())

  useEffect(() => {
    if (!token) return

    // Mark as "connected" once we have a token — no persistent socket needed
    setConnectedToServer(true)

    let active = true

    async function poll() {
      if (!active) return
      try {
        const res = await fetch(`${settings.backendUrl}/api/pairing/pending`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok || !active) return
        const json = await res.json()
        for (const req of (json.data ?? []) as PairingRequest[]) {
          if (!seenIds.current.has(req.requestId)) {
            seenIds.current.add(req.requestId)
            addPendingRequest(req)
          }
        }
      } catch {}
    }

    poll()
    const id = setInterval(poll, POLL_MS)

    return () => {
      active = false
      clearInterval(id)
      setConnectedToServer(false)
    }
  }, [token, settings.backendUrl])
}
