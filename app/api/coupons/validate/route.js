
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Product from "@/models/Product";
import Coupon from "@/models/Coupon";

export async function POST(request) {
  try {
    await connectDB();

    const cookieStore = await cookies();
    const token = cookieStore.get("khone-token")?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: "ابتدا وارد حساب کاربری شوید." },
        { status: 401 }
      );
    }

    let payload;

    try {
      payload = await verifyToken(token);
    } catch {
      return NextResponse.json(
        { success: false, message: "نشست کاربری معتبر نیست." },
        { status: 401 }
      );
    }

    if (
      !payload?.userId ||
      !mongoose.Types.ObjectId.isValid(payload.userId)
    ) {
      return NextResponse.json(
        { success: false, message: "حساب کاربری معتبر نیست." },
        { status: 401 }
      );
    }

    const user = await User.findById(payload.userId)
      .select("_id role status")
      .lean();

    if (!user || user.status !== "active" || user.role !== "customer") {
      return NextResponse.json(
        { success: false, message: "حساب کاربری معتبر نیست." },
        { status: 401 }
      );
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "اطلاعات درخواست معتبر نیست." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: "اطلاعات درخواست معتبر نیست." },
        { status: 400 }
      );
    }

    const code =
      typeof body.code === "string"
        ? body.code.trim().toUpperCase()
        : "";

    const items = body.items;

    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
      return NextResponse.json(
        { success: false, message: "کد تخفیف معتبر نیست." },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
      return NextResponse.json(
        { success: false, message: "سبد خرید معتبر نیست." },
        { status: 400 }
      );
    }

    const quantities = new Map();

    for (const item of items) {
      if (
        !item ||
        typeof item.productId !== "string" ||
        !mongoose.Types.ObjectId.isValid(item.productId) ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1
      ) {
        return NextResponse.json(
          { success: false, message: "اطلاعات محصولات معتبر نیست." },
          { status: 400 }
        );
      }

      const id = item.productId.toLowerCase();
      const quantity = (quantities.get(id) || 0) + item.quantity;

      if (!Number.isSafeInteger(quantity) || quantity > 10000) {
        return NextResponse.json(
          { success: false, message: "تعداد محصولات معتبر نیست." },
          { status: 400 }
        );
      }

      quantities.set(id, quantity);
    }

    const products = await Product.find({
      _id: { $in: [...quantities.keys()] },
      isActive: true,
    })
      .select("_id price stock discountPercent")
      .lean();

    if (products.length !== quantities.size) {
      return NextResponse.json(
        { success: false, message: "یکی از محصولات سبد خرید موجود نیست." },
        { status: 400 }
      );
    }

    let subtotalAmount = 0;

    for (const product of products) {
      const quantity = quantities.get(product._id.toString());

      if (
        !Number.isSafeInteger(product.stock) ||
        product.stock < quantity
      ) {
        return NextResponse.json(
          { success: false, message: "موجودی یکی از محصولات کافی نیست." },
          { status: 400 }
        );
      }

      const originalPrice = Number(product.price);
      const discountPercent = Math.min(
        99,
        Math.max(0, Number(product.discountPercent) || 0)
      );

      if (!Number.isSafeInteger(originalPrice) || originalPrice < 0) {
        return NextResponse.json(
          { success: false, message: "قیمت یکی از محصولات معتبر نیست." },
          { status: 400 }
        );
      }

      const discountedPrice = Math.round(
        (originalPrice * (100 - discountPercent)) / 100
      );

      const itemTotal = discountedPrice * quantity;

      if (
        !Number.isSafeInteger(discountedPrice) ||
        !Number.isSafeInteger(itemTotal) ||
        itemTotal < 0 ||
        !Number.isSafeInteger(subtotalAmount + itemTotal)
      ) {
        return NextResponse.json(
          { success: false, message: "مبلغ سبد خرید معتبر نیست." },
          { status: 400 }
        );
      }

      subtotalAmount += itemTotal;
    }

    const coupon = await Coupon.findOne({
      code,
      isActive: true,
    }).lean();

    if (!coupon) {
      return NextResponse.json(
        { success: false, message: "کد تخفیف نامعتبر یا غیرفعال است." },
        { status: 404 }
      );
    }

    // مرجع زمان فقط ساعت سرور است؛ ساعت دستگاه مشتری استفاده نمی‌شود.
    const serverNow = new Date();

    if (coupon.startAt) {
      const startAt = new Date(coupon.startAt);

      if (
        Number.isNaN(startAt.getTime()) ||
        startAt.getTime() > serverNow.getTime()
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "زمان استفاده از این کد تخفیف هنوز شروع نشده است.",
          },
          { status: 400 }
        );
      }
    }

    if (coupon.expiresAt) {
      const expiresAt = new Date(coupon.expiresAt);

      if (
        Number.isNaN(expiresAt.getTime()) ||
        expiresAt.getTime() <= serverNow.getTime()
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "مهلت استفاده از این کد به پایان رسیده است.",
          },
          { status: 400 }
        );
      }
    }

    if (
      coupon.usageLimit != null &&
      coupon.usedCount >= coupon.usageLimit
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "ظرفیت استفاده از این کد تمام شده است.",
        },
        { status: 400 }
      );
    }

    if (
      coupon.assignedUser &&
      coupon.assignedUser.toString() !== user._id.toString()
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "این کد برای حساب شما صادر نشده است.",
        },
        { status: 403 }
      );
    }

    if (
      !Number.isSafeInteger(coupon.minPurchase) ||
      coupon.minPurchase < 0 ||
      subtotalAmount < coupon.minPurchase
    ) {
      return NextResponse.json(
        {
          success: false,
          message: `حداقل خرید برای این کد ${Number(
            coupon.minPurchase || 0
          ).toLocaleString("fa-IR")} تومان است.`,
        },
        { status: 400 }
      );
    }

    let discountAmount = 0;

    if (coupon.type === "percentage") {
      if (
        !Number.isSafeInteger(coupon.value) ||
        coupon.value < 1 ||
        coupon.value > 100
      ) {
        return NextResponse.json(
          { success: false, message: "مقدار کد تخفیف معتبر نیست." },
          { status: 400 }
        );
      }

      discountAmount = Math.floor(
        (subtotalAmount * coupon.value) / 100
      );

      if (coupon.maxDiscount != null) {
        if (
          !Number.isSafeInteger(coupon.maxDiscount) ||
          coupon.maxDiscount < 0
        ) {
          return NextResponse.json(
            { success: false, message: "سقف تخفیف معتبر نیست." },
            { status: 400 }
          );
        }

        discountAmount = Math.min(
          discountAmount,
          coupon.maxDiscount
        );
      }
    } else if (coupon.type === "fixed") {
      if (
        !Number.isSafeInteger(coupon.value) ||
        coupon.value < 0
      ) {
        return NextResponse.json(
          { success: false, message: "مقدار کد تخفیف معتبر نیست." },
          { status: 400 }
        );
      }

      discountAmount = coupon.value;
    } else {
      return NextResponse.json(
        { success: false, message: "نوع کد تخفیف معتبر نیست." },
        { status: 400 }
      );
    }

    discountAmount = Math.min(discountAmount, subtotalAmount);

    if (
      !Number.isSafeInteger(discountAmount) ||
      discountAmount < 0
    ) {
      return NextResponse.json(
        { success: false, message: "مبلغ تخفیف معتبر نیست." },
        { status: 400 }
      );
    }

    const totalAmount = subtotalAmount - discountAmount;

    return NextResponse.json({
      success: true,
      message: "کد تخفیف با موفقیت اعمال شد.",
      coupon: {
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
      },
      subtotalAmount,
      discountAmount,
      totalAmount,
      serverNow: serverNow.toISOString(),
    });
  } catch (error) {
    console.error("Validate coupon error:", error);

    return NextResponse.json(
      { success: false, message: "بررسی کد تخفیف ناموفق بود." },
      { status: 500 }
    );
  }
}
