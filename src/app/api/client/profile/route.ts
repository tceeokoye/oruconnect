import { type NextRequest, NextResponse } from "next/server";
import connectToDB from "@/lib/db";
import User from "@/models/user";
import { withRole } from "@/lib/auth-middleware";
import { normalizeRole } from "@/lib/roles";

// GET: Fetch client profile
async function getProfileHandler(request: NextRequest, auth: any) {
  try {
    await connectToDB();
    const user = await User.findById(auth.userId)
      .select("name email role phone phoneNumber state city profileImage profilePhoto")
      .lean();

    if (!user) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: normalizeRole(user.role),
        phone: user.phone || user.phoneNumber || null,
        state: user.state || null,
        city: user.city || null,
        profileImage: user.profileImage || user.profilePhoto || null,
      },
    }, { status: 200 });
  } catch (error) {
    console.error("Get profile error:", error);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}

// PUT: Update client profile
async function updateProfileHandler(request: NextRequest, auth: any) {
  try {
    const body = await request.json();

    const updateFields: Record<string, string> = {};
    if (body.name) updateFields.name = body.name;
    if (body.phone) updateFields.phone = body.phone;
    if (body.state) updateFields.state = body.state;
    if (body.city) updateFields.city = body.city;
    if (body.profileImage) updateFields.profileImage = body.profileImage;

    await connectToDB();
    const user = await User.findByIdAndUpdate(
      auth.userId,
      { $set: updateFields },
      { new: true, runValidators: true },
    )
      .select("name email role phone phoneNumber state city profileImage profilePhoto")
      .lean();

    if (!user) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Profile updated successfully",
      data: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: normalizeRole(user.role),
        phone: user.phone || user.phoneNumber || null,
        state: user.state || null,
        city: user.city || null,
        profileImage: user.profileImage || user.profilePhoto || null,
      },
    }, { status: 200 });
  } catch (error) {
    console.error("Update profile error:", error);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}

export const GET = (req: NextRequest) => withRole(req, getProfileHandler, ["USER"]);
export const PUT = (req: NextRequest) => withRole(req, updateProfileHandler, ["USER"]);
