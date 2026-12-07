import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import jwt from "jsonwebtoken"
import bcrypt from "bcryptjs"
import crypto from "crypto"

const jwtSecret = process.env.JWT_SECRET || "secret"

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") || ""
  if (!token) {
    return NextResponse.json({ message: "Setup token is required." }, { status: 400 })
  }

  try {
    const decodedToken = jwt.decode(token)
    if (decodedToken && typeof decodedToken === "object" && decodedToken.type === "admin_invite") {
      let decodedInvite: jwt.JwtPayload
      try {
        const verified = jwt.verify(token, jwtSecret)
        if (typeof verified === "string") throw new Error("Invalid invitation payload")
        decodedInvite = verified
      } catch {
        return NextResponse.json({ message: "Invalid or expired invitation token." }, { status: 400 })
      }

      const invitedUser = await prisma.user.findUnique({
        where: { id: String(decodedInvite.userId || "") },
        select: { role: true },
      })
      if (!invitedUser) {
        return NextResponse.json({ message: "Associated account not found." }, { status: 404 })
      }

      return NextResponse.json({ role: invitedUser.role })
    }

    const setupTokenHash = crypto.createHash("sha256").update(token).digest("hex")
    const user = await prisma.user.findFirst({
      where: {
        verificationCode: setupTokenHash,
        verificationExpires: { gt: new Date() },
      },
      select: { role: true },
    })

    if (!user) {
      return NextResponse.json(
        { message: "This setup link is invalid or has expired. Request a new one." },
        { status: 400 },
      )
    }

    return NextResponse.json({ role: user.role })
  } catch (error) {
    console.error("Set password link lookup error:", error)
    return NextResponse.json({ message: "Could not verify this setup link." }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const token = typeof body.token === "string" ? body.token : ""
    const password = typeof body.password === "string" ? body.password : ""

    if (!token || !password) {
      return NextResponse.json({ message: "Missing required fields" }, { status: 400 })
    }

    if (password.length < 8) {
      return NextResponse.json(
        { message: "Password must be at least 8 characters long" },
        { status: 400 },
      )
    }

    const decodedToken = jwt.decode(token)
    if (decodedToken && typeof decodedToken === "object" && decodedToken.type === "admin_invite") {
      let decodedInvite: jwt.JwtPayload
      try {
        const verified = jwt.verify(token, jwtSecret)
        if (typeof verified === "string") throw new Error("Invalid invitation payload")
        decodedInvite = verified
      } catch {
        return NextResponse.json(
          { message: "Invalid or expired invitation token" },
          { status: 400 },
        )
      }

      const invitedUser = await prisma.user.findUnique({
        where: { id: String(decodedInvite.userId || "") },
      })
      if (!invitedUser) {
        return NextResponse.json(
          { message: "Associated account not found" },
          { status: 404 },
        )
      }

      await prisma.user.update({
        where: { id: invitedUser.id },
        data: { password: await bcrypt.hash(password, 10) },
      })
      return NextResponse.json(
        { success: true, message: "Password setup complete. You may now log in." },
        { status: 200 },
      )
    }

    const setupTokenHash = crypto.createHash("sha256").update(token).digest("hex")
    const user = await prisma.user.findFirst({
      where: {
        verificationCode: setupTokenHash,
        verificationExpires: { gt: new Date() },
      },
      include: { professional: true },
    })

    if (!user) {
      return NextResponse.json(
        { message: "This setup link is invalid or has expired. Request a new one." },
        { status: 400 },
      )
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        password: await bcrypt.hash(password, 10),
        verificationCode: null,
        verificationExpires: null,
        ...(user.role === "USER" ? { verified: true } : {}),
      },
      include: { professional: true },
    })

    const sessionToken = jwt.sign(
      { userId: updatedUser.id, email: updatedUser.email, role: updatedUser.role },
      jwtSecret,
      { expiresIn: "7d" },
    )
    const response = NextResponse.json({
      success: true,
      message: "Email verified and password set.",
      token: sessionToken,
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        role: updatedUser.role,
        verified: updatedUser.professional?.isVerified || updatedUser.verified,
        profileImage:
          updatedUser.profileImage ||
          updatedUser.professional?.faceImage ||
          updatedUser.professional?.profileImage ||
          null,
      },
    })

    response.cookies.set({
      name: "auth_token",
      value: sessionToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
      sameSite: "lax",
    })

    return response
  } catch (error) {
    console.error("Set password error:", error)
    return NextResponse.json(
      { message: "An unexpected error occurred" },
      { status: 500 },
    )
  }
}
