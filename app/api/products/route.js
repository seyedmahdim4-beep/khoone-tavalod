
import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Product from "@/models/Product";

export async function GET() {
  try {
    await connectDB();

    const products = await Product.find({
      isActive: true,
    })
      .sort({ createdAt: -1 })
      .select(
        "name description price discountPercent stock image emoji category popular createdAt"
      )
      .lean();

    const formattedProducts = products.map((product) => ({
      ...product,
      _id: product._id.toString(),
      discountPercent: Math.min(
        99,
        Math.max(0, Number(product.discountPercent) || 0)
      ),
      price: Number(product.price) || 0,
    }));

    return NextResponse.json({
      success: true,
      products: formattedProducts,
    });
  } catch (error) {
    console.error("Get products error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "خطا در دریافت محصولات",
      },
      { status: 500 }
    );
  }
}
