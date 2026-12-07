import { type NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    const job = await prisma.job.findUnique({
      where: { id },
      include: {
        client: {
          select: {
            name: true,
            email: true,
            verified: true,
          }
        }
      }
    });

    if (!job) {
      return NextResponse.json(
        { success: false, message: "Job not found" },
        { status: 404 }
      );
    }

    // Map properties for legacy compatibility if needed
    const nameParts = job.client.name.split(" ");
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(" ");

    const formattedJob = {
      ...job,
      client: {
        ...job.client,
        firstName,
        lastName,
      }
    };

    return NextResponse.json(
      { success: true, data: formattedJob },
      { status: 200 }
    );
  } catch (error) {
    console.error("Fetch job by id error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch job" },
      { status: 500 }
    );
  }
}
