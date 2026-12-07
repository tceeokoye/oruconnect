"use client"

import { type FormEvent, useEffect, useState } from "react"
import { useDispatch } from "react-redux"
import Link from "next/link"
import { logout } from "@/store/slices/auth-slice"
import { showRequestError, showResponseError } from "@/lib/request-error-modal"

export default function SecureAccountPage() {
  const dispatch = useDispatch()
  const [token, setToken] = useState("")
  const [linkChecked, setLinkChecked] = useState(false)
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [validationMessage, setValidationMessage] = useState("")
  const [recoveryComplete, setRecoveryComplete] = useState(false)

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get("token") || "")
    window.history.replaceState(window.history.state, "", window.location.pathname)
    setLinkChecked(true)
  }, [])

  const submitRecovery = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setValidationMessage("")

    if (password.length < 8) {
      setValidationMessage("Choose a password with at least 8 characters.")
      return
    }

    if (password !== confirmPassword) {
      setValidationMessage("The passwords do not match.")
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch("/api/auth/secure-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      })

      if (!response.ok) {
        await showResponseError(response, "Could not secure your account.")
        return
      }

      dispatch(logout())
      setRecoveryComplete(true)
    } catch (error) {
      showRequestError(error, "Could not reach the server. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!linkChecked) return null

  return (
    <section className="space-y-5 rounded-xl border border-border bg-background p-6 shadow-sm">
      <meta name="referrer" content="no-referrer" />
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-foreground">
          {recoveryComplete ? "Your account is secure" : "Secure your account"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {recoveryComplete
            ? "Your password was changed and all active sessions were signed out."
            : "Choose a new password. This will sign out all active sessions."}
        </p>
      </div>

      {recoveryComplete ? (
        <Link className="inline-flex text-sm font-medium text-primary hover:underline" href="/auth/login">
          Sign in with your new password
        </Link>
      ) : !token ? (
        <div className="space-y-4">
          <p className="text-sm text-destructive">This recovery link is missing or invalid.</p>
          <Link className="inline-flex text-sm font-medium text-primary hover:underline" href="/auth/login">
            Return to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={submitRecovery} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="new-password" className="text-sm font-medium">New password</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-foreground outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="confirm-password" className="text-sm font-medium">Confirm new password</label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-foreground outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          {validationMessage && <p role="alert" className="text-sm text-destructive">{validationMessage}</p>}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-primary px-4 py-2.5 font-semibold text-primary-foreground disabled:opacity-50"
          >
            {isSubmitting ? "Securing account..." : "Change password and sign out"}
          </button>
        </form>
      )}
    </section>
  )
}
