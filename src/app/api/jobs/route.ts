import { type NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get("status");

    // Build query
    const where: any = {};
    if (status) {
      where.status = status;
    }

    // Fetch jobs, populate client details
    const jobs = await prisma.job.findMany({
      where,
      include: {
        client: {
          select: {
            name: true,
            email: true,
            profileImage: true,
            verified: true,
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(
      {
        success: true,
        data: jobs,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Fetch jobs error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch jobs" },
      { status: 500 }
    );
  }
}
