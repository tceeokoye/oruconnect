import { type NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import connectToDB from "@/lib/db";
import User from "@/models/user";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request body." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ success: false, message: "Invalid request body." }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  const token = typeof payload.token === "string" ? payload.token : "";
  const password = typeof payload.password === "string" ? payload.password : "";

  if (!token || !password) {
    return NextResponse.json({ success: false, message: "A recovery link and new password are required." }, { status: 400 });
  }

  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return NextResponse.json(
      { success: false, message: "Password must be 8 to 72 bytes long." },
      { status: 400 },
    );
  }

  try {
    await connectToDB();
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const now = new Date();
    const user = await User.findOne({
      loginRecoveryTokens: {
        $elemMatch: { tokenHash, expiresAt: { $gt: now } },
      },
    }).select("_id");

    if (!user) {
      return NextResponse.json(
        { success: false, message: "This recovery link is invalid, expired, or already used." },
        { status: 400 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const redeemedAt = new Date();
    const result = await User.updateOne(
      {
        _id: user._id,
        loginRecoveryTokens: {
          $elemMatch: { tokenHash, expiresAt: { $gt: redeemedAt } },
        },
      },
      {
        $set: { password: passwordHash, loginRecoveryTokens: [] },
        $inc: { tokenVersion: 1 },
      },
    );

    if (result.modifiedCount !== 1) {
      return NextResponse.json(
        { success: false, message: "This recovery link is invalid, expired, or already used." },
        { status: 400 },
      );
    }

    const response = NextResponse.json({
      success: true,
      message: "Your password was changed and all active sessions were signed out.",
    });
    response.cookies.delete("auth_token");
    return response;
  } catch (error) {
    console.error("Account recovery error:", error);
    return NextResponse.json(
      { success: false, message: "Could not secure your account. Please try again." },
      { status: 500 },
    );
  }
}
