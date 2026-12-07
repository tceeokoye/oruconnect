"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useSelector } from "react-redux"
import { Loader2 } from "lucide-react"
import SocialHome from "@/components/social-home"
import type { RootState } from "@/store"

const ADMIN_ROLES = [
  "SUPER_ADMIN",
  "OPERATIONS_ADMIN",
  "CATEGORY_ADMIN",
  "CONTENT_ADMIN",
  "SUPPORT_ADMIN",
]

export default function Home() {
  const router = useRouter()
  const user = useSelector((state: RootState) => state.auth.user)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return

    if (!user) {
      router.replace("/auth/login")
    } else if (ADMIN_ROLES.includes(user.role)) {
      router.replace("/admin/dashboard")
    }
  }, [mounted, router, user])

  if (!mounted || !user || ADMIN_ROLES.includes(user.role)) {
    return (
      <main className="flex min-h-screen items-center justify-center" aria-label="Opening your account">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </main>
    )
  }

  return <SocialHome />
}
