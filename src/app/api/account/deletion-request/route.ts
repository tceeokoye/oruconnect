import { type NextRequest, NextResponse } from "next/server"
import connectToDB from "@/lib/db"
import HelpTicket from "@/models/help-ticket"
import { withAuth } from "@/lib/auth-middleware"

const requestTitle = "Account deletion request"
const requestDescription =
  "The user requested deletion of their OruConnect account. Please review and process this request according to the account deletion policy."

async function createDeletionRequest(_request: NextRequest, auth: { userId: string }) {
  try {
    await connectToDB()

    const existingRequest = await HelpTicket.findOne({
      userId: auth.userId,
      title: requestTitle,
      status: { $in: ["open", "in_progress", "waiting_for_client"] },
    }).select("_id").lean()

    if (existingRequest) {
      return NextResponse.json({
        success: true,
        message: "You already have an account deletion request open with support.",
      })
    }

    await HelpTicket.create({
      userId: auth.userId,
      title: requestTitle,
      description: requestDescription,
      category: "account",
      priority: "high",
      status: "open",
      messages: [
        {
          sender: auth.userId,
          senderRole: "client",
          message: requestDescription,
          sentAt: new Date(),
        },
      ],
    })

    return NextResponse.json({
      success: true,
      message: "Your account deletion request was sent to support.",
    }, { status: 201 })
  } catch (error) {
    console.error("Create account deletion request error:", error)
    return NextResponse.json(
      { success: false, message: "Could not send your account deletion request." },
      { status: 500 },
    )
  }
}

export const POST = (request: NextRequest) => withAuth(request, createDeletionRequest)
