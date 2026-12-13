import { useEffect, useState } from 'react'
import { Download, RefreshCw, X } from 'lucide-react'

type UpdateState =
  | { phase: 'idle' }
  | { phase: 'available'; version: string }
  | { phase: 'downloading'; percent: number }
  | { phase: 'ready'; version: string }
  | { phase: 'error'; message: string }

export default function UpdateNotification() {
  const [state, setState] = useState<UpdateState>({ phase: 'idle' })
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const on = window.electron?.ipcRenderer

    const handlers: Array<[string, (...args: unknown[]) => void]> = [
      [
        'update:available',
        (_: unknown, data: unknown) => {
          const d = data as { version: string }
          setState({ phase: 'available', version: d.version })
          setDismissed(false)
        },
      ],
      [
        'update:progress',
        (_: unknown, data: unknown) => {
          setState({ phase: 'downloading', percent: (data as { percent: number }).percent })
        },
      ],
      [
        'update:downloaded',
        (_: unknown, data: unknown) => {
          const d = data as { version: string }
          setState({ phase: 'ready', version: d.version })
          setDismissed(false)
        },
      ],
      [
        'update:error',
        (_: unknown, data: unknown) => {
          setState({ phase: 'error', message: (data as { message: string }).message })
        },
      ],
    ]

    if (!on) return
    handlers.forEach(([ch, fn]) => on.on(ch as string, fn as Parameters<typeof on.on>[1]))
    return () => {
      handlers.forEach(([ch, fn]) => on.removeListener(ch as string, fn as Parameters<typeof on.removeListener>[1]))
    }
  }, [])

  if (dismissed || state.phase === 'idle' || state.phase === 'downloading') return null

  if (state.phase === 'available') {
    return (
      <div className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 shadow-xl">
        <Download className="h-4 w-4 shrink-0 text-blue-400" />
        <span className="text-sm text-slate-200">
          Update <span className="font-semibold text-white">{state.version}</span> downloading…
        </span>
        <button onClick={() => setDismissed(true)} className="ml-1 text-slate-500 hover:text-slate-300">
          <X className="h-4 w-4" />
        </button>
      </div>
    )
  }

  if (state.phase === 'ready') {
    return (
      <div className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-lg border border-blue-600 bg-slate-900 px-4 py-3 shadow-xl">
        <RefreshCw className="h-4 w-4 shrink-0 text-blue-400" />
        <span className="text-sm text-slate-200">
          <span className="font-semibold text-white">{state.version}</span> ready — restart to install
        </span>
        <button
          onClick={() => window.api.app.installUpdate()}
          className="ml-2 rounded bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-500"
        >
          Restart
        </button>
        <button onClick={() => setDismissed(true)} className="text-slate-500 hover:text-slate-300">
          <X className="h-4 w-4" />
        </button>
      </div>
    )
  }

  if (state.phase === 'error') {
    return (
      <div className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-lg border border-red-800 bg-slate-900 px-4 py-3 shadow-xl">
        <span className="text-sm text-red-400">Update failed: {state.message}</span>
        <button onClick={() => setState({ phase: 'idle' })} className="text-slate-500 hover:text-slate-300">
          <X className="h-4 w-4" />
        </button>
      </div>
    )
  }

  return null
}
