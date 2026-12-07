import { type NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { withAuth } from "@/lib/auth-middleware"

async function changePassword(request: NextRequest, auth: { userId: string }) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ message: "Invalid request body" }, { status: 400 })
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ message: "Invalid request body" }, { status: 400 })
  }

  const payload = body as Record<string, unknown>
  const currentPassword = typeof payload.currentPassword === "string" ? payload.currentPassword : ""
  const newPassword = typeof payload.newPassword === "string" ? payload.newPassword : ""

  if (!currentPassword || !newPassword) {
    return NextResponse.json({ message: "Current and new passwords are required" }, { status: 400 })
  }

  if (newPassword.length < 8 || Buffer.byteLength(newPassword, "utf8") > 72) {
    return NextResponse.json({ message: "New password must be 8 to 72 bytes long" }, { status: 400 })
  }

  if (currentPassword === newPassword) {
    return NextResponse.json({ message: "New password must be different from the current password" }, { status: 400 })
  }

  const user = await prisma.user.findUnique({ where: { id: auth.userId } })
  if (!user) {
    return NextResponse.json({ message: "Account not found" }, { status: 404 })
  }

  const currentPasswordMatches = await bcrypt.compare(currentPassword, user.password)
  if (!currentPasswordMatches) {
    return NextResponse.json({ message: "Current password is incorrect" }, { status: 400 })
  }

  const password = await bcrypt.hash(newPassword, 10)
  await prisma.user.update({ where: { id: user.id }, data: { password } })

  return NextResponse.json({ success: true, message: "Password updated successfully" })
}

export const POST = (request: NextRequest) => withAuth(request, changePassword)
