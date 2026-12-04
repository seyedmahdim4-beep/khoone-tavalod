import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Product from "@/models/Product";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("khone-token")?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز است." },
        { status: 403 }
      );
    }

    const payload = await verifyToken(token);

    if (!payload?.userId || !mongoose.Types.ObjectId.isValid(payload.userId)) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز است." },
        { status: 403 }
      );
    }

    await connectDB();

    const admin = await User.findById(payload.userId)
      .select("_id role status")
      .lean();

    if (!admin || admin.status !== "active" || admin.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز است." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const id = searchParams.get("id")?.trim() || "";

    let query = { isActive: true };

    // برای بازیابی محصول انتخاب‌شده هنگام ویرایش فاکتور
    if (id && mongoose.Types.ObjectId.isValid(id)) {
      query = { _id: id };
    } else if (q.length >= 2) {
      const regex = new RegExp(escapeRegex(q), "i");
      query.$or = [{ name: regex }, { sku: regex }];
    } else {
      return NextResponse.json({ success: true, products: [] });
    }

    const products = await Product.find(query)
      .select("name sku stock costPrice")
      .sort({ name: 1 })
      .limit(20)
      .lean();

    return NextResponse.json({
      success: true,
      products: products.map((product) => ({
        ...product,
        _id: String(product._id),
      })),
    });
  } catch (error) {
    console.error("Product search error:", error);
    return NextResponse.json(
      { success: false, message: "جست‌وجوی محصولات ناموفق بود." },
      { status: 500 }
    );
  }
}