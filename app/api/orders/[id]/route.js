
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Order from "@/models/Order";

export async function GET(request, { params }) {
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

    if (!mongoose.Types.ObjectId.isValid(payload.userId)) {
      return NextResponse.json(
        { success: false, message: "حساب کاربری معتبر نیست." },
        { status: 401 }
      );
    }

    const user = await User.findById(payload.userId);

    if (!user || user.status !== "active") {
      return NextResponse.json(
        { success: false, message: "حساب کاربری معتبر نیست." },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "شناسه سفارش معتبر نیست." },
        { status: 400 }
      );
    }

    const order = await Order.findOne({
      _id: id,
      userId: user._id,
    })
      .select("-idempotencyKey -requestHash -__v")
      .lean();

    if (!order) {
      return NextResponse.json(
        { success: false, message: "سفارش پیدا نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      order,
    });
  } catch (error) {
    console.error("Get order details error:", error);

    return NextResponse.json(
      { success: false, message: "خطا در دریافت جزئیات سفارش." },
      { status: 500 }
    );
  }
}
