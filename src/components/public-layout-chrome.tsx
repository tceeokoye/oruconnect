"use client"

import type React from "react"
import { usePathname } from "next/navigation"
import { Footer } from "@/components/footer"
import { Navbar } from "@/components/navbar"

export default function PublicLayoutChrome({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const isAppHome = pathname === "/"

  return (
    <div className="min-h-screen flex flex-col">
      {!isAppHome && <Navbar />}
      {isAppHome ? <div className="flex-1">{children}</div> : <main className="flex-1">{children}</main>}
      {!isAppHome && <Footer />}
    </div>
  )
}
