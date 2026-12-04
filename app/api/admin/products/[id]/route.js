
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

function isDuplicateKeyError(error) {
  return error?.code === 11000;
}

export async function PATCH(request, { params }) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز است." },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "شناسه محصول معتبر نیست." },
        { status: 400 }
      );
    }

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

    const allowedFields = [
      "name",
      "category",
      "description",
      "price",
      "costPrice",
      "discountPercent",
      "stock",
      "lowStockThreshold",
      "sku",
      "image",
      "emoji",
      "popular",
      "isActive",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates[field] = body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { success: false, message: "فیلدی برای ویرایش ارسال نشده است." },
        { status: 400 }
      );
    }

    // اعتبارسنجی فیلدهای متنی ضروری
    for (const field of ["name", "category", "sku"]) {
      if (field in updates) {
        if (typeof updates[field] !== "string") {
          return NextResponse.json(
            { success: false, message: "اطلاعات محصول معتبر نیست." },
            { status: 400 }
          );
        }

        updates[field] = updates[field].trim();

        if (!updates[field]) {
          const messages = {
            name: "نام محصول الزامی است.",
            category: "دسته‌بندی الزامی است.",
            sku: "کد محصول الزامی است.",
          };

          return NextResponse.json(
            { success: false, message: messages[field] },
            { status: 400 }
          );
        }
      }
    }

    // اعتبارسنجی طول SKU
    if ("sku" in updates && updates.sku.length > 50) {
      return NextResponse.json(
        {
          success: false,
          message: "کد محصول نباید بیشتر از ۵۰ کاراکتر باشد.",
        },
        { status: 400 }
      );
    }

    // اعتبارسنجی قیمت، موجودی و حد هشدار
    for (const field of ["price", "stock", "lowStockThreshold"]) {
      if (field in updates) {
        updates[field] = Number(updates[field]);

        if (
          !Number.isSafeInteger(updates[field]) ||
          updates[field] < 0
        ) {
          const messages = {
            price: "قیمت فروش معتبر نیست.",
            stock: "موجودی معتبر نیست.",
            lowStockThreshold: "حد هشدار موجودی معتبر نیست.",
          };

          return NextResponse.json(
            { success: false, message: messages[field] },
            { status: 400 }
          );
        }
      }
    }

    // اعتبارسنجی قیمت خرید
    if ("costPrice" in updates) {
      if (updates.costPrice === "" || updates.costPrice === null) {
        updates.costPrice = null;
      } else {
        updates.costPrice = Number(updates.costPrice);

        if (
          !Number.isSafeInteger(updates.costPrice) ||
          updates.costPrice < 0
        ) {
          return NextResponse.json(
            { success: false, message: "قیمت خرید معتبر نیست." },
            { status: 400 }
          );
        }
      }
    }

    // اعتبارسنجی تخفیف
    if ("discountPercent" in updates) {
      updates.discountPercent = Number(updates.discountPercent);

      if (
        !Number.isInteger(updates.discountPercent) ||
        updates.discountPercent < 0 ||
        updates.discountPercent > 99
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "درصد تخفیف باید بین صفر تا ۹۹ باشد.",
          },
          { status: 400 }
        );
      }
    }

    // اعتبارسنجی وضعیت‌ها
    for (const field of ["popular", "isActive"]) {
      if (field in updates && typeof updates[field] !== "boolean") {
        return NextResponse.json(
          { success: false, message: "مقدار وضعیت محصول معتبر نیست." },
          { status: 400 }
        );
      }
    }

    // اعتبارسنجی توضیحات
    if (
      "description" in updates &&
      typeof updates.description !== "string"
    ) {
      return NextResponse.json(
        { success: false, message: "توضیحات محصول معتبر نیست." },
        { status: 400 }
      );
    }

    // اعتبارسنجی تصویر
    if ("image" in updates) {
      if (typeof updates.image !== "string") {
        return NextResponse.json(
          { success: false, message: "تصویر محصول معتبر نیست." },
          { status: 400 }
        );
      }

      updates.image = updates.image.trim();
    }

    // اعتبارسنجی ایموجی
    if ("emoji" in updates) {
      if (typeof updates.emoji !== "string") {
        return NextResponse.json(
          { success: false, message: "نماد محصول معتبر نیست." },
          { status: 400 }
        );
      }

      updates.emoji = updates.emoji.trim() || "📦";
    }

    await connectDB();

    // بررسی وجود محصول
    const existingProduct = await Product.findById(id)
      .select("_id")
      .lean();

    if (!existingProduct) {
      return NextResponse.json(
        { success: false, message: "محصول پیدا نشد." },
        { status: 404 }
      );
    }

    // بررسی SKU تکراری پیش از ذخیره
    // این بررسی برای نمایش پیام بهتر است؛ unique index دیتابیس
    // همچنان جلوی ثبت هم‌زمان کدهای تکراری را می‌گیرد.
    if ("sku" in updates) {
      const duplicateSKU = await Product.findOne({
        sku: updates.sku,
        _id: { $ne: id },
      })
        .select("_id")
        .lean();

      if (duplicateSKU) {
        return NextResponse.json(
          {
            success: false,
            message: "این کد محصول قبلاً برای محصول دیگری ثبت شده است.",
          },
          { status: 409 }
        );
      }
    }

    const product = await Product.findByIdAndUpdate(
      id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    ).lean();

    if (!product) {
      return NextResponse.json(
        { success: false, message: "محصول پیدا نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "محصول با موفقیت ویرایش شد.",
      product: {
        ...product,
        _id: product._id.toString(),
        discountPercent: Math.min(
          99,
          Math.max(0, Number(product.discountPercent) || 0)
        ),
        lowStockThreshold: Number(product.lowStockThreshold ?? 5),
      },
    });
  } catch (error) {
    // خطای یکتایی MongoDB
    if (isDuplicateKeyError(error)) {
      return NextResponse.json(
        {
          success: false,
          message: "این کد محصول قبلاً ثبت شده است. کد دیگری وارد کنید.",
        },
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

    console.error("Admin update product error:", error);

    return NextResponse.json(
      { success: false, message: "ویرایش محصول ناموفق بود." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز است." },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "شناسه محصول معتبر نیست." },
        { status: 400 }
      );
    }

    await connectDB();

    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      return NextResponse.json(
        { success: false, message: "محصول پیدا نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "محصول حذف شد.",
    });
  } catch (error) {
    console.error("Admin delete product error:", error);

    return NextResponse.json(
      { success: false, message: "حذف محصول ناموفق بود." },
      { status: 500 }
    );
  }
}
