import type React from "react"
import type { Metadata } from "next"
import "./fonts.css"
import "./globals.css"
import { Providers } from "@/lib/providers"

export const metadata: Metadata = {
  title: "OruConnect - Verified Businesses. Trusted Results.",
  description:
    "Discover and connect with verified service providers in Nigeria. Secure, escrow-based marketplace for trusted services.",
  keywords: "Nigeria, business, services, verified, trusted, escrow, marketplace",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
}

export const viewport = {
  themeColor: "#16a34a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-inter">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
