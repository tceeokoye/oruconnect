import { type NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import connectToDB from "@/lib/db";
import User from "@/models/user";
import { normalizeRole } from "@/lib/roles";
import { notifySuccessfulLogin } from "@/lib/login-alert";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json({ success: false, message: "Email and password are required" }, { status: 400 });
    }

    const mongoose = await connectToDB();
    const user = await User.findOne({ email }).lean();

    if (!user) {
      return NextResponse.json({ success: false, message: "Invalid email or password" }, { status: 401 });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json({ success: false, message: "Invalid email or password" }, { status: 401 });
    }

    if (user.verificationCode) {
      return NextResponse.json(
        { success: false, message: "Verify your email and finish account setup before signing in." },
        { status: 403 },
      );
    }

    const professional = user.role === "PROFESSIONAL" || user.role === "provider"
      ? await mongoose.connection.collection("professionals").findOne(
          { userId: user._id },
          { projection: { isVerified: 1, faceImage: 1, profileImage: 1 } },
        )
      : null;

    const role = normalizeRole(user.role)
    const tokenVersion = await notifySuccessfulLogin({
      userId: user._id.toString(),
      email: user.email,
      name: user.name,
      baseUrl: process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin,
    });

    const jwtSecret: string = process.env.JWT_SECRET || "secret";
    const tokenPayload = {
      userId: user._id.toString(),
      email: user.email,
      role,
      tokenVersion,
    };

    const token = jwt.sign(tokenPayload, jwtSecret, { expiresIn: (process.env.JWT_EXPIRY || "7d") as any });

    const response = NextResponse.json(
      {
        success: true,
        token,
        user: {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          role,
          verified: professional?.isVerified || user.verified || false,
          profileImage: user.profileImage || professional?.faceImage || professional?.profileImage || null,
        },
      },
      { status: 200 }
    );

    response.cookies.set({
      name: "auth_token",
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
      sameSite: "lax",
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
