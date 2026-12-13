import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { Monitor, MonitorOff, Wifi, WifiOff, AlertCircle, Loader2 } from 'lucide-react'
import { useStore } from '../store/useStore'
import { createPeer } from '../lib/webrtc'

type ConnState = 'connecting' | 'connected' | 'disconnected' | 'failed'

type InputMsg =
  | { type: 'init'; width: number; height: number }
  | { type: 'mousemove'; x: number; y: number }
  | { type: 'mousedown'; button: string; x: number; y: number }
  | { type: 'mouseup'; button: string }
  | { type: 'keydown'; key: string; modifiers: string[] }
  | { type: 'keyup'; key: string }
  | { type: 'scroll'; dx: number; dy: number }

type SignalItem = { id: string; type: string; payload: string }

export default function RemoteDesktop() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const [searchParams] = useSearchParams()
  const role = searchParams.get('role') as 'host' | 'client' | null
  const navigate = useNavigate()
  const { settings, token } = useStore()

  const videoRef = useRef<HTMLVideoElement>(null)
  const peerRef = useRef<RTCPeerConnection | null>(null)
  const dataChannelRef = useRef<RTCDataChannel | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const hostScreenRef = useRef({ width: 1920, height: 1080 })
  const iceQueueRef = useRef<RTCIceCandidateInit[]>([])
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const [connState, setConnState] = useState<ConnState>('connecting')
  const [error, setError] = useState<string | null>(null)
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    if (connState !== 'connected') return
    const id = setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [connState])

  function fmt(secs: number) {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  // ---- Signal helpers ----
  async function postSignal(type: string, payload: string) {
    await fetch(`${settings.backendUrl}/api/signal/${sessionId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ type, payload }),
    }).catch(() => {})
  }

  async function getSignals(from: 'host' | 'client'): Promise<SignalItem[]> {
    try {
      const res = await fetch(`${settings.backendUrl}/api/signal/${sessionId}?from=${from}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      const json = await res.json()
      return (json.data ?? []) as SignalItem[]
    } catch {
      return []
    }
  }

  // ---- Input injection (host role) ----
  const injectInput = useCallback(async (msg: InputMsg) => {
    const api = window.api?.input
    if (!api) return
    switch (msg.type) {
      case 'mousemove': api.mouseMove(msg.x, msg.y); break
      case 'mousedown': api.mouseMove(msg.x, msg.y); api.mouseDown(msg.button); break
      case 'mouseup': api.mouseUp(msg.button); break
      case 'keydown': api.keyDown(msg.key); break
      case 'keyup': api.keyUp(msg.key); break
      case 'scroll': api.scroll(msg.dx, msg.dy); break
    }
  }, [])

  // ---- Input forwarding (client role) ----
  const sendInput = useCallback((msg: InputMsg) => {
    const ch = dataChannelRef.current
    if (ch?.readyState === 'open') ch.send(JSON.stringify(msg))
  }, [])

  const onMouseMove = useCallback((e: React.MouseEvent<HTMLVideoElement>) => {
    const v = videoRef.current; if (!v) return
    const r = v.getBoundingClientRect()
    const sx = hostScreenRef.current.width / r.width
    const sy = hostScreenRef.current.height / r.height
    sendInput({ type: 'mousemove', x: Math.round((e.clientX - r.left) * sx), y: Math.round((e.clientY - r.top) * sy) })
  }, [sendInput])

  const onMouseDown = useCallback((e: React.MouseEvent<HTMLVideoElement>) => {
    e.preventDefault()
    const v = videoRef.current; if (!v) return
    const r = v.getBoundingClientRect()
    const sx = hostScreenRef.current.width / r.width
    const sy = hostScreenRef.current.height / r.height
    const btn = e.button === 2 ? 'right' : e.button === 1 ? 'middle' : 'left'
    sendInput({ type: 'mousedown', button: btn, x: Math.round((e.clientX - r.left) * sx), y: Math.round((e.clientY - r.top) * sy) })
  }, [sendInput])

  const onMouseUp = useCallback((e: React.MouseEvent<HTMLVideoElement>) => {
    sendInput({ type: 'mouseup', button: e.button === 2 ? 'right' : e.button === 1 ? 'middle' : 'left' })
  }, [sendInput])

  const onKeyDown = useCallback((e: React.KeyboardEvent<HTMLVideoElement>) => {
    e.preventDefault()
    const mods: string[] = []
    if (e.ctrlKey) mods.push('control')
    if (e.altKey) mods.push('alt')
    if (e.shiftKey) mods.push('shift')
    if (e.metaKey) mods.push('command')
    sendInput({ type: 'keydown', key: e.key.toLowerCase(), modifiers: mods })
  }, [sendInput])

  const onKeyUp = useCallback((e: React.KeyboardEvent<HTMLVideoElement>) => {
    sendInput({ type: 'keyup', key: e.key.toLowerCase() })
  }, [sendInput])

  const onWheel = useCallback((e: React.WheelEvent<HTMLVideoElement>) => {
    sendInput({ type: 'scroll', dx: Math.round(e.deltaX), dy: Math.round(e.deltaY) })
  }, [sendInput])

  async function flushIceQueue(peer: RTCPeerConnection) {
    for (const c of iceQueueRef.current) {
      try { await peer.addIceCandidate(new RTCIceCandidate(c)) } catch {}
    }
    iceQueueRef.current = []
  }

  function disconnect() {
    if (pollRef.current) clearInterval(pollRef.current)
    peerRef.current?.close()
    streamRef.current?.getTracks().forEach((t) => t.stop())
    // Best-effort: tell server session ended
    fetch(`${settings.backendUrl}/api/sessions/${sessionId}/end`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {})
    navigate('/', { replace: true })
  }

  useEffect(() => {
    if (!sessionId || !role) { navigate('/', { replace: true }); return }
    if (!token) return

    let mounted = true
    const peer = createPeer()
    peerRef.current = peer

    peer.onconnectionstatechange = () => {
      if (!mounted) return
      const s = peer.connectionState
      if (s === 'connected') {
        setConnState('connected')
        // Stop polling once WebRTC is up — peer-to-peer takes over
        if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null }
      } else if (s === 'disconnected') setConnState('disconnected')
      else if (s === 'failed') setConnState('failed')
    }

    // ---- Host init ----
    async function initHost() {
      let stream: MediaStream
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
        if (!mounted) { stream.getTracks().forEach((t) => t.stop()); return }
        streamRef.current = stream
      } catch (err) {
        if (mounted) setError(`Screen capture failed: ${err}`)
        return
      }

      for (const track of stream.getTracks()) peer.addTrack(track, stream)

      const dc = peer.createDataChannel('input', { ordered: true })
      dataChannelRef.current = dc
      dc.onopen = () => {
        dc.send(JSON.stringify({ type: 'init', width: screen.width, height: screen.height } as InputMsg))
      }
      dc.onmessage = (e) => {
        try { injectInput(JSON.parse(e.data) as InputMsg) } catch {}
      }

      peer.onicecandidate = ({ candidate }) => {
        if (candidate) {
          postSignal('ice', JSON.stringify({ candidate: candidate.candidate, sdpMid: candidate.sdpMid, sdpMLineIndex: candidate.sdpMLineIndex }))
        }
      }

      let offerSent = false

      pollRef.current = setInterval(async () => {
        if (!mounted) return
        const signals = await getSignals('client')
        for (const sig of signals) {
          if (sig.type === 'ready' && !offerSent) {
            offerSent = true
            try {
              const offer = await peer.createOffer()
              await peer.setLocalDescription(offer)
              await postSignal('offer', JSON.stringify({ type: offer.type, sdp: offer.sdp }))
            } catch (err) {
              if (mounted) setError(`Offer failed: ${err}`)
            }
          } else if (sig.type === 'answer') {
            try {
              const sdp = JSON.parse(sig.payload) as RTCSessionDescriptionInit
              await peer.setRemoteDescription(new RTCSessionDescription(sdp))
              await flushIceQueue(peer)
            } catch {}
          } else if (sig.type === 'ice') {
            try {
              const init = JSON.parse(sig.payload) as RTCIceCandidateInit
              if (peer.remoteDescription) {
                await peer.addIceCandidate(new RTCIceCandidate(init))
              } else {
                iceQueueRef.current.push(init)
              }
            } catch {}
          }
        }
      }, 400)
    }

    // ---- Client init ----
    async function initClient() {
      peer.ontrack = ({ streams }) => {
        if (!mounted || !videoRef.current) return
        videoRef.current.srcObject = streams[0] ?? null
      }

      peer.ondatachannel = ({ channel }) => {
        dataChannelRef.current = channel
        channel.onmessage = (e) => {
          try {
            const msg = JSON.parse(e.data) as InputMsg
            if (msg.type === 'init') hostScreenRef.current = { width: msg.width, height: msg.height }
          } catch {}
        }
      }

      peer.onicecandidate = ({ candidate }) => {
        if (candidate) {
          postSignal('ice', JSON.stringify({ candidate: candidate.candidate, sdpMid: candidate.sdpMid, sdpMLineIndex: candidate.sdpMLineIndex }))
        }
      }

      // Signal readiness so the host knows to create an offer
      await postSignal('ready', '{}')

      pollRef.current = setInterval(async () => {
        if (!mounted) return
        const signals = await getSignals('host')
        for (const sig of signals) {
          if (sig.type === 'offer') {
            try {
              const sdp = JSON.parse(sig.payload) as RTCSessionDescriptionInit
              await peer.setRemoteDescription(new RTCSessionDescription(sdp))
              await flushIceQueue(peer)
              const answer = await peer.createAnswer()
              await peer.setLocalDescription(answer)
              await postSignal('answer', JSON.stringify({ type: answer.type, sdp: answer.sdp }))
            } catch (err) {
              if (mounted) setError(`Answer failed: ${err}`)
            }
          } else if (sig.type === 'ice') {
            try {
              const init = JSON.parse(sig.payload) as RTCIceCandidateInit
              if (peer.remoteDescription) {
                await peer.addIceCandidate(new RTCIceCandidate(init))
              } else {
                iceQueueRef.current.push(init)
              }
            } catch {}
          }
        }
      }, 400)
    }

    if (role === 'host') {
      initHost().catch((err) => { if (mounted) setError(String(err)) })
    } else {
      initClient().catch((err) => { if (mounted) setError(String(err)) })
    }

    return () => {
      mounted = false
      if (pollRef.current) clearInterval(pollRef.current)
      peer.close()
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [sessionId, role])

  if (!role || !sessionId) return null

  if (error) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-slate-950">
        <AlertCircle className="h-12 w-12 text-red-400" />
        <p className="font-semibold text-slate-200">Connection failed</p>
        <p className="max-w-sm text-center text-sm text-slate-400">{error}</p>
        <button
          onClick={() => navigate('/', { replace: true })}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-500 transition-colors"
        >
          Back to Dashboard
        </button>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      <div className="flex flex-shrink-0 items-center justify-between border-b border-white/10 bg-slate-900/90 px-4 py-2 backdrop-blur">
        <div className="flex items-center gap-2.5">
          {connState === 'connected' ? (
            <Wifi className="h-4 w-4 text-emerald-400" />
          ) : connState === 'connecting' ? (
            <Loader2 className="h-4 w-4 animate-spin text-brand-400" />
          ) : (
            <WifiOff className="h-4 w-4 text-red-400" />
          )}
          <span className="text-sm font-medium text-slate-200">
            {role === 'host' ? 'Sharing screen' : 'Remote desktop'}
          </span>
          <span className="text-xs text-slate-500">
            {connState === 'connected'
              ? `• Live ${fmt(elapsed)}`
              : connState === 'connecting'
                ? '• Connecting…'
                : '• Session ended'}
          </span>
        </div>
        <button
          onClick={disconnect}
          className="flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-500 transition-colors"
        >
          <MonitorOff className="h-3.5 w-3.5" />
          Disconnect
        </button>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black">
        {role === 'host' ? (
          <div className="select-none text-center space-y-4">
            <div className="relative mx-auto h-20 w-20">
              <div className="absolute inset-0 rounded-full bg-brand-500/20" />
              {connState === 'connected' && (
                <div className="absolute inset-0 animate-ping rounded-full bg-brand-500/30" />
              )}
              <div className="absolute inset-0 flex items-center justify-center">
                <Monitor className="h-10 w-10 text-brand-400" />
              </div>
            </div>
            <p className="text-lg font-semibold text-slate-100">Your screen is being shared</p>
            <p className="text-sm text-slate-400">
              {connState === 'connected'
                ? 'Remote client is viewing your screen'
                : connState === 'connecting'
                  ? 'Waiting for client to connect…'
                  : 'Client disconnected'}
            </p>
          </div>
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            tabIndex={0}
            className="h-full w-full cursor-crosshair object-contain focus:outline-none"
            onMouseMove={onMouseMove}
            onMouseDown={onMouseDown}
            onMouseUp={onMouseUp}
            onKeyDown={onKeyDown}
            onKeyUp={onKeyUp}
            onWheel={onWheel}
            onContextMenu={(e) => e.preventDefault()}
          />
        )}
      </div>
    </div>
  )
}
