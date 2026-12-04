
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Product from "@/models/Product";

export async function GET(request, { params }) {
  try {
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "شناسه محصول معتبر نیست." },
        { status: 400 }
      );
    }

    await connectDB();

    const product = await Product.findOne({
      _id: id,
      isActive: true,
    })
      .select("-__v")
      .lean();

    if (!product) {
      return NextResponse.json(
        { success: false, message: "محصول پیدا نشد." },
        { status: 404 }
      );
    }

    const discountPercent = Math.min(
      99,
      Math.max(0, Number(product.discountPercent) || 0)
    );

    const price = Number(product.price);
    const discountedPrice =
      discountPercent > 0
        ? Math.round(price * (1 - discountPercent / 100))
        : price;

    return NextResponse.json({
      success: true,
      product: {
        ...product,
        _id: product._id.toString(),
        price,
        discountPercent,
        discountedPrice,
      },
    });
  } catch (error) {
    console.error("Get product error:", error);

    return NextResponse.json(
      { success: false, message: "خطا در دریافت اطلاعات محصول." },
      { status: 500 }
    );
  }
}
