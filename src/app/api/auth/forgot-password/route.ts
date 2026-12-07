import { type NextRequest, NextResponse } from "next/server"
import crypto from "crypto"
import connectToDB from "@/lib/db"
import User from "@/models/user"
import { isEmailConfigured, sendPasswordResetEmail } from "@/lib/email-service"

const genericResponse = {
  success: true,
  message: "If an account exists for that email, a password reset link will be sent.",
}

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ success: false, message: "Enter a valid email address." }, { status: 400 })
  }

  const email = body && typeof body === "object" && "email" in body && typeof body.email === "string"
    ? body.email.trim().toLowerCase()
    : ""

  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ success: false, message: "Enter a valid email address." }, { status: 400 })
  }

  if (!isEmailConfigured()) {
    return NextResponse.json(
      { success: false, message: "Password reset email is temporarily unavailable. Please try again later." },
      { status: 503 },
    )
  }

  try {
    await connectToDB()
    const user = await User.findOne({ email }).select("_id name").lean()
    if (!user) return NextResponse.json(genericResponse)

    const token = crypto.randomBytes(32).toString("hex")
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex")
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000)
    const storedToken = await User.updateOne(
      { _id: user._id },
      {
        $push: {
          loginRecoveryTokens: {
            $each: [{ tokenHash, expiresAt }],
            $slice: -20,
          },
        },
      },
    )

    if (storedToken.matchedCount !== 1) {
      throw new Error("Could not save the password reset token.")
    }

    const resetUrl = new URL(
      "/auth/secure-account",
      process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin,
    )
    resetUrl.searchParams.set("token", token)
    const firstName = typeof user.name === "string"
      ? user.name.trim().split(/\s+/)[0] || "there"
      : "there"

    const emailResult = await sendPasswordResetEmail(
      email,
      firstName,
      resetUrl.toString(),
    )

    if (!emailResult.success) {
      await User.updateOne({ _id: user._id }, { $pull: { loginRecoveryTokens: { tokenHash } } })
      return NextResponse.json(
        { success: false, message: "We couldn't send the reset email. Please try again later." },
        { status: 502 },
      )
    }

    return NextResponse.json(genericResponse)
  } catch (error) {
    console.error("Forgot password error:", error instanceof Error ? error.message : "Unknown error")
    return NextResponse.json(
      { success: false, message: "Could not process your request. Please try again later." },
      { status: 500 },
    )
  }
}
