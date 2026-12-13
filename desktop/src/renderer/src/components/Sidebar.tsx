import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Monitor,
  Cable,
  ShieldCheck,
  Activity,
  Lock,
  Settings,
  LogOut,
} from 'lucide-react'
import { useStore } from '../store/useStore'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/my-devices', icon: Monitor, label: 'My Devices' },
  { to: '/connect', icon: Cable, label: 'Connect to PC' },
  { to: '/authorized', icon: ShieldCheck, label: 'Authorized Devices' },
  { to: '/sessions', icon: Activity, label: 'Active Sessions' },
  { to: '/security', icon: Lock, label: 'Security' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function Sidebar() {
  const { device, pendingRequests, logout } = useStore()

  return (
    <aside className="flex w-56 flex-col border-r border-slate-800 bg-slate-900">
      <div className="flex-1 overflow-y-auto py-3">
        <nav className="space-y-0.5 px-2">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`
              }
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              <span>{label}</span>
              {label === 'Dashboard' && pendingRequests.length > 0 && (
                <span className="ml-auto rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {pendingRequests.length}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="border-t border-slate-800 p-3">
        <div className="mb-2 rounded-md bg-slate-800 p-2.5">
          <p className="truncate text-xs font-medium text-slate-200">{device?.name}</p>
          <p className="truncate text-[10px] text-slate-500">ID: {device?.id.slice(0, 8)}</p>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-slate-500 hover:bg-slate-800 hover:text-red-400 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Reset Device
        </button>
      </div>
    </aside>
  )
}
