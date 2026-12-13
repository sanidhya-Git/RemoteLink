import { useState } from 'react'
import { Settings as SettingsIcon, Server, Monitor, FolderOpen, Save, CheckCircle2 } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useApi } from '../hooks/useApi'

export default function Settings() {
  const { settings, setSettings, device } = useStore()
  const api = useApi()
  const [form, setForm] = useState({
    deviceName: device?.name || '',
    backendUrl: settings.backendUrl,
    rustdeskServerHost: settings.rustdeskServerHost,
  })
  const [rustdeskPath, setRustdeskPath] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    setSaving(true)
    try {
      setSettings({
        backendUrl: form.backendUrl,
        rustdeskServerHost: form.rustdeskServerHost,
        deviceName: form.deviceName,
      })

      if (form.deviceName !== device?.name) {
        await api.updateMe({ name: form.deviceName })
      }

      if (form.rustdeskServerHost) {
        await window.api.rustdesk.configureServer(form.rustdeskServerHost)
      }

      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } finally {
      setSaving(false)
    }
  }

  async function handleBrowseRustdesk() {
    const result = await window.api.dialog.openFile()
    if (result.data) {
      await window.api.rustdesk.setPath(result.data)
      setRustdeskPath(result.data)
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
          Server Configuration
        </h2>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-400">Backend URL</label>
          <input
            value={form.backendUrl}
            onChange={(e) => setForm((f) => ({ ...f, backendUrl: e.target.value }))}
            placeholder="http://localhost:3001"
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:border-brand-500 focus:outline-none"
          />
          <p className="mt-1 text-[10px] text-slate-500">
            The RemoteLink backend server URL. Use your VPS IP/domain for cross-network connections.
          </p>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-400">RustDesk Server Host</label>
          <input
            value={form.rustdeskServerHost}
            onChange={(e) => setForm((f) => ({ ...f, rustdeskServerHost: e.target.value }))}
            placeholder="your-vps-ip or domain"
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:border-brand-500 focus:outline-none"
          />
          <p className="mt-1 text-[10px] text-slate-500">
            IP or domain of your self-hosted RustDesk ID/relay server (hbbs/hbbr).
            Required for cross-network connections.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <SettingsIcon className="h-4 w-4 text-brand-400" />
          RustDesk Executable
        </h2>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-400">rustdesk.exe Path</label>
          <div className="flex gap-2">
            <input
              value={rustdeskPath}
              onChange={(e) => setRustdeskPath(e.target.value)}
              placeholder="C:\Program Files\RustDesk\rustdesk.exe"
              className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:border-brand-500 focus:outline-none"
            />
            <button
              onClick={handleBrowseRustdesk}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 text-sm text-slate-400 hover:bg-slate-700 transition-colors"
            >
              <FolderOpen className="h-4 w-4" />
              Browse
            </button>
          </div>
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
