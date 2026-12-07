import type React from "react"
import Image from "next/image"
import Link from "next/link"
import LogoTextWhite from "@/assets/logo/ORUCONNECT WHITE.svg"
import LogoTextColor from "@/assets/logo/ORUCONNECT.svg"

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5">
      <Link
        href="/auth/login"
        aria-label="OruConnect sign in"
        className="fixed left-4 top-4 z-20 flex items-center sm:left-6 sm:top-6"
      >
        <Image
          src={LogoTextColor}
          alt="OruConnect"
          width={115}
          height={15}
          loading="eager"
          className="dark:hidden"
        />
        <Image
          src={LogoTextWhite}
          alt="OruConnect"
          width={115}
          height={15}
          loading="eager"
          className="hidden dark:block"
        />
      </Link>
      <div className="w-full max-w-md px-4">{children}</div>
    </div>
  )
}
