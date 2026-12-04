
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Product from "@/models/Product";

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("khone-token")?.value;

  if (!token) return null;

  try {
    const payload = await verifyToken(token);

    if (
      !payload?.userId ||
      !mongoose.Types.ObjectId.isValid(payload.userId)
    ) {
      return null;
    }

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

export async function GET() {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز است." },
        { status: 403 }
      );
    }

    await connectDB();

    const products = await Product.find({})
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      products: products.map((product) => ({
        ...product,
        _id: product._id.toString(),
        discountPercent: Math.min(
          99,
          Math.max(0, Number(product.discountPercent) || 0)
        ),
        costPrice:
          product.costPrice == null ? null : Number(product.costPrice),
        lowStockThreshold: Number(product.lowStockThreshold ?? 5),
      })),
    });
  } catch (error) {
    console.error("Admin get products error:", error);

    return NextResponse.json(
      { success: false, message: "خطا در دریافت محصولات." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز است." },
        { status: 403 }
      );
    }

    await connectDB();

    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "اطلاعات ارسال‌شده معتبر نیست." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: "اطلاعات ارسال‌شده معتبر نیست." },
        { status: 400 }
      );
    }

    const name = String(body.name ?? "").trim();
    const category = String(body.category ?? "").trim();
    const sku = String(body.sku ?? "").trim();
    const description = String(body.description ?? "");
    const image = String(body.image ?? "").trim();
    const emoji = String(body.emoji ?? "📦").trim();

    const price = Number(body.price);
    const costPrice =
      body.costPrice === "" || body.costPrice == null
        ? null
        : Number(body.costPrice);

    const stock = Number(body.stock ?? 0);
    const discountPercent = Number(body.discountPercent ?? 0);
    const lowStockThreshold = Number(body.lowStockThreshold ?? 5);

    if (!name || !category || !sku) {
      return NextResponse.json(
        {
          success: false,
          message: "نام، دسته‌بندی و کد محصول الزامی است.",
        },
        { status: 400 }
      );
    }

    if (
      !Number.isSafeInteger(price) ||
      price < 0 ||
      !Number.isSafeInteger(stock) ||
      stock < 0 ||
      !Number.isSafeInteger(lowStockThreshold) ||
      lowStockThreshold < 0 ||
      (costPrice !== null &&
        (!Number.isSafeInteger(costPrice) || costPrice < 0))
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "قیمت، موجودی یا حد هشدار معتبر نیست.",
        },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(discountPercent) ||
      discountPercent < 0 ||
      discountPercent > 99
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "درصد تخفیف باید بین صفر تا ۹۹ باشد.",
        },
        { status: 400 }
      );
    }

    const product = await Product.create({
      name,
      category,
      sku,
      description,
      image,
      emoji,
      price,
      costPrice,
      stock,
      lowStockThreshold,
      discountPercent,
      popular: body.popular === true,
      isActive: body.isActive !== false,
    });

    return NextResponse.json(
      {
        success: true,
        message: "محصول با موفقیت اضافه شد.",
        product: {
          ...product.toObject(),
          _id: product._id.toString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: "این کد محصول قبلاً ثبت شده است." },
        { status: 409 }
      );
    }

    if (
      error.name === "ValidationError" ||
      error.name === "CastError"
    ) {
      return NextResponse.json(
        { success: false, message: "اطلاعات محصول معتبر نیست." },
        { status: 400 }
      );
    }

    console.error("Admin create product error:", error);

    return NextResponse.json(
      { success: false, message: "افزودن محصول ناموفق بود." },
      { status: 500 }
    );
  }
}
