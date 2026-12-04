import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import { uploadAnnouncementImage } from "@/lib/arvanStorage";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    await connectDB();

    const cookieStore = await cookies();
    const token = cookieStore.get("khone-token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز" },
        { status: 401 }
      );
    }

    const payload = await verifyToken(token);

    if (!payload?.userId || !mongoose.Types.ObjectId.isValid(payload.userId)) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز" },
        { status: 401 }
      );
    }

    const admin = await User.findById(payload.userId)
      .select("_id role status")
      .lean();

    if (!admin || admin.role !== "admin" || admin.status !== "active") {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("image");

    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json(
        { message: "تصویر انتخاب نشده" },
        { status: 400 }
      );
    }

    const image = await uploadAnnouncementImage(file);

    return NextResponse.json({ image });
  } catch (error) {
    console.error("Announcement image upload error:", error);

    return NextResponse.json(
      { message: "آپلود تصویر انجام نشد" },
      { status: 500 }
    );
  }
}