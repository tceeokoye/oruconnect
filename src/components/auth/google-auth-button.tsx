"use client"

import Script from "next/script"
import { useEffect, useRef, useState } from "react"

type GoogleCredentialResponse = {
  credential?: string
}

type GoogleButtonMode = "signin_with" | "signup_with"

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string
            callback: (response: GoogleCredentialResponse) => void
            auto_select: boolean
          }) => void
          renderButton: (
            element: HTMLElement,
            options: {
              type: "standard"
              theme: "outline"
              size: "large"
              text: GoogleButtonMode
              shape: "rectangular"
              width: string
            },
          ) => void
        }
      }
    }
  }
}

interface GoogleAuthButtonProps {
  onCredential: (credential: string) => void
  mode: GoogleButtonMode
  disabled?: boolean
}

export default function GoogleAuthButton({
  onCredential,
  mode,
  disabled = false,
}: GoogleAuthButtonProps) {
  const buttonContainer = useRef<HTMLDivElement>(null)
  const onCredentialRef = useRef(onCredential)
  const [scriptReady, setScriptReady] = useState(false)
  const [error, setError] = useState("")
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

  useEffect(() => {
    onCredentialRef.current = onCredential
  }, [onCredential])

  useEffect(() => {
    if (!clientId || !scriptReady || !buttonContainer.current || !window.google) return

    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => {
        if (response.credential) {
          onCredentialRef.current(response.credential)
        } else {
          setError("Google did not return an account credential. Please try again.")
        }
      },
      auto_select: false,
    })
    buttonContainer.current.replaceChildren()
    window.google.accounts.id.renderButton(buttonContainer.current, {
      type: "standard",
      theme: "outline",
      size: "large",
      text: mode,
      shape: "rectangular",
      width: "100%",
    })
  }, [clientId, mode, scriptReady])

  return (
    <div>
      {clientId ? (
        <>
          <Script
            src="https://accounts.google.com/gsi/client"
            strategy="afterInteractive"
            onReady={() => setScriptReady(true)}
            onError={() => setError("Google sign-in could not be loaded. Please try again later.")}
          />
          <div
            ref={buttonContainer}
            aria-label={mode === "signup_with" ? "Sign up with Google" : "Sign in with Google"}
            className={disabled ? "pointer-events-none opacity-50" : ""}
          />
        </>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => setError("Google sign-in is not configured. Set NEXT_PUBLIC_GOOGLE_CLIENT_ID to enable it.")}
          className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-border bg-background font-medium transition hover:bg-muted disabled:opacity-50"
        >
          <span aria-hidden="true" className="text-lg font-bold text-[#4285F4]">G</span>
          {mode === "signup_with" ? "Sign up with Google" : "Sign in with Google"}
        </button>
      )}
      {error && <p role="alert" className="mt-2 text-center text-sm text-destructive">{error}</p>}
    </div>
  )
}
