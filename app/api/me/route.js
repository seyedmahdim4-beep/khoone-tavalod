
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import { verifyToken } from "@/lib/auth";
import connectDB from "@/lib/db";
import User from "@/models/User";

async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("khone-token")?.value;

  if (!token) return null;

  const payload = await verifyToken(token);

  if (
    !payload?.userId ||
    !mongoose.Types.ObjectId.isValid(payload.userId)
  ) {
    return null;
  }

  await connectDB();

  const user = await User.findById(payload.userId);

  if (!user || user.status !== "active") {
    return null;
  }

  return user;
}

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "ابتدا وارد حساب شوید." },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        _id: user._id.toString(),
        storeName: user.storeName || "",
        phone: user.phone || "",
        province: user.province || "",
        city: user.city || "",
        address: user.address || "",
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
      },
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "لطفاً دوباره وارد حساب شوید.",
      },
      { status: 401 }
    );
  }
}

export async function PATCH(request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "ابتدا وارد حساب شوید." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const storeName = String(body.storeName || "").trim();
    const phone = String(body.phone || "").trim();
    const province = String(body.province || "").trim();
    const city = String(body.city || "").trim();
    const address = String(body.address || "").trim();

    if (
      !storeName ||
      !phone ||
      !province ||
      !city ||
      !address
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "لطفاً تمام اطلاعات را تکمیل کنید.",
        },
        { status: 400 }
      );
    }

    if (storeName.length > 100) {
      return NextResponse.json(
        {
          success: false,
          message: "نام فروشگاه بیش از حد طولانی است.",
        },
        { status: 400 }
      );
    }

    if (!/^09\d{9}$/.test(phone)) {
      return NextResponse.json(
        {
          success: false,
          message: "شماره موبایل معتبر نیست.",
        },
        { status: 400 }
      );
    }

    if (
      province.length > 60 ||
      city.length > 60 ||
      address.length > 1000
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "طول اطلاعات واردشده بیشتر از حد مجاز است.",
        },
        { status: 400 }
      );
    }

    user.storeName = storeName;
    user.phone = phone;
    user.province = province;
    user.city = city;
    user.address = address;

    await user.save();

    return NextResponse.json({
      success: true,
      message: "اطلاعات حساب با موفقیت ویرایش شد.",
      user: {
        _id: user._id.toString(),
        storeName: user.storeName,
        phone: user.phone,
        province: user.province,
        city: user.city,
        address: user.address,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "ذخیره اطلاعات با خطا مواجه شد.",
      },
      { status: 500 }
    );
  }
}
