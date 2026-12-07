import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { headers } from "next/headers";
import { isSessionTokenActive } from "@/lib/auth-middleware";

export async function PUT(request: Request) {
  try {
    const headersList = await headers();
    const authHeader = headersList.get("authorization");

    let userId = "";

    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      const jwtSecret = process.env.JWT_SECRET || "secret";
      let decoded: { userId: string; tokenVersion?: number };
      try {
        decoded = jwt.verify(token, jwtSecret) as { userId: string; tokenVersion?: number };
      } catch (e) {
        return NextResponse.json({ success: false, message: "Invalid token" }, { status: 401 });
      }
      if (!(await isSessionTokenActive(decoded.userId, decoded.tokenVersion))) {
        return NextResponse.json({ success: false, message: "Session expired. Please sign in again." }, { status: 401 });
      }
      userId = decoded.userId;
    } else {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      profileImage,
      firstName,
      lastName,
      phone,
      city,
      state,
      businessName,
      categoryId,
      nin,
      ninImage,
      faceImage,
      address,
      proofOfAddress,
    } = body;
    const bio = body.description ?? body.bio;

    if (nin !== undefined && nin !== "" && (typeof nin !== "string" || !/^\d{11}$/.test(nin))) {
      return NextResponse.json({ success: false, message: "NIN must contain exactly 11 digits." }, { status: 400 });
    }

    const account = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (!account) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    let professional = await prisma.professional.findUnique({
      where: { userId },
    });
    if (!professional) {
      if (account.role !== "PROFESSIONAL" || !categoryId || !businessName?.trim()) {
        return NextResponse.json(
          { success: false, message: "Add your business name and category before saving your provider profile." },
          { status: 400 },
        );
      }

      const category = await prisma.category.findUnique({ where: { id: categoryId } });
      if (!category) {
        return NextResponse.json({ success: false, message: "Select a valid business category." }, { status: 400 });
      }
    }

    // Update the User table
    const updateData: any = {};
    if (firstName || lastName) {
      updateData.name = `${firstName || ""} ${lastName || ""}`.trim();
    }
    if (profileImage !== undefined) updateData.profileImage = profileImage;
    if (phone !== undefined) updateData.phone = phone;
    if (city !== undefined) updateData.city = city;
    if (state !== undefined) updateData.state = state;

    if (Object.keys(updateData).length > 0) {
      await prisma.user.update({
        where: { id: userId },
        data: updateData,
      });
    }

    if (professional) {
      const profUpdate: any = {};
      if (profileImage !== undefined) profUpdate.profileImage = profileImage;
      if (businessName !== undefined) profUpdate.name = businessName;
      if (categoryId !== undefined) profUpdate.categoryId = categoryId;
      if (phone !== undefined) profUpdate.phone = phone;
      if (bio !== undefined) profUpdate.bio = bio;
      if (city !== undefined) profUpdate.city = city;
      if (state !== undefined) profUpdate.state = state;
      if (nin !== undefined) profUpdate.nin = nin;
      if (ninImage !== undefined) profUpdate.ninImage = ninImage;
      if (faceImage !== undefined) profUpdate.faceImage = faceImage;
      if (address !== undefined) profUpdate.address = address;
      if (proofOfAddress !== undefined) profUpdate.proofOfAddress = proofOfAddress;

      await prisma.professional.update({
        where: { id: professional.id },
        data: profUpdate,
      });
    } else {
      professional = await prisma.professional.create({
        data: {
          userId,
          categoryId,
          name: businessName.trim(),
          phone: phone || null,
          state: state || null,
          city: city || null,
          bio: bio || null,
          profileImage: profileImage || null,
          nin: nin || null,
          ninImage: ninImage || null,
          faceImage: faceImage || null,
          address: address || null,
          proofOfAddress: proofOfAddress || null,
        },
      });
    }

    return NextResponse.json({ success: true, message: "Profile updated successfully", profileImage });
  } catch (error: any) {
    console.error("Profile update error:", error);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const headersList = await headers();
    const authHeader = headersList.get("authorization");

    let userId = "";

    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      const jwtSecret = process.env.JWT_SECRET || "secret";
      let decoded: { userId: string; tokenVersion?: number };
      try {
        decoded = jwt.verify(token, jwtSecret) as { userId: string; tokenVersion?: number };
      } catch (e) {
        return NextResponse.json({ success: false, message: "Invalid token" }, { status: 401 });
      }
      if (!(await isSessionTokenActive(decoded.userId, decoded.tokenVersion))) {
        return NextResponse.json({ success: false, message: "Session expired. Please sign in again." }, { status: 401 });
      }
      userId = decoded.userId;
    } else {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        professional: true,
      },
    });

    if (!user) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        firstName: user.name.split(" ")[0] || "",
        lastName: user.name.split(" ").slice(1).join(" ") || "",
        email: user.email,
        phone: user.professional?.phone || user.phone || "",
        businessName: user.professional?.name || "",
        categoryId: user.professional?.categoryId || "",
        description: user.professional?.bio || "",
        city: user.professional?.city || user.city || "",
        state: user.professional?.state || user.state || "",
        profileImage: user.profileImage || user.professional?.profileImage || "",
        nin: user.professional?.nin || "",
        ninImage: user.professional?.ninImage || "",
        faceImage: user.professional?.faceImage || "",
        address: user.professional?.address || "",
        proofOfAddress: user.professional?.proofOfAddress || "",
        documentsComplete: Boolean(
          user.professional?.nin &&
          /^\d{11}$/.test(user.professional.nin) &&
          user.professional.ninImage &&
          user.professional.faceImage &&
          user.professional.address &&
          user.professional.proofOfAddress
        ),
        isVerified: user.professional?.isVerified || false,
      }
    });
  } catch (error: any) {
    console.error("Profile fetch error:", error);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
