import type React from "react"
import PublicLayoutChrome from "@/components/public-layout-chrome"

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <PublicLayoutChrome>{children}</PublicLayoutChrome>
}
