import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import DemoBanner from '../components/common/DemoBanner.jsx'
import Loading from '../components/common/Loading.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { getSettings, updateSettings } from '../services/settingsService.js'

function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="flex items-start justify-between gap-4 py-3.5 cursor-pointer">
      <div className="min-w-0">
        <p className="text-sm font-medium text-navy-800">{label}</p>
        {description && <p className="text-xs text-slate-400 mt-0.5">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-accent-500' : 'bg-slate-200'
        }`}
      >
        <span className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
      </button>
    </label>
  )
}

export default function Settings() {
  const { admin } = useAuth()
  const { showToast } = useToast()
  const [settings, setSettings] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getSettings().then(setSettings)
  }, [])

  const handleToggle = (key) => (value) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  const handleSave = async () => {
    setSaving(true)
    await updateSettings(settings)
    setSaving(false)
    showToast('Settings saved for this session.', 'success')
  }

  if (!settings) return <Loading rows={4} />

  return (
    <div className="space-y-5 max-w-3xl">
      <DemoBanner text="Settings changes are saved locally to this browser session only, since this prototype has no backend connected." />

      <div>
        <h2 className="font-display text-xl font-semibold text-navy-900">Settings</h2>
        <p className="text-sm text-slate-500 mt-0.5">Manage your admin account and platform configuration</p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-card p-5 sm:p-6">
        <h3 className="font-display text-sm font-semibold text-navy-900 mb-4">Admin profile</h3>
        <div className="flex items-center gap-4">
          <span
            className="inline-flex h-14 w-14 items-center justify-center rounded-full text-white text-lg font-semibold"
            style={{ backgroundColor: admin?.avatarColor || '#4FA8FF' }}
          >
            {admin?.avatarInitials || 'AU'}
          </span>
          <div>
            <p className="font-medium text-navy-900">{admin?.name}</p>
            <p className="text-sm text-slate-500">{admin?.email}</p>
            <p className="text-xs text-accent-600 font-medium mt-0.5">{admin?.role}</p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-card p-5 sm:p-6">
        <h3 className="font-display text-sm font-semibold text-navy-900 mb-1">Platform configuration</h3>
        <p className="text-xs text-slate-400 mb-1">Demo settings — no live platform is affected</p>
        <div className="divide-y divide-slate-100">
          <Toggle
            checked={settings.maintenanceMode}
            onChange={handleToggle('maintenanceMode')}
            label="Maintenance mode"
            description="Temporarily disable access for all non-admin users"
          />
          <Toggle
            checked={settings.allowNewSignups}
            onChange={handleToggle('allowNewSignups')}
            label="Allow new sign-ups"
            description="Let new users create LawLens AI accounts"
          />
          <Toggle
            checked={settings.requireLawyerVerification}
            onChange={handleToggle('requireLawyerVerification')}
            label="Require lawyer verification"
            description="Lawyers must be approved before appearing publicly"
          />
          <Toggle
            checked={settings.aiDisclaimerEnabled}
            onChange={handleToggle('aiDisclaimerEnabled')}
            label="Show AI legal disclaimer"
            description="Display a disclaimer that AI responses are not legal advice"
          />
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-card p-5 sm:p-6">
        <h3 className="font-display text-sm font-semibold text-navy-900 mb-1">Notification preferences</h3>
        <p className="text-xs text-slate-400 mb-1">Choose which events generate an admin notification</p>
        <div className="divide-y divide-slate-100">
          <Toggle
            checked={settings.notifyOnNewComplaint}
            onChange={handleToggle('notifyOnNewComplaint')}
            label="New complaint submitted"
          />
          <Toggle
            checked={settings.notifyOnLawyerApplication}
            onChange={handleToggle('notifyOnLawyerApplication')}
            label="New lawyer verification application"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-white bg-accent-500 hover:bg-accent-600 rounded-lg px-5 py-2.5 disabled:opacity-60"
        >
          <Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  )
}
