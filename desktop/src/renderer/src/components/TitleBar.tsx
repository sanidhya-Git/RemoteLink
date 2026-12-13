import { Minus, Square, X, Wifi, WifiOff } from 'lucide-react'
import { useStore } from '../store/useStore'

export default function TitleBar() {
  const { isConnectedToServer, pendingRequests } = useStore()

  return (
    <div className="drag-region flex h-9 items-center justify-between bg-slate-900 border-b border-slate-800 px-3 select-none">
      <div className="flex items-center gap-2 no-drag">
        <div className="flex h-5 w-5 items-center justify-center rounded-sm bg-brand-600">
          <span className="text-xs font-bold text-white">R</span>
        </div>
        <span className="text-xs font-semibold text-slate-300">RemoteLink</span>
        {pendingRequests.length > 0 && (
          <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
            {pendingRequests.length}
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          {isConnectedToServer ? (
            <Wifi className="h-3 w-3 text-emerald-400" />
          ) : (
            <WifiOff className="h-3 w-3 text-red-400" />
          )}
          <span className="text-[10px] text-slate-500">
            {isConnectedToServer ? 'Connected' : 'Offline'}
          </span>
        </div>

        <div className="no-drag flex items-center">
          <button
            onClick={() => window.api.window.minimize()}
            className="flex h-9 w-10 items-center justify-center text-slate-500 hover:bg-slate-800 hover:text-slate-300 transition-colors"
          >
            <Minus className="h-3 w-3" />
          </button>
          <button
            onClick={() => window.api.window.maximize()}
            className="flex h-9 w-10 items-center justify-center text-slate-500 hover:bg-slate-800 hover:text-slate-300 transition-colors"
          >
            <Square className="h-3 w-3" />
          </button>
          <button
            onClick={() => window.api.window.close()}
            className="flex h-9 w-10 items-center justify-center text-slate-500 hover:bg-red-600 hover:text-white transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
