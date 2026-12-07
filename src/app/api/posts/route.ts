import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { verifyAuth } from "@/lib/auth-middleware"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const providerId = searchParams.get("providerId")
    const status = searchParams.get("status")

    let where: any = {}
    let isOwner = false
    if (providerId) {
      const professional = await prisma.professional.findUnique({
        where: { userId: providerId }
      })
      if (!professional) {
        return NextResponse.json({ success: true, data: [], posts: [], total: 0, hasMore: false }, { status: 200 })
      }
      where.providerId = professional.id
      const auth = await verifyAuth(request)
      isOwner = Boolean(auth.authenticated && auth.user?.userId === professional.userId)
    }

    if (!isOwner) where.status = { not: "draft" }
    if (status) {
      if (status === "draft" && !isOwner) {
        return NextResponse.json({ success: false, message: "You are not allowed to view these drafts." }, { status: 403 })
      }
      where.status = status
    }

    const posts = await prisma.post.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        provider: {
          select: {
            name: true,
            isVerified: true,
            profileImage: true,
            user: { select: { name: true } }
          }
        }
      }
    })

    const formattedPosts = posts.map((post: any) => ({
      id: post.id,
      providerId: post.providerId,
      providerName: post.providerName !== "undefined undefined" && post.providerName ? post.providerName : (post.provider?.name || post.provider?.user?.name || "Verified Provider"),
      businessName: post.businessName !== "undefined undefined" && post.businessName ? post.businessName : "",
      verified: post.provider.isVerified,
      type: post.type,
      caption: post.caption,
      mediaUrl: post.mediaUrl,
      mediaUrls: post.mediaUrls,
      mediaThumbnail: post.mediaThumbnail,
      mediaType: post.type.includes("video") ? "video" : "image",
      status: post.status,
      likes: post.likes,
      comments: post.comments,
      shares: post.shares,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    }))

    return NextResponse.json(
      {
        success: true,
        data: formattedPosts,
        posts: formattedPosts, 
        total: formattedPosts.length,
        hasMore: false,
      },
      { status: 200 },
    )
  } catch (error) {
    console.error("Error fetching native posts from Supabase:", error)
    return NextResponse.json({ message: "Failed to fetch posts" }, { status: 500 })
  }
}
