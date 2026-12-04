
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";

export async function GET(request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("khone-token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز است." },
        { status: 401 }
      );
    }

    const payload = await verifyToken(token);

    if (!payload?.userId) {
      return NextResponse.json(
        { message: "توکن نامعتبر است." },
        { status: 401 }
      );
    }

    await connectDB();

    const admin = await User.findById(payload.userId)
      .select("_id role status")
      .lean();

    if (!admin || admin.role !== "admin" || admin.status !== "active") {
      return NextResponse.json(
        { message: "دسترسی ادمین لازم است." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim();

    if (q.length < 2) {
      return NextResponse.json({ customers: [] });
    }

    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const customers = await User.find({
      role: "customer",
      status: "active",
      $or: [
        { storeName: { $regex: escaped, $options: "i" } },
        { phone: { $regex: escaped, $options: "i" } },
      ],
    })
      .select("_id storeName phone")
      .sort({ storeName: 1 })
      .limit(15)
      .lean();

    return NextResponse.json({
      customers: customers.map((customer) => ({
        _id: customer._id.toString(),
        storeName: customer.storeName,
        phone: customer.phone,
      })),
    });
  } catch (error) {
    console.error("Admin coupon customers error:", error);

    return NextResponse.json(
      { message: "خطا در جست‌وجوی مشتریان." },
      { status: 500 }
    );
  }
}
