import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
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
        if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null }
      } else if (s === 'disconnected') setConnState('disconnected')
      else if (s === 'failed') setConnState('failed')
    }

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
      <Box
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: 50,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
          bgcolor: '#000',
        }}
      >
        <AlertCircle size={48} style={{ color: '#d32f2f' }} />
        <Typography variant="subtitle1" fontWeight={600}>Connection failed</Typography>
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', maxWidth: 320 }}>
          {error}
        </Typography>
        <Button variant="contained" onClick={() => navigate('/', { replace: true })}>
          Back to Dashboard
        </Button>
      </Box>
    )
  }

  return (
    <Box sx={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', flexDirection: 'column', bgcolor: '#000' }}>
      {/* Top bar */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
          px: 2,
          py: 1,
          bgcolor: 'rgba(15,15,15,0.95)',
          borderBottom: '1px solid #1e1e1e',
          backdropFilter: 'blur(8px)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {connState === 'connected'
            ? <Wifi size={15} style={{ color: '#388e3c' }} />
            : connState === 'connecting'
            ? <Loader2 size={15} style={{ color: '#888', animation: 'spin 1s linear infinite' }} />
            : <WifiOff size={15} style={{ color: '#d32f2f' }} />}
          <Typography variant="body2" fontWeight={500}>
            {role === 'host' ? 'Sharing screen' : 'Remote desktop'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {connState === 'connected'
              ? `· Live ${fmt(elapsed)}`
              : connState === 'connecting'
              ? '· Connecting…'
              : '· Session ended'}
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="error"
          size="small"
          startIcon={<MonitorOff size={14} />}
          onClick={disconnect}
          sx={{ fontSize: '0.75rem' }}
        >
          Disconnect
        </Button>
      </Box>

      {/* Content area */}
      <Box
        sx={{
          position: 'relative',
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          bgcolor: '#000',
        }}
      >
        {role === 'host' ? (
          <Box sx={{ textAlign: 'center', userSelect: 'none' }}>
            <Box sx={{ position: 'relative', width: 80, height: 80, mx: 'auto', mb: 2 }}>
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '50%',
                  bgcolor: 'rgba(255,255,255,0.05)',
                }}
              />
              {connState === 'connected' && (
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '50%',
                    bgcolor: 'rgba(255,255,255,0.08)',
                    animation: 'ping 1.5s ease-in-out infinite',
                  }}
                />
              )}
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Monitor size={40} style={{ color: connState === 'connected' ? '#ccc' : '#555' }} />
              </Box>
            </Box>
            <Typography variant="h6" fontWeight={600} sx={{ mb: 0.5 }}>
              Your screen is being shared
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {connState === 'connected'
                ? 'Remote client is viewing your screen'
                : connState === 'connecting'
                ? 'Waiting for client to connect…'
                : 'Client disconnected'}
            </Typography>
          </Box>
        ) : (
          <Box
            component="video"
            ref={videoRef}
            autoPlay
            playsInline
            muted
            tabIndex={0}
            sx={{
              height: '100%',
              width: '100%',
              objectFit: 'contain',
              cursor: 'crosshair',
              outline: 'none',
            }}
            onMouseMove={onMouseMove}
            onMouseDown={onMouseDown}
            onMouseUp={onMouseUp}
            onKeyDown={onKeyDown}
            onKeyUp={onKeyUp}
            onWheel={onWheel}
            onContextMenu={(e) => e.preventDefault()}
          />
        )}
      </Box>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes ping { 0% { transform: scale(1); opacity: 0.4; } 70% { transform: scale(1.4); opacity: 0; } 100% { transform: scale(1.4); opacity: 0; } }
      `}</style>
    </Box>
  )
}
