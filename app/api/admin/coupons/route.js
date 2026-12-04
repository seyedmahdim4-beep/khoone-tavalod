
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Coupon from "@/models/Coupon";

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("khone-token")?.value;

  if (!token) return null;

  try {
    const payload = await verifyToken(token);

    if (!payload?.userId || !mongoose.Types.ObjectId.isValid(payload.userId)) {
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

function errorResponse(message, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

function parseOptionalDate(value, label) {
  if (value === "" || value == null) {
    return { date: null, error: null };
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return { date: null, error: `${label} معتبر نیست.` };
  }

  return { date, error: null };
}

// دریافت فهرست کدها و زمان مرجع سرور
export async function GET() {
  try {
    const admin = await getAdmin();

    if (!admin) return errorResponse("دسترسی غیرمجاز است.", 403);

    const serverNow = new Date();

    const coupons = await Coupon.find({})
      .sort({ createdAt: -1 })
      .populate("assignedUser", "storeName phone")
      .lean();

    return NextResponse.json({
      success: true,
      serverNow: serverNow.toISOString(),
      coupons,
    });
  } catch (error) {
    console.error("Get coupons error:", error);
    return errorResponse("دریافت کدهای تخفیف ناموفق بود.", 500);
  }
}

// ساخت کد تخفیف
export async function POST(request) {
  try {
    const admin = await getAdmin();

    if (!admin) return errorResponse("دسترسی غیرمجاز است.", 403);

    let body;

    try {
      body = await request.json();
    } catch {
      return errorResponse("اطلاعات ارسال‌شده معتبر نیست.");
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return errorResponse("اطلاعات ارسال‌شده معتبر نیست.");
    }

    const code = String(body.code ?? "").trim().toUpperCase();
    const type = body.type;
    const value = Number(body.value);

    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
      return errorResponse("کد تخفیف باید ۳ تا ۳۰ کاراکتر انگلیسی باشد.");
    }

    if (!["fixed", "percentage"].includes(type)) {
      return errorResponse("نوع تخفیف معتبر نیست.");
    }

    if (!Number.isSafeInteger(value) || value <= 0) {
      return errorResponse("مقدار تخفیف باید عدد صحیح مثبت باشد.");
    }

    if (type === "percentage" && value > 100) {
      return errorResponse("درصد تخفیف نمی‌تواند بیشتر از ۱۰۰ باشد.");
    }

    const minPurchase = Number(body.minPurchase ?? 0);

    const maxDiscount =
      body.maxDiscount === "" || body.maxDiscount == null
        ? null
        : Number(body.maxDiscount);

    const usageLimit =
      body.usageLimit === "" || body.usageLimit == null
        ? null
        : Number(body.usageLimit);

    if (!Number.isSafeInteger(minPurchase) || minPurchase < 0) {
      return errorResponse("کف خرید معتبر نیست.");
    }

    if (
      maxDiscount !== null &&
      (!Number.isSafeInteger(maxDiscount) || maxDiscount <= 0)
    ) {
      return errorResponse("سقف تخفیف معتبر نیست.");
    }

    if (
      usageLimit !== null &&
      (!Number.isSafeInteger(usageLimit) || usageLimit <= 0)
    ) {
      return errorResponse("محدودیت استفاده معتبر نیست.");
    }

    if (type === "fixed" && maxDiscount !== null) {
      return errorResponse("سقف تخفیف فقط برای کد درصدی قابل استفاده است.");
    }

    const startResult = parseOptionalDate(body.startAt, "تاریخ شروع");
    if (startResult.error) return errorResponse(startResult.error);

    const endResult = parseOptionalDate(body.expiresAt, "تاریخ پایان");
    if (endResult.error) return errorResponse(endResult.error);

    const startAt = startResult.date;
    const expiresAt = endResult.date;

    if (startAt && expiresAt && startAt >= expiresAt) {
      return errorResponse("تاریخ پایان باید بعد از تاریخ شروع باشد.");
    }

    const description = String(body.description ?? "").trim();

    if (description.length > 300) {
      return errorResponse("توضیحات نمی‌تواند بیشتر از ۳۰۰ کاراکتر باشد.");
    }

    let assignedUser = null;

    if (body.assignedUser) {
      const assignedUserId = String(body.assignedUser);

      if (!mongoose.Types.ObjectId.isValid(assignedUserId)) {
        return errorResponse("شناسه مشتری معتبر نیست.");
      }

      const customer = await User.findOne({
        _id: assignedUserId,
        role: "customer",
        status: "active",
      }).select("_id").lean();

      if (!customer) {
        return errorResponse("مشتری موردنظر پیدا نشد.", 404);
      }

      assignedUser = customer._id;
    }

    const coupon = await Coupon.create({
      code,
      type,
      value,
      minPurchase,
      maxDiscount,
      usageLimit,
      assignedUser,
      startAt,
      expiresAt,
      description,
      createdBy: admin._id,
    });

    return NextResponse.json({
      success: true,
      message: "کد تخفیف با موفقیت ساخته شد.",
      coupon,
    }, { status: 201 });
  } catch (error) {
    if (error.code === 11000) {
      return errorResponse("این کد تخفیف قبلاً ثبت شده است.", 409);
    }

    if (error.name === "ValidationError" || error.name === "CastError") {
      return errorResponse(error.message || "اطلاعات کد تخفیف معتبر نیست.");
    }

    console.error("Create coupon error:", error);
    return errorResponse("ساخت کد تخفیف ناموفق بود.", 500);
  }
}

// فعال یا غیرفعال کردن کد تخفیف
export async function PATCH(request) {
  try {
    const admin = await getAdmin();

    if (!admin) return errorResponse("دسترسی غیرمجاز است.", 403);

    let body;

    try {
      body = await request.json();
    } catch {
      return errorResponse("اطلاعات ارسال‌شده معتبر نیست.");
    }

    if (
      !body?.id ||
      !mongoose.Types.ObjectId.isValid(body.id) ||
      typeof body.isActive !== "boolean"
    ) {
      return errorResponse("اطلاعات وضعیت معتبر نیست.");
    }

    const now = new Date();

    const existingCoupon = await Coupon.findById(body.id)
      .select("_id expiresAt")
      .lean();

    if (!existingCoupon) {
      return errorResponse("کد تخفیف پیدا نشد.", 404);
    }

    if (
      body.isActive &&
      existingCoupon.expiresAt &&
      new Date(existingCoupon.expiresAt).getTime() <= now.getTime()
    ) {
      return errorResponse("این کد تخفیف منقضی شده و قابل فعال‌سازی نیست.");
    }

    const coupon = await Coupon.findByIdAndUpdate(
      body.id,
      { $set: { isActive: body.isActive } },
      { new: true, runValidators: true }
    )
      .populate("assignedUser", "storeName phone")
      .lean();

    if (!coupon) return errorResponse("کد تخفیف پیدا نشد.", 404);

    return NextResponse.json({
      success: true,
      message: "وضعیت کد تخفیف تغییر کرد.",
      coupon,
      serverNow: now.toISOString(),
    });
  } catch (error) {
    console.error("Admin coupons PATCH error:", error);
    return errorResponse("خطا در تغییر وضعیت کد تخفیف.", 500);
  }
}

// حذف کد تخفیف
export async function DELETE(request) {
  try {
    const admin = await getAdmin();

    if (!admin) return errorResponse("دسترسی غیرمجاز است.", 403);

    let body;

    try {
      body = await request.json();
    } catch {
      return errorResponse("اطلاعات ارسال‌شده معتبر نیست.");
    }

    if (!body?.id || !mongoose.Types.ObjectId.isValid(body.id)) {
      return errorResponse("شناسه کد تخفیف معتبر نیست.");
    }

    const deletedCoupon = await Coupon.findByIdAndDelete(body.id);

    if (!deletedCoupon) {
      return errorResponse("کد تخفیف پیدا نشد.", 404);
    }

    return NextResponse.json({
      success: true,
      message: "کد تخفیف با موفقیت حذف شد.",
    });
  } catch (error) {
    console.error("Delete coupon error:", error);
    return errorResponse("حذف کد تخفیف ناموفق بود.", 500);
  }
}
