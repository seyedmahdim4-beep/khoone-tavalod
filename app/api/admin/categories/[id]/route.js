
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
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

export async function PATCH(request, { params }) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز" },
        { status: 401 }
      );
    }

    await connectDB();

    const { id } = await params;
    const body = await request.json();

    const category = await Category.findById(id);

    if (!category) {
      return NextResponse.json(
        { success: false, message: "دسته‌بندی پیدا نشد" },
        { status: 404 }
      );
    }

    if (body.name !== undefined) {
      const name = String(body.name).trim();

      if (!name || name.length > 60) {
        return NextResponse.json(
          { success: false, message: "نام دسته‌بندی نامعتبر است" },
          { status: 400 }
        );
      }

      const duplicate = await Category.findOne({
        name,
        _id: { $ne: id },
      });

      if (duplicate) {
        return NextResponse.json(
          { success: false, message: "این نام قبلاً ثبت شده است" },
          { status: 409 }
        );
      }

      const oldName = category.name;

      if (oldName !== name) {
        await Product.updateMany(
          { category: oldName },
          { $set: { category: name } }
        );

        category.name = name;
      }
    }

    if (body.isActive !== undefined) {
      category.isActive = Boolean(body.isActive);
    }

    await category.save();

    return NextResponse.json({
      success: true,
      category,
    });
  } catch (error) {
    console.error("PATCH ADMIN CATEGORY ERROR:", error);

    return NextResponse.json(
      { success: false, message: "خطا در ویرایش دسته‌بندی" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز" },
        { status: 401 }
      );
    }

    await connectDB();

    const { id } = await params;

    const category = await Category.findById(id);

    if (!category) {
      return NextResponse.json(
        { success: false, message: "دسته‌بندی پیدا نشد" },
        { status: 404 }
      );
    }

    const productCount = await Product.countDocuments({
      category: category.name,
    });

    if (productCount > 0) {
      return NextResponse.json(
        {
          success: false,
          message: `این دسته‌بندی ${productCount} محصول دارد. ابتدا محصولات آن را به دسته دیگری منتقل کن.`,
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
    console.error("DELETE ADMIN CATEGORY ERROR:", error);

    return NextResponse.json(
      { success: false, message: "خطا در حذف دسته‌بندی" },
      { status: 500 }
    );
  }
}
