import { type NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import crypto from "crypto"
import { prisma } from "@/lib/prisma"
import { sendVerificationEmail } from "@/lib/email-service"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ""
    const role = body.role === undefined ? "USER" : body.role

    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, message: "Enter a valid email address." },
        { status: 400 },
      )
    }

    if (role !== "USER" && role !== "PROFESSIONAL") {
      return NextResponse.json(
        { success: false, message: "Choose a valid account type." },
        { status: 400 },
      )
    }

    const existingUser = await prisma.user.findUnique({ where: { email } })
    if (existingUser && !existingUser.verificationCode) {
      return NextResponse.json(
        { success: false, message: "An account already uses this email. Please sign in instead." },
        { status: 409 },
      )
    }
    const existingRole = existingUser?.role.toUpperCase()
    if (existingRole && !["USER", "PROFESSIONAL", "CLIENT", "PROVIDER"].includes(existingRole)) {
      return NextResponse.json(
        { success: false, message: "An account already uses this email. Please sign in instead." },
        { status: 409 },
      )
    }

    const setupToken = crypto.randomBytes(32).toString("hex")
    const tokenHash = crypto.createHash("sha256").update(setupToken).digest("hex")
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000)

    const user = existingUser
      ? await prisma.user.update({
          where: { id: existingUser.id },
          data: { role, verificationCode: tokenHash, verificationExpires },
        })
      : await prisma.user.create({
          data: {
            name: email.split("@")[0].replace(/[._-]+/g, " ").trim() || "OruConnect user",
            email,
            password: await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10),
            role,
            verificationCode: tokenHash,
            verificationExpires,
            wallet: {
              create: {
                availableBalance: 0,
                escrowBalance: 0,
              },
            },
          },
        })

    const verificationUrl = new URL(
      "/auth/set-password",
      process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin,
    )
    verificationUrl.searchParams.set("token", setupToken)

    const emailResult = await sendVerificationEmail(
      email,
      user.name.split(" ")[0] || "there",
      verificationUrl.toString(),
    )
    if (!emailResult.success) {
      return NextResponse.json(
        { success: false, message: "We couldn't send the verification email. Please try again." },
        { status: 502 },
      )
    }

    return NextResponse.json(
      { success: true, message: "Verification link sent.", email },
      { status: 200 },
    )
  } catch (error) {
    console.error("Email-only registration error:", error)
    return NextResponse.json(
      { success: false, message: "Could not start account setup. Please try again." },
      { status: 500 },
    )
  }
}
