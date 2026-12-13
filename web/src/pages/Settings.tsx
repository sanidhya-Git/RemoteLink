import { useState } from 'react'
import { Monitor, Server, Save, CheckCircle2 } from 'lucide-react'
import { useStore } from '@renderer/store/useStore'
import { useApi } from '@renderer/hooks/useApi'

export default function Settings() {
  const { settings, setSettings, device } = useStore()
  const api = useApi()
  const [form, setForm] = useState({
    deviceName: device?.name || '',
    rustdeskServerHost: settings.rustdeskServerHost,
  })
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    setSaving(true)
    try {
      setSettings({
        rustdeskServerHost: form.rustdeskServerHost,
        deviceName: form.deviceName,
      })

      if (form.deviceName !== device?.name) {
        await api.updateMe({ name: form.deviceName })
      }

      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-100">Settings</h1>
        <p className="text-sm text-slate-400">Configure RemoteLink</p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <Monitor className="h-4 w-4 text-brand-400" />
          Device
        </h2>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-400">Device Name</label>
          <input
            value={form.deviceName}
            onChange={(e) => setForm((f) => ({ ...f, deviceName: e.target.value }))}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:border-brand-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <Server className="h-4 w-4 text-brand-400" />
          RustDesk Server
        </h2>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-400">
            RustDesk Server Host
          </label>
          <input
            value={form.rustdeskServerHost}
            onChange={(e) => setForm((f) => ({ ...f, rustdeskServerHost: e.target.value }))}
            placeholder="your-vps-ip or domain"
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:border-brand-500 focus:outline-none"
          />
          <p className="mt-1 text-[10px] text-slate-500">
            IP or domain of your self-hosted RustDesk ID/relay server (hbbs/hbbr).
            This is stored for reference — configure RustDesk directly on the host machine.
          </p>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-brand-500 transition-colors disabled:opacity-50"
        >
          {saved ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Saved!
            </>
          ) : saving ? (
            <>
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save Settings
            </>
          )}
        </button>
      </div>
    </div>
  )
}
