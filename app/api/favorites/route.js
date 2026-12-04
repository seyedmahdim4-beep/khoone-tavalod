
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Product from "@/models/Product";

async function getAuthenticatedUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("khone-token")?.value;

  if (!token) return null;

  try {
    const payload = await verifyToken(token);

    if (!mongoose.Types.ObjectId.isValid(payload.userId)) {
      return null;
    }

    const user = await User.findById(payload.userId);

    if (!user || user.status !== "active") {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

// دریافت علاقه‌مندی‌ها
export async function GET() {
  try {
    await connectDB();

    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "ابتدا وارد حساب کاربری شوید." },
        { status: 401 }
      );
    }

    const updatedUser = await User.findById(user._id).populate({
      path: "favoriteProducts",
      match: { isActive: true },
      select: "name price image emoji stock category",
    });

    return NextResponse.json({
      success: true,
      favorites: updatedUser?.favoriteProducts || [],
    });
  } catch (error) {
    console.error("Get favorites error:", error);

    return NextResponse.json(
      { success: false, message: "خطا در دریافت علاقه‌مندی‌ها." },
      { status: 500 }
    );
  }
}

// افزودن محصول به علاقه‌مندی‌ها
export async function POST(request) {
  try {
    await connectDB();

    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "ابتدا وارد حساب کاربری شوید." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const productId = body.productId;

    if (
      typeof productId !== "string" ||
      !mongoose.Types.ObjectId.isValid(productId)
    ) {
      return NextResponse.json(
        { success: false, message: "شناسه محصول معتبر نیست." },
        { status: 400 }
      );
    }

    const product = await Product.findOne({
      _id: productId,
      isActive: true,
    });

    if (!product) {
      return NextResponse.json(
        { success: false, message: "محصول پیدا نشد." },
        { status: 404 }
      );
    }

    const result = await User.updateOne(
      { _id: user._id },
      { $addToSet: { favoriteProducts: product._id } }
    );

    if (!result.matchedCount) {
      return NextResponse.json(
        { success: false, message: "ذخیره علاقه‌مندی انجام نشد." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "محصول به علاقه‌مندی‌ها اضافه شد.",
    });
  } catch (error) {
    console.error("Add favorite error:", error);

    return NextResponse.json(
      { success: false, message: "خطا در افزودن علاقه‌مندی." },
      { status: 500 }
    );
  }
}

// حذف محصول از علاقه‌مندی‌ها
export async function DELETE(request) {
  try {
    await connectDB();

    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "ابتدا وارد حساب کاربری شوید." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const productId = body.productId;

    if (
      typeof productId !== "string" ||
      !mongoose.Types.ObjectId.isValid(productId)
    ) {
      return NextResponse.json(
        { success: false, message: "شناسه محصول معتبر نیست." },
        { status: 400 }
      );
    }

    await User.updateOne(
      { _id: user._id },
      { $pull: { favoriteProducts: new mongoose.Types.ObjectId(productId) } }
    );

    return NextResponse.json({
      success: true,
      message: "محصول از علاقه‌مندی‌ها حذف شد.",
    });
  } catch (error) {
    console.error("Remove favorite error:", error);

    return NextResponse.json(
      { success: false, message: "خطا در حذف علاقه‌مندی." },
      { status: 500 }
    );
  }
}
