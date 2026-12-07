import { type NextRequest, NextResponse } from "next/server";
import connectToDB from "@/lib/db";
import NotificationPreference from "@/models/notification-preference";
import { withAuth } from "@/lib/auth-middleware";

async function getPreferencesHandler(_request: NextRequest, auth: { userId: string }) {
  try {
    await connectToDB();

    let preferences = await NotificationPreference.findOne({ userId: auth.userId });

    // Create default preferences if they don't exist
    if (!preferences) {
      preferences = new NotificationPreference({ userId: auth.userId });
      await preferences.save();
    }

    return NextResponse.json({
      success: true,
      data: preferences,
    });
  } catch (error) {
    console.error("Get notification preferences error:", error);
    return NextResponse.json(
      { message: "Failed to fetch preferences" },
      { status: 500 }
    );
  }
}

async function updatePreferencesHandler(request: NextRequest, auth: { userId: string }) {
  try {
    await connectToDB();

    const body = await request.json();

    let preferences = await NotificationPreference.findOne({ userId: auth.userId });

    if (!preferences) {
      preferences = new NotificationPreference({ userId: auth.userId });
    }

    const editableFields = [
      "emailEnabled",
      "pushEnabled",
      "emailNotifications",
      "pushNotifications",
      "inAppNotifications",
      "notificationFrequency",
      "quietHoursEnabled",
      "quietHoursStart",
      "quietHoursEnd",
    ];
    for (const field of editableFields) {
      if (Object.prototype.hasOwnProperty.call(body, field)) {
        preferences.set(field, body[field]);
      }
    }

    preferences.updatedAt = new Date();
    await preferences.save();

    return NextResponse.json({
      success: true,
      data: preferences,
      message: "Notification preferences updated",
    });
  } catch (error) {
    console.error("Update notification preferences error:", error);
    return NextResponse.json(
      { message: "Failed to update preferences" },
      { status: 500 }
    );
  }
}

export const GET = (request: NextRequest) => withAuth(request, getPreferencesHandler);
export const PUT = (request: NextRequest) => withAuth(request, updatePreferencesHandler);
