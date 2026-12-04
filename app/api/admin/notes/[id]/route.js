
import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { cookies } from "next/headers";
import mongoose from "mongoose";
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

export async function PATCH(request, { params }) {
  try {
    await connectDB();

    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ message: "دسترسی غیرمجاز" }, { status: 401 });
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "شناسه نامعتبر است" }, { status: 400 });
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

    const note = await AdminNote.findByIdAndUpdate(
      id,
      { title, content },
      { new: true, runValidators: true }
    );

    if (!note) {
      return NextResponse.json(
        { message: "یادداشت پیدا نشد" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, note });
  } catch (error) {
    console.error("PATCH admin note:", error);
    return NextResponse.json(
      { message: "خطا در ویرایش یادداشت" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    await connectDB();

    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ message: "دسترسی غیرمجاز" }, { status: 401 });
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "شناسه نامعتبر است" }, { status: 400 });
    }

    const note = await AdminNote.findByIdAndDelete(id);

    if (!note) {
      return NextResponse.json(
        { message: "یادداشت پیدا نشد" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE admin note:", error);
    return NextResponse.json(
      { message: "خطا در حذف یادداشت" },
      { status: 500 }
    );
  }
}
