import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    
    const professional = await prisma.professional.findUnique({
      where: { id }
    });

    if (!professional) {
      return NextResponse.json({ message: "Professional not found" }, { status: 404 });
    }

    const missingDocuments = [
      !/^\d{11}$/.test(professional.nin || "") && "valid 11-digit NIN number",
      !professional.ninImage && "NIN document",
      !professional.faceImage && "selfie",
      !professional.address && "residential address",
      !professional.proofOfAddress && "proof of address",
    ].filter(Boolean);

    if (missingDocuments.length > 0) {
      return NextResponse.json(
        { success: false, message: `Cannot approve yet. Missing: ${missingDocuments.join(", ")}.` },
        { status: 400 },
      );
    }

    // Approve the professional
    const updatedProf = await prisma.professional.update({
      where: { id },
      data: { isVerified: true }
    });

    // Ensure user role is PROFESSIONAL
    await prisma.user.update({
      where: { id: professional.userId },
      data: { role: "PROFESSIONAL", verified: true }
    });

    await prisma.notification.create({
      data: {
        userId: professional.userId,
        content: JSON.stringify({
          title: "Account Verified!",
          message: "Congratulations! Your professional business account has been approved and verified.",
          type: "verification"
        }),
        isRead: false
      }
    });

    return NextResponse.json(
      {
        success: true,
        message: "Business approved successfully",
        data: updatedProf,
      },
      { status: 200 },
    )
  } catch (error) {
    console.error("Approval error:", error);
    return NextResponse.json({ message: "Failed to approve" }, { status: 500 })
  }
}
