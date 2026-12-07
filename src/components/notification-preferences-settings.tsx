"use client"

import { useEffect, useState } from "react"
import axios from "axios"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

type Preferences = {
  emailNotifications: Record<string, boolean>
  pushNotifications: Record<string, boolean>
  inAppNotifications: Record<string, boolean>
}

const categories = [
  { key: "order", label: "Job and order updates", description: "New proposals and progress on your service requests." },
  { key: "marketing", label: "Promotions", description: "Offers and updates from the OruConnect marketplace." },
  { key: "message", label: "Messages", description: "When a client or service provider sends you a message." },
]

function Toggle({
  checked,
  label,
  onChange,
  disabled,
}: {
  checked: boolean
  label: string
  onChange: () => void
  disabled: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      disabled={disabled}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
        checked ? "bg-primary" : "bg-muted"
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-5" : "translate-x-0.5"
        }`}
      />
    </button>
  )
}

export function NotificationPreferencesSettings() {
  const [preferences, setPreferences] = useState<Preferences | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const fetchPreferences = async () => {
      try {
        const response = await axios.get("/api/notifications/preferences")
        setPreferences(response.data.data)
      } catch {
        toast.error("Failed to load notification settings")
      } finally {
        setLoading(false)
      }
    }

    fetchPreferences()
  }, [])

  const toggleCategory = async (key: string) => {
    if (!preferences || saving) return

    const enabled = !preferences.inAppNotifications[key]
    const updatedPreferences = {
      ...preferences,
      emailNotifications: { ...preferences.emailNotifications, [key]: enabled },
      pushNotifications: { ...preferences.pushNotifications, [key]: enabled },
      inAppNotifications: { ...preferences.inAppNotifications, [key]: enabled },
    }
    setPreferences(updatedPreferences)

    setSaving(true)
    try {
      await axios.put("/api/notifications/preferences", {
        emailNotifications: updatedPreferences.emailNotifications,
        pushNotifications: updatedPreferences.pushNotifications,
        inAppNotifications: updatedPreferences.inAppNotifications,
      })
    } catch {
      setPreferences(preferences)
      toast.error("Failed to save notification settings")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="flex justify-center p-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
  }

  if (!preferences) {
    return <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">Notification settings could not be loaded. Please try again.</p>
  }

  return (
    <div className="space-y-4">
      <h2 className="hidden text-lg font-semibold lg:block">Notification settings</h2>
      <div className="divide-y divide-border">
        {categories.map((category) => (
          <div key={category.key} className="flex min-h-16 items-center justify-between gap-4 py-3">
            <div>
              <p className="text-sm font-medium">{category.label}</p>
              <p className="text-xs text-muted-foreground">{category.description}</p>
            </div>
            <Toggle
              checked={Boolean(preferences.inAppNotifications?.[category.key])}
              label={category.label}
              onChange={() => toggleCategory(category.key)}
              disabled={saving}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
