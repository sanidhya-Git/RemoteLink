import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import { MonitorOff, Wifi, WifiOff, AlertCircle, Loader2 } from 'lucide-react'
import { useStore } from '@renderer/store/useStore'
import { createPeer } from '@renderer/lib/webrtc'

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
  const navigate = useNavigate()
  const { settings, token } = useStore()

  const videoRef = useRef<HTMLVideoElement>(null)
  const peerRef = useRef<RTCPeerConnection | null>(null)
  const dataChannelRef = useRef<RTCDataChannel | null>(null)
  const hostScreenRef = useRef({ width: 1920, height: 1080 })
  const iceQueueRef = useRef<RTCIceCandidateInit[]>([])
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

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

  useEffect(() => {
    if (!sessionId || !token) { navigate('/', { replace: true }); return }

    let mounted = true
    const peer = createPeer()
    peerRef.current = peer

    peer.onconnectionstatechange = () => {
      if (!mounted) return
      const s = peer.connectionState
      if (s === 'connected') {
        setConnState('connected')
        if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null }
        if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null }
      } else if (s === 'disconnected') setConnState('disconnected')
      else if (s === 'failed') setConnState('failed')
    }

    // Fallback: iceConnectionState reaches 'connected' before connectionState sometimes
    peer.oniceconnectionstatechange = () => {
      if (!mounted) return
      const s = peer.iceConnectionState
      if (s === 'connected' || s === 'completed') {
        setConnState('connected')
        if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null }
        if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null }
      } else if (s === 'failed') {
        setConnState('failed')
      }
    }

    peer.ontrack = (event) => {
      if (!mounted || !videoRef.current) return
      // Use streams[0] if available; otherwise build a MediaStream from the track directly
      const stream = event.streams[0] ?? (() => {
        const s = new MediaStream()
        s.addTrack(event.track)
        return s
      })()
      videoRef.current.srcObject = stream
      // Explicitly call play() — setting srcObject alone doesn't always trigger autoplay
      videoRef.current.play().catch(() => {})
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

    // Timeout: if no stream arrives in 30s, show a helpful error
    timeoutRef.current = setTimeout(() => {
      if (mounted && videoRef.current && !videoRef.current.srcObject) {
        setError(
          'No stream received from host after 30 seconds. ' +
          'Make sure the Electron host app is running and approved the connection. ' +
          'If both devices are on different networks, a TURN server is required.'
        )
      }
    }, 30000)

    postSignal('ready', '{}').then(() => {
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
    })

    return () => {
      mounted = false
      if (pollRef.current) clearInterval(pollRef.current)
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
      peer.close()
    }
  }, [sessionId])

  function disconnect() {
    if (pollRef.current) clearInterval(pollRef.current)
    peerRef.current?.close()
    navigate('/', { replace: true })
  }

  if (error) {
    return (
      <Box
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: 1400,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
          p: 3,
          bgcolor: 'background.default',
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
    <Box sx={{ position: 'fixed', inset: 0, zIndex: 1400, display: 'flex', flexDirection: 'column', bgcolor: '#000' }}>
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
          {connState === 'connected' ? (
            <Wifi size={15} style={{ color: '#388e3c' }} />
          ) : connState === 'connecting' ? (
            <Loader2 size={15} style={{ color: '#888', animation: 'spin 1s linear infinite' }} />
          ) : (
            <WifiOff size={15} style={{ color: '#d32f2f' }} />
          )}
          <Typography variant="body2" fontWeight={500}>Remote Desktop</Typography>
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

      {/* Video area */}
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
            cursor: connState === 'connected' ? 'crosshair' : 'default',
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

        {/* Overlay shown while not yet streaming */}
        {connState !== 'connected' && (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: '#000',
              gap: 2,
            }}
          >
            {connState === 'connecting' ? (
              <>
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    border: '3px solid #222',
                    borderTopColor: '#fff',
                    borderRadius: '50%',
                    animation: 'spin 0.9s linear infinite',
                  }}
                />
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" fontWeight={500} sx={{ mb: 0.5 }}>
                    Waiting for host…
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    The host must be running the RemoteLink desktop app
                  </Typography>
                </Box>
              </>
            ) : (
              <>
                <WifiOff size={40} style={{ color: '#555' }} />
                <Typography variant="body2" color="text.secondary">
                  {connState === 'disconnected' ? 'Host disconnected' : 'Connection failed'}
                </Typography>
                <Button variant="outlined" size="small" onClick={disconnect}
                  sx={{ borderColor: '#333', color: 'text.secondary' }}>
                  Back
                </Button>
              </>
            )}
          </Box>
        )}
      </Box>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </Box>
  )
}
