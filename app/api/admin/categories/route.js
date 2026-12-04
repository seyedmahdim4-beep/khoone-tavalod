
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Category from "@/models/Category";
import Product from "@/models/Product";

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("khone-token")?.value;

  if (!token) return null;

  try {
    const payload = await verifyToken(token);
    await connectDB();

    const user = await User.findById(payload.userId)
      .select("_id role status")
      .lean();

    if (!user || user.status !== "active" || user.role !== "admin") {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

function validId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

export async function GET() {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز" },
        { status: 401 }
      );
    }

    const categories = await Category.find()
      .sort({ name: 1 })
      .lean();

    return NextResponse.json({ success: true, categories });
  } catch (error) {
    console.error("GET ADMIN CATEGORIES ERROR:", error);

    return NextResponse.json(
      { success: false, message: "خطا در دریافت دسته‌بندی‌ها" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const name = String(body.name || "").trim();

    if (!name || name.length > 60) {
      return NextResponse.json(
        { success: false, message: "نام دسته‌بندی باید بین ۱ تا ۶۰ کاراکتر باشد" },
        { status: 400 }
      );
    }

    const category = await Category.create({ name });

    return NextResponse.json(
      { success: true, category },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: "این دسته‌بندی قبلاً ثبت شده است" },
        { status: 409 }
      );
    }

    console.error("POST ADMIN CATEGORIES ERROR:", error);

    return NextResponse.json(
      { success: false, message: "خطا در ثبت دسته‌بندی" },
      { status: 500 }
    );
  }
}

// ویرایش نام یا وضعیت دسته‌بندی
export async function PATCH(request) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { id, name, isActive } = body;

    if (!validId(id)) {
      return NextResponse.json(
        { success: false, message: "شناسه دسته‌بندی معتبر نیست" },
        { status: 400 }
      );
    }

    const category = await Category.findById(id);

    if (!category) {
      return NextResponse.json(
        { success: false, message: "دسته‌بندی پیدا نشد" },
        { status: 404 }
      );
    }

    if (name !== undefined) {
      const newName = String(name).trim();

      if (!newName || newName.length > 60) {
        return NextResponse.json(
          { success: false, message: "نام دسته‌بندی باید بین ۱ تا ۶۰ کاراکتر باشد" },
          { status: 400 }
        );
      }

      const duplicate = await Category.findOne({
        _id: { $ne: category._id },
        name: newName,
      });

      if (duplicate) {
        return NextResponse.json(
          { success: false, message: "این نام قبلاً استفاده شده است" },
          { status: 409 }
        );
      }

      const oldName = category.name;

      if (oldName !== newName) {
        category.name = newName;
        await category.save();

        // نام دسته‌بندی محصولات وابسته هم به‌روزرسانی می‌شود
        await Product.updateMany(
          { category: oldName },
          { $set: { category: newName } }
        );
      }
    }

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        return NextResponse.json(
          { success: false, message: "وضعیت دسته‌بندی معتبر نیست" },
          { status: 400 }
        );
      }

      category.isActive = isActive;
      await category.save();
    }

    return NextResponse.json({
      success: true,
      category,
      message: "دسته‌بندی ویرایش شد",
    });
  } catch (error) {
    console.error("PATCH ADMIN CATEGORIES ERROR:", error);

    return NextResponse.json(
      { success: false, message: "خطا در ویرایش دسته‌بندی" },
      { status: 500 }
    );
  }
}

// حذف دسته‌بندی فقط در صورت نداشتن محصول
export async function DELETE(request) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { id } = body;

    if (!validId(id)) {
      return NextResponse.json(
        { success: false, message: "شناسه دسته‌بندی معتبر نیست" },
        { status: 400 }
      );
    }

    const category = await Category.findById(id);

    if (!category) {
      return NextResponse.json(
        { success: false, message: "دسته‌بندی پیدا نشد" },
        { status: 404 }
      );
    }

    const hasProducts = await Product.exists({
      category: category.name,
    });

    if (hasProducts) {
      return NextResponse.json(
        {
          success: false,
          message: "این دسته‌بندی محصول دارد؛ ابتدا محصولات آن را به دسته دیگری منتقل کنید.",
        },
        { status: 409 }
      );
    }

    await Category.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: "دسته‌بندی حذف شد",
    });
  } catch (error) {
    console.error("DELETE ADMIN CATEGORIES ERROR:", error);

    return NextResponse.json(
      { success: false, message: "خطا در حذف دسته‌بندی" },
      { status: 500 }
    );
  }
}
