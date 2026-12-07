"use client"

import { useState } from "react"
import { useSelector } from "react-redux"
import { ChevronDown, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { showSuccessModal } from "@/components/success-modal"
import { showRequestError, showResponseError } from "@/lib/request-error-modal"
import type { RootState } from "@/store"
import ClientProfilePage from "../profile/page"
import ClientSecurityPage from "../security/page"
import { NotificationPreferencesSettings } from "@/components/notification-preferences-settings"

const settingsSections = [
  { id: "profile", label: "Profile" },
  { id: "notifications", label: "Notification settings" },
  { id: "security", label: "Password & security" },
  { id: "privacy", label: "Privacy policy" },
  { id: "legal", label: "Legal information" },
]

export default function ClientSettingsPage() {
  const sidebarOpen = useSelector((state: RootState) => state.ui.sidebarOpen)
  const [activeSection, setActiveSection] = useState("profile")
  const [expandedSection, setExpandedSection] = useState<string | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isSubmittingDeletion, setIsSubmittingDeletion] = useState(false)

  const scrollToSection = (id: string) => {
    setActiveSection(id)
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })
    window.history.replaceState(null, "", `#${id}`)
  }

  const submitDeletionRequest = async () => {
    setIsSubmittingDeletion(true)
    try {
      const response = await fetch("/api/account/deletion-request", { method: "POST" })
      if (!response.ok) {
        await showResponseError(response, "Could not send your account deletion request")
        return
      }

      const result = await response.json()
      setIsDeleteDialogOpen(false)
      showSuccessModal(result.message || "Your account deletion request was sent to support.")
    } catch (error) {
      showRequestError(error, "Could not send your account deletion request")
    } finally {
      setIsSubmittingDeletion(false)
    }
  }

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 p-4 md:p-8 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="hidden lg:sticky lg:top-24 lg:block">
        <h1 className="mb-4 px-2 text-base font-semibold">Settings</h1>
        <nav aria-label="Settings sections" className="space-y-1">
          {settingsSections.map((section) => (
            <button
              key={section.id}
              type="button"
              onClick={() => scrollToSection(section.id)}
              aria-current={activeSection === section.id ? "location" : undefined}
              className={`w-full rounded-lg border-l-2 px-3 py-2 text-left text-sm transition-colors ${
                activeSection === section.id
                  ? "border-primary bg-primary/10 font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:bg-primary/12 hover:text-foreground"
              }`}
            >
              {section.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 divide-y divide-border pb-28 lg:divide-y-0 lg:p-0 lg:pb-28">
        {settingsSections.map((section) => (
          <section key={section.id} id={section.id} className="scroll-mt-24">
            <button
              type="button"
              onClick={() => setExpandedSection((current) => current === section.id ? null : section.id)}
              aria-expanded={expandedSection === section.id}
              className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold lg:hidden"
            >
              {section.label}
              <ChevronDown
                className={`h-4 w-4 transition-transform ${expandedSection === section.id ? "rotate-180" : ""}`}
              />
            </button>
            <div className={`pb-6 lg:block ${expandedSection === section.id ? "block" : "hidden"}`}>
              {section.id === "profile" && <ClientProfilePage />}
              {section.id === "notifications" && <NotificationPreferencesSettings />}
              {section.id === "security" && <ClientSecurityPage />}
              {section.id === "privacy" && (
                <div className="space-y-4 py-4">
                  <h2 className="text-2xl font-semibold">Privacy policy</h2>
                  <p className="text-sm text-muted-foreground">
                    Our privacy policy is being prepared and will be published here. For privacy-related questions,
                    contact support@oruconnect.com.
                  </p>
                </div>
              )}
              {section.id === "legal" && (
                <div className="space-y-4 py-4">
                  <h2 className="text-2xl font-semibold">Legal information</h2>
                  <p className="text-sm text-muted-foreground">
                    Our legal information is being prepared and will be published here. For legal enquiries,
                    contact support@oruconnect.com.
                  </p>
                </div>
              )}
            </div>
          </section>
        ))}

      </main>

      <footer
        className={`fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-background/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur ${
          sidebarOpen ? "md:left-[280px]" : "md:left-[88px]"
        }`}
      >
        <Button
          type="button"
          className="mx-auto flex w-full max-w-56"
          onClick={() => setIsDeleteDialogOpen(true)}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Delete account
        </Button>
      </footer>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request account deletion?</DialogTitle>
            <DialogDescription>
              This sends a request to OruConnect support; it does not immediately delete your account. You will remain
              signed in while support reviews the request.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={submitDeletionRequest} disabled={isSubmittingDeletion}>
              {isSubmittingDeletion ? "Sending request..." : "Send deletion request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
