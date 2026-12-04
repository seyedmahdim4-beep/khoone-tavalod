
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";

import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import { uploadCategoryImage } from "@/lib/arvan";

export const runtime = "nodejs";

async function getAdmin() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("khone-token")?.value;

    if (!token) return null;

    const payload = await verifyToken(token);
    await connectDB();

    const user = await User.findById(payload.userId)
      .select("_id role status")
      .lean();

    if (!user || user.role !== "admin" || user.status !== "active") {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

export async function POST(request) {
  try {
    if (!(await getAdmin())) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("image");

    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json(
        { success: false, message: "لطفاً یک عکس انتخاب کنید." },
        { status: 400 }
      );
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { success: false, message: "فرمت عکس باید JPG، PNG یا WEBP باشد." },
        { status: 400 }
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, message: "حجم عکس نباید بیشتر از ۵ مگابایت باشد." },
        { status: 400 }
      );
    }

    const imageUrl = await uploadCategoryImage(file);

    return NextResponse.json({
      success: true,
      message: "عکس با موفقیت آپلود شد.",
      image: imageUrl,
    });
  } catch (error) {
    console.error("Category image upload error:", error);

    return NextResponse.json(
      { success: false, message: "آپلود عکس ناموفق بود." },
      { status: 500 }
    );
  }
}
