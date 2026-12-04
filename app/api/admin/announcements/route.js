
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Announcement from "@/models/Announcement";

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("khone-token")?.value;

  if (!token) return null;

  let payload;

  try {
    payload = await verifyToken(token);
  } catch {
    return null;
  }

  if (!mongoose.Types.ObjectId.isValid(payload?.userId)) {
    return null;
  }

  await connectDB();

  const user = await User.findById(payload.userId)
    .select("_id role status")
    .lean();

  if (!user || user.role !== "admin" || user.status !== "active") {
    return null;
  }

  return user;
}

function errorResponse(message, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

// دریافت همه اطلاعیه‌ها برای ادمین
export async function GET() {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return errorResponse("دسترسی غیرمجاز است.", 401);
    }

    const announcements = await Announcement.find({})
      .sort({ sortOrder: 1, createdAt: -1 })
      .select("title text image isActive sortOrder createdAt updatedAt")
      .lean();

    return NextResponse.json({
      success: true,
      announcements: announcements.map((item) => ({
        ...item,
        _id: item._id.toString(),
      })),
    });
  } catch (error) {
    console.error("Admin announcements GET:", error);

    return errorResponse("دریافت اطلاعیه‌ها با خطا مواجه شد.", 500);
  }
}

// ایجاد اطلاعیه
export async function POST(request) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return errorResponse("دسترسی غیرمجاز است.", 401);
    }

    const body = await request.json();

    const title = String(body.title || "").trim();
    const text = String(body.text || "").trim();
    const image = String(body.image || "").trim();
    const sortOrder = Number(body.sortOrder ?? 0);

    if (!title || title.length > 100) {
      return errorResponse("عنوان الزامی است و باید حداکثر ۱۰۰ کاراکتر باشد.");
    }

    if (!text || text.length > 1000) {
      return errorResponse("متن الزامی است و باید حداکثر ۱۰۰۰ کاراکتر باشد.");
    }

    if (!Number.isSafeInteger(sortOrder)) {
      return errorResponse("ترتیب نمایش معتبر نیست.");
    }

    const announcement = await Announcement.create({
      title,
      text,
      image,
      sortOrder,
      isActive: body.isActive !== false,
    });

    return NextResponse.json({
      success: true,
      message: "اطلاعیه با موفقیت ایجاد شد.",
      announcement: {
        ...announcement.toObject(),
        _id: announcement._id.toString(),
      },
    });
  } catch (error) {
    console.error("Admin announcements POST:", error);

    return errorResponse("ایجاد اطلاعیه با خطا مواجه شد.", 500);
  }
}

// ویرایش اطلاعیه
export async function PATCH(request) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return errorResponse("دسترسی غیرمجاز است.", 401);
    }

    const body = await request.json();
    const { id } = body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("شناسه اطلاعیه معتبر نیست.");
    }

    const update = {};

    if (body.title !== undefined) {
      const title = String(body.title).trim();

      if (!title || title.length > 100) {
        return errorResponse("عنوان الزامی است و حداکثر ۱۰۰ کاراکتر باشد.");
      }

      update.title = title;
    }

    if (body.text !== undefined) {
      const text = String(body.text).trim();

      if (!text || text.length > 1000) {
        return errorResponse("متن الزامی است و حداکثر ۱۰۰۰ کاراکتر باشد.");
      }

      update.text = text;
    }

    if (body.image !== undefined) {
      update.image = String(body.image || "").trim();
    }

    if (body.isActive !== undefined) {
      if (typeof body.isActive !== "boolean") {
        return errorResponse("وضعیت اطلاعیه معتبر نیست.");
      }

      update.isActive = body.isActive;
    }

    if (body.sortOrder !== undefined) {
      const sortOrder = Number(body.sortOrder);

      if (!Number.isSafeInteger(sortOrder)) {
        return errorResponse("ترتیب نمایش معتبر نیست.");
      }

      update.sortOrder = sortOrder;
    }

    if (Object.keys(update).length === 0) {
      return errorResponse("هیچ تغییری ارسال نشده است.");
    }

    const announcement = await Announcement.findByIdAndUpdate(
      id,
      { $set: update },
      { new: true, runValidators: true }
    ).lean();

    if (!announcement) {
      return errorResponse("اطلاعیه پیدا نشد.", 404);
    }

    return NextResponse.json({
      success: true,
      message: "اطلاعیه ویرایش شد.",
      announcement: {
        ...announcement,
        _id: announcement._id.toString(),
      },
    });
  } catch (error) {
    console.error("Admin announcements PATCH:", error);

    return errorResponse("ویرایش اطلاعیه با خطا مواجه شد.", 500);
  }
}

// حذف اطلاعیه
export async function DELETE(request) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return errorResponse("دسترسی غیرمجاز است.", 401);
    }

    const body = await request.json();

    if (!mongoose.Types.ObjectId.isValid(body.id)) {
      return errorResponse("شناسه اطلاعیه معتبر نیست.");
    }

    const announcement = await Announcement.findByIdAndDelete(body.id);

    if (!announcement) {
      return errorResponse("اطلاعیه پیدا نشد.", 404);
    }

    return NextResponse.json({
      success: true,
      message: "اطلاعیه حذف شد.",
    });
  } catch (error) {
    console.error("Admin announcements DELETE:", error);

    return errorResponse("حذف اطلاعیه با خطا مواجه شد.", 500);
  }
}
