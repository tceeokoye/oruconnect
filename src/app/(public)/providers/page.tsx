"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useSelector } from "react-redux"
import ProviderDirectory from "@/components/provider-directory"
import type { RootState } from "@/store"

export default function ProvidersPage() {
  const router = useRouter()
  const user = useSelector((state: RootState) => state.auth.user)
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  useEffect(() => {
    if (isMounted && user?.role === "USER") {
      router.replace("/dashboard/client/providers")
    }
  }, [isMounted, router, user])

  if (isMounted && user?.role === "USER") {
    return <div className="min-h-[40vh]" aria-hidden="true" />
  }

  return <ProviderDirectory />
}
