import { type NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import crypto from "crypto"
import jwt from "jsonwebtoken"
import { prisma } from "@/lib/prisma"
import { notifySuccessfulLogin } from "@/lib/login-alert"

interface GoogleIdentity {
  aud?: string
  email?: string
  email_verified?: string | boolean
  exp?: string
  iss?: string
  name?: string
  picture?: string
  sub?: string
}

export async function POST(request: NextRequest) {
  if (!process.env.GOOGLE_CLIENT_ID) {
    return NextResponse.json(
      { success: false, message: "Google sign-in is not configured." },
      { status: 503 },
    )
  }

  try {
    const body = await request.json()
    const credential = typeof body.credential === "string" ? body.credential : ""
    const requestedRole = body.role === undefined ? "USER" : body.role
    if (requestedRole !== "USER" && requestedRole !== "PROFESSIONAL") {
      return NextResponse.json(
        { success: false, message: "Choose a valid account type." },
        { status: 400 },
      )
    }

    if (!credential || credential.length > 8192) {
      return NextResponse.json(
        { success: false, message: "A valid Google credential is required." },
        { status: 400 },
      )
    }

    let googleResponse: Response
    try {
      googleResponse = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
        { cache: "no-store" },
      )
    } catch (error) {
      console.error("Could not verify Google credential:", error)
      return NextResponse.json(
        { success: false, message: "Google sign-in is temporarily unavailable." },
        { status: 502 },
      )
    }

    if (!googleResponse.ok) {
      return NextResponse.json(
        { success: false, message: "Google credential is invalid or expired." },
        { status: 401 },
      )
    }

    const identity = (await googleResponse.json()) as GoogleIdentity
    const email = identity.email?.trim().toLowerCase()
    const expiresAt = Number(identity.exp)
    if (
      identity.aud !== process.env.GOOGLE_CLIENT_ID ||
      !["accounts.google.com", "https://accounts.google.com"].includes(identity.iss || "") ||
      !identity.sub ||
      !email ||
      (identity.email_verified !== true && identity.email_verified !== "true") ||
      !Number.isFinite(expiresAt) ||
      expiresAt * 1000 <= Date.now()
    ) {
      return NextResponse.json(
        { success: false, message: "Google account could not be verified." },
        { status: 401 },
      )
    }

    let user = await prisma.user.findUnique({
      where: { email },
      include: { professional: true },
    })

    if (!user) {
      const temporaryPassword = crypto.randomBytes(32).toString("hex")
      const password = await bcrypt.hash(temporaryPassword, 10)
      const displayName = identity.name?.trim() || email.split("@")[0]
      user = await prisma.user.create({
        data: {
          name: displayName,
          email,
          password,
          role: requestedRole,
          profileImage: identity.picture || null,
          verified: true,
          wallet: { create: { availableBalance: 0, escrowBalance: 0 } },
        },
        include: { professional: true },
      })
    } else {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          verificationCode: null,
          verificationExpires: null,
          ...(user.role === "USER" ? { verified: true } : {}),
          ...(!user.profileImage && identity.picture ? { profileImage: identity.picture } : {}),
        },
        include: { professional: true },
      })
    }

    const tokenVersion = await notifySuccessfulLogin({
      userId: user.id,
      email: user.email,
      name: user.name,
      baseUrl: process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin,
    })

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role, tokenVersion },
      process.env.JWT_SECRET || "secret",
      { expiresIn: "7d" },
    )

    const response = NextResponse.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        verified: user.professional?.isVerified || user.verified,
        profileImage:
          user.profileImage ||
          user.professional?.faceImage ||
          user.professional?.profileImage ||
          null,
      },
    })

    response.cookies.set({
      name: "auth_token",
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
      sameSite: "lax",
    })

    return response
  } catch (error) {
    console.error("Google sign-in error:", error)
    return NextResponse.json(
      { success: false, message: "Google sign-in failed." },
      { status: 500 },
    )
  }
}
