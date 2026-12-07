import { type NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withRole } from "@/lib/auth-middleware";
import { sendNotification } from "@/lib/notifications";

async function createJobRequest(request: NextRequest, auth: { userId: string }) {
  try {
    const body = await request.json();
    const jobId = typeof body.jobId === "string" ? body.jobId : "";
    const jobDescription = typeof body.jobDescription === "string" ? body.jobDescription.trim() : "";
    const timeframe = typeof body.timeframe === "string" ? body.timeframe.trim() : "";
    const budget = Number(body.budget);

    if (!jobId || jobDescription.length < 20 || !timeframe || !Number.isFinite(budget) || budget <= 0) {
      return NextResponse.json(
        { success: false, message: "A valid budget, timeframe, and proposal of at least 20 characters are required." },
        { status: 400 }
      );
    }

    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job) {
      return NextResponse.json(
        { success: false, message: "Job not found" },
        { status: 404 }
      );
    }

    if (job.status !== "open") {
      return NextResponse.json(
        { success: false, message: "This job is no longer accepting proposals." },
        { status: 409 }
      );
    }

    if (job.clientId === auth.userId) {
      return NextResponse.json(
        { success: false, message: "You cannot submit a proposal to your own job." },
        { status: 403 }
      );
    }

    if (job.targetProviderId && job.targetProviderId !== auth.userId) {
      return NextResponse.json(
        { success: false, message: "This job request is assigned to another professional." },
        { status: 403 }
      );
    }

    const professional = await prisma.professional.findUnique({
      where: { userId: auth.userId },
    });
    if (!professional) {
      return NextResponse.json(
        { success: false, message: "Complete your professional profile before submitting proposals." },
        { status: 403 }
      );
    }

    const existingRequest = await prisma.jobRequest.findFirst({
      where: {
        jobId,
        providerId: professional.id,
        status: { in: ["pending", "accepted"] },
      },
    });
    if (existingRequest) {
      return NextResponse.json(
        { success: false, message: "You have already submitted a proposal for this job." },
        { status: 409 }
      );
    }

    const jobRequest = await prisma.jobRequest.create({
      data: {
        jobId,
        clientId: job.clientId,
        providerId: professional.id,
        budget,
        jobDescription,
        timeframe,
        message: jobDescription,
        status: "pending",
      },
    });

    await sendNotification({
      userId: job.clientId,
      type: "order",
      title: "New Proposal",
      message: `A professional has submitted a proposal for "${job.title}".`,
      refModel: "JobRequest",
      relatedId: jobRequest.id,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Proposal submitted successfully",
        data: jobRequest,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create proposal error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to submit proposal" },
      { status: 500 }
    );
  }
}

export const POST = (request: NextRequest) =>
  withRole(request, createJobRequest, ["PROFESSIONAL"]);
