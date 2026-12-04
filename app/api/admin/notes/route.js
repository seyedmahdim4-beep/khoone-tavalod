
import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import AdminNote from "@/models/AdminNote";

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("khone-token")?.value;

  if (!token) return null;

  try {
    const payload = await verifyToken(token);
    const userId = payload?.id || payload?.userId || payload?._id;

    if (!userId) return null;

    const user = await User.findById(userId);

    if (!user || user.role !== "admin" || user.status === "blocked") {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    await connectDB();

    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ message: "دسترسی غیرمجاز" }, { status: 401 });
    }

    const notes = await AdminNote.find({})
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, notes });
  } catch (error) {
    console.error("GET admin notes:", error);
    return NextResponse.json(
      { message: "خطا در دریافت یادداشت‌ها" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await connectDB();

    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ message: "دسترسی غیرمجاز" }, { status: 401 });
    }

    const body = await request.json();
    const title = String(body.title || "").trim();
    const content = String(body.content || "").trim();

    if (!content) {
      return NextResponse.json(
        { message: "متن یادداشت الزامی است" },
        { status: 400 }
      );
    }

    if (title.length > 200 || content.length > 20000) {
      return NextResponse.json(
        { message: "طول عنوان یا متن بیش از حد مجاز است" },
        { status: 400 }
      );
    }

    const note = await AdminNote.create({
      title,
      content,
      createdBy: admin.name || admin.fullName || "مدیر",
    });

    return NextResponse.json(
      { success: true, note },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST admin notes:", error);
    return NextResponse.json(
      { message: "خطا در ثبت یادداشت" },
      { status: 500 }
    );
  }
}
