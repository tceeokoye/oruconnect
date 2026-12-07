"use client"

import { type FormEvent, useState } from "react"
import Link from "next/link"
import { Mail, Loader2 } from "lucide-react"
import { showRequestError, showResponseError } from "@/lib/request-error-modal"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [requestSent, setRequestSent] = useState(false)

  const submitRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitting(true)

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })

      if (!response.ok) {
        await showResponseError(response, "Could not request a password reset.")
        return
      }

      setRequestSent(true)
    } catch (error) {
      showRequestError(error, "Could not reach the server. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="space-y-5 rounded-xl border border-border bg-background p-6 shadow-sm">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-foreground">Forgot password?</h1>
        <p className="text-sm text-muted-foreground">
          Enter your account email and we’ll send you a link to reset your password.
        </p>
      </div>

      {requestSent ? (
        <div className="space-y-4">
          <p role="status" className="text-sm text-foreground">
            If an account exists for that email, a password reset link will be sent.
          </p>
          <Link className="inline-flex text-sm font-medium text-primary hover:underline" href="/auth/login">
            Return to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={submitRequest} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="reset-email" className="text-sm font-medium">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
              <input
                id="reset-email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="your@email.com"
                className="w-full rounded-lg border border-border bg-background py-2.5 pl-10 pr-4 text-foreground outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending reset link...
              </>
            ) : (
              "Send reset link"
            )}
          </button>
          <Link className="block text-center text-sm font-medium text-primary hover:underline" href="/auth/login">
            Back to sign in
          </Link>
        </form>
      )}
    </section>
  )
}
