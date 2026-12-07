"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { useDispatch } from "react-redux"
import Link from "next/link"
import { AlertCircle, Check, Loader2, Mail } from "lucide-react"
import { setToken, setUser } from "@/store/slices/auth-slice"
import GoogleAuthButton from "@/components/auth/google-auth-button"
import { getAuthRedirectPath } from "@/lib/auth-redirect"
import { showRequestError } from "@/lib/request-error-modal"

export default function RegisterPage() {
  const router = useRouter()
  const dispatch = useDispatch()
  const [role, setRole] = useState<"USER" | "PROFESSIONAL" | "">("")
  const [email, setEmail] = useState("")
  const [sentTo, setSentTo] = useState("")
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleGoogleCredential = async (credential: string) => {
    setError("")
    setIsLoading(true)
    try {
      const response = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential, role }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || "Google sign-up failed.")

      dispatch(setToken(result.token))
      dispatch(setUser(result.user))
      router.replace(getAuthRedirectPath(result.user.role))
    } catch (googleError) {
      showRequestError(googleError, "Google sign-up failed.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || "Could not send your verification link.")
      setSentTo(result.email || email.trim())
    } catch (submitError) {
      showRequestError(submitError, "Could not send your verification link.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
     

      {sentTo ? (
        <div className="space-y-5 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Mail className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold">Check your email</h1>
            <p className="text-muted-foreground">
              We sent a secure setup link to <span className="font-semibold text-foreground">{sentTo}</span>.
              Open it to verify your email and create your password.
            </p>
            <p className="text-sm font-medium text-primary">
              Account type: {role === "PROFESSIONAL" ? "Service provider" : "Client"}
            </p>
          </div>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              setEmail(sentTo)
              setSentTo("")
            }}
            className="text-sm font-semibold text-primary hover:underline disabled:opacity-50"
          >
            Use a different email
          </button>
          <p className="text-sm text-muted-foreground">
            Already set up? <Link href="/auth/login" className="font-semibold text-primary hover:underline">Sign in</Link>
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-2 text-center">
            <h1 className="text-3xl font-bold">Create your account</h1>
            <p className="text-muted-foreground">
              Choose how you&apos;ll use OruConnect, then verify your email and set your password.
            </p>
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <fieldset className="space-y-2">
              
              <div className="grid grid-cols-2 gap-4">
                {[
                  { value: "USER" as const, label: "Hire a provider" },
                  { value: "PROFESSIONAL" as const, label: "Offer services" },
                ].map(({ value, label }) => (
                  <label
                    key={value}
                    className="group flex cursor-pointer items-center gap-2  text-sm font-medium text-foreground"
                  >
                    <input
                      type="radio"
                      name="accountType"
                      value={value}
                      required
                      checked={role === value}
                      onChange={() => setRole(value)}
                      className="peer sr-only"
                    />
                    <span>{label}</span>
                    <span
                      aria-hidden="true"
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-transparent transition group-hover:border-primary/60 peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40 peer-focus-visible:ring-offset-2"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="space-y-2">
              <label htmlFor="signup-email" className="text-sm font-medium">Email address</label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full rounded-lg border border-border bg-background px-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !role || !email.trim()}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Verify email</>}
            </button>
          </form>

          <div className="relative flex items-center">
            <div className="flex-1 border-t border-border" />
            <span className="px-3 text-xs uppercase text-muted-foreground">or</span>
            <div className="flex-1 border-t border-border" />
          </div>

          <GoogleAuthButton onCredential={handleGoogleCredential} mode="signup_with" disabled={isLoading || !role} />
          {!role && <p className="text-center text-xs text-muted-foreground">Choose an account type to continue.</p>}

          <p className="text-center text-sm text-muted-foreground">
            Already have an account? <Link href="/auth/login" className="font-semibold text-primary hover:underline">Sign in</Link>
          </p>
        </>
      )}
    </div>
  )
}
