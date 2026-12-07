import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { withRole } from "@/lib/auth-middleware"

type RouteContext = { params: Promise<{ id: string }> }

const isValidJobId = (id: string) => /^[a-f\d]{24}$/i.test(id)

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params
  if (!isValidJobId(id)) {
    return NextResponse.json({ success: false, message: "Job not found" }, { status: 404 })
  }

  return withRole(request, async (_request, auth) => {
    const job = await prisma.job.findFirst({
      where: { id, clientId: auth.userId },
    })
    if (!job) {
      return NextResponse.json({ success: false, message: "Job not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: job })
  }, ["USER"])
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params
  if (!isValidJobId(id)) {
    return NextResponse.json({ success: false, message: "Job not found" }, { status: 404 })
  }

  return withRole(request, async (req, auth) => {
    let body: Record<string, unknown>
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ success: false, message: "Invalid request body" }, { status: 400 })
    }

    const title = typeof body.title === "string" ? body.title.trim() : ""
    const description = typeof body.description === "string" ? body.description.trim() : ""
    const category = typeof body.category === "string" ? body.category.trim() : ""
    const budget = Number(body.budget)
    const timeline = typeof body.timeline === "string" ? body.timeline.trim() : ""
    const location = typeof body.location === "string" ? body.location.trim() : ""

    if (title.length < 10 || description.length < 50 || !category || !timeline || !location || !Number.isFinite(budget) || budget <= 0) {
      return NextResponse.json({ success: false, message: "Please provide valid job details" }, { status: 400 })
    }

    const result = await prisma.job.updateMany({
      where: { id, clientId: auth.userId, status: "open" },
      data: { title, description, category, budget, timeline, location },
    })
    if (result.count === 0) {
      const job = await prisma.job.findFirst({ where: { id, clientId: auth.userId } })
      if (!job) {
        return NextResponse.json({ success: false, message: "Job not found" }, { status: 404 })
      }
      return NextResponse.json({ success: false, message: "Only open jobs can be updated" }, { status: 409 })
    }

    const job = await prisma.job.findUnique({ where: { id } })
    return NextResponse.json({ success: true, message: "Job updated successfully", data: job })
  }, ["USER"])
}
