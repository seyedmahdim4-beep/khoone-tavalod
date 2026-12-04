
import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Announcement from "@/models/Announcement";

export async function GET() {
  try {
    await connectDB();

    const announcements = await Announcement.find({
      isActive: true,
    })
      .sort({ sortOrder: 1, createdAt: -1 })
      .select("title text image")
      .lean();

    return NextResponse.json({
      success: true,
      announcements: announcements.map((item) => ({
        ...item,
        _id: item._id.toString(),
      })),
    });
  } catch (error) {
    console.error("Announcements error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "دریافت اطلاعیه‌ها با خطا مواجه شد.",
      },
      { status: 500 }
    );
  }
}
