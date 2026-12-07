import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { verifyAuth } from "@/lib/auth-middleware"

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ postId: string }> },
) {
  try {
    const auth = await verifyAuth(request)
    if (!auth.authenticated || !auth.user) {
      return NextResponse.json({ success: false, message: auth.error }, { status: 401 })
    }

    const { postId } = await context.params
    const professional = await prisma.professional.findUnique({
      where: { userId: auth.user.userId },
    })
    if (!professional) {
      return NextResponse.json({ success: false, message: "Provider profile not found." }, { status: 404 })
    }
    if (!professional.isVerified) {
      return NextResponse.json(
        { success: false, message: "Your account must be verified before publishing drafts." },
        { status: 403 },
      )
    }

    const draft = await prisma.post.findFirst({
      where: { id: postId, providerId: professional.id, status: "draft" },
    })
    if (!draft) {
      return NextResponse.json({ success: false, message: "Draft not found." }, { status: 404 })
    }

    const post = await prisma.post.update({
      where: { id: draft.id },
      data: { status: "approved" },
    })

    return NextResponse.json({ success: true, message: "Draft published successfully.", post })
  } catch (error) {
    console.error("Publish draft error:", error)
    return NextResponse.json({ success: false, message: "Could not publish this draft." }, { status: 500 })
  }
}
