
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Category from "@/models/Category";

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

// دریافت دسته‌بندی‌ها
export async function GET() {
  try {
    if (!(await getAdmin())) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    const categories = await Category.find({})
      .sort({ name: 1 })
      .lean();

    return NextResponse.json({ success: true, categories });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, message: "خطا در دریافت دسته‌بندی‌ها" },
      { status: 500 }
    );
  }
}

// ساخت دسته‌بندی همراه عکس
export async function POST(request) {
  try {
    if (!(await getAdmin())) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const name = String(body.name || "").trim();
    const image = String(body.image || "").trim();

    if (!name || name.length > 60) {
      return NextResponse.json(
        {
          success: false,
          message: "نام دسته‌بندی باید بین ۱ تا ۶۰ کاراکتر باشد.",
        },
        { status: 400 }
      );
    }

    if (image.length > 2000) {
      return NextResponse.json(
        { success: false, message: "آدرس تصویر بیش از حد طولانی است." },
        { status: 400 }
      );
    }

    const category = await Category.create({
      name,
      image,
    });

    return NextResponse.json(
      {
        success: true,
        message: "دسته‌بندی ساخته شد.",
        category,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: "این دسته‌بندی قبلاً ثبت شده است." },
        { status: 409 }
      );
    }

    console.error(error);
    return NextResponse.json(
      { success: false, message: "ساخت دسته‌بندی ناموفق بود." },
      { status: 500 }
    );
  }
}

// ویرایش نام یا عکس دسته‌بندی
export async function PATCH(request) {
  try {
    if (!(await getAdmin())) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const id = String(body.id || "").trim();

    if (!id) {
      return NextResponse.json(
        { success: false, message: "شناسه دسته‌بندی ارسال نشده است." },
        { status: 400 }
      );
    }

    const updates = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();

      if (!name || name.length > 60) {
        return NextResponse.json(
          { success: false, message: "نام دسته‌بندی نامعتبر است." },
          { status: 400 }
        );
      }

      updates.name = name;
    }

    if (body.image !== undefined) {
      const image = String(body.image).trim();

      if (image.length > 2000) {
        return NextResponse.json(
          { success: false, message: "آدرس تصویر بیش از حد طولانی است." },
          { status: 400 }
        );
      }

      updates.image = image;
    }

    const category = await Category.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!category) {
      return NextResponse.json(
        { success: false, message: "دسته‌بندی پیدا نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "دسته‌بندی ویرایش شد.",
      category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: "این نام قبلاً ثبت شده است." },
        { status: 409 }
      );
    }

    console.error(error);
    return NextResponse.json(
      { success: false, message: "ویرایش دسته‌بندی ناموفق بود." },
      { status: 500 }
    );
  }
}
