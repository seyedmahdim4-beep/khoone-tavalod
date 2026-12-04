
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("khone-token")?.value;

    if (!token) {
      return NextResponse.json({
        success: true,
        isLoggedIn: false,
      });
    }

    let payload;

    try {
      payload = await verifyToken(token);
    } catch {
      return NextResponse.json({
        success: true,
        isLoggedIn: false,
      });
    }

    await connectDB();

    const user = await User.findById(payload.userId)
      .select("_id status role storeName phone province city address")
      .lean();

    if (!user || user.status !== "active") {
      return NextResponse.json({
        success: true,
        isLoggedIn: false,
      });
    }

    return NextResponse.json({
      success: true,
      isLoggedIn: true,
      user: {
        id: user._id.toString(),
        role: user.role,
        storeName: user.storeName,
        phone: user.phone,
        province: user.province,
        city: user.city,
        address: user.address,
      },
    });
  } catch (error) {
    console.error("Check login error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "بررسی وضعیت ورود ناموفق بود.",
      },
      { status: 500 }
    );
  }
}
