import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { verifyAuth } from "@/lib/auth-middleware"

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuth(request)
    if (!auth.authenticated || !auth.user) {
      return NextResponse.json({ success: false, message: auth.error }, { status: 401 })
    }

    const body = await request.json()
    const { providerId, providerName, type, caption, mediaUrl, mediaUrls, mediaThumbnail, status } = body

    if (providerId && providerId !== auth.user.userId) {
      return NextResponse.json({ success: false, message: "You can only create posts for your own account." }, { status: 403 })
    }

    if (status !== "draft" && status !== "published") {
      return NextResponse.json({ success: false, message: "Choose whether to save this post as a draft or publish it." }, { status: 400 })
    }

    if (!providerId || !type || (!caption && !mediaUrl && (!mediaUrls || mediaUrls.length === 0))) {
      return NextResponse.json({ success: false, message: "Add text or media before saving this post." }, { status: 400 })
    }

    if (type === "video" || type === "video_with_text") {
      if (!mediaUrl) {
        return NextResponse.json({ message: "Video URL is required for video posts" }, { status: 400 })
      }
    }

    // providerId from Redux is actually the base User ID. We must find their Professional record.
    const professional = await prisma.professional.findUnique({
      where: { userId: auth.user.userId },
    })

    if (!professional) {
      return NextResponse.json(
        { success: false, message: "Complete your business profile and category in settings before saving a post." },
        { status: 404 },
      )
    }

    if (!professional.isVerified && status !== "draft") {
      return NextResponse.json(
        { success: false, message: "Your account is pending verification. You can save posts as drafts until approved." },
        { status: 403 },
      )
    }

    const newPost = await prisma.post.create({
      data: {
        providerId: professional.id,
        providerName: providerName && providerName !== "undefined undefined" ? providerName : professional.name,
        businessName: professional.name || null,
        type,
        caption: caption || "",
        mediaUrl: mediaUrl || null,
        mediaUrls: mediaUrls || [],
        videoUrl: type.includes("video") ? mediaUrl : null,
        mediaThumbnail: mediaThumbnail || null,
        status: status === "draft" ? "draft" : "approved",
      }
    })

    return NextResponse.json(
      {
        success: true,
        message: status === "draft" ? "Draft saved successfully." : "Post published successfully!",
        post: newPost,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Failed to create post:", error);
    return NextResponse.json({ message: "Failed to create post" }, { status: 500 })
  }
}
