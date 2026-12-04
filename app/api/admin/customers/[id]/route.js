
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Order from "@/models/Order";

async function checkAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("khone-token")?.value;

  if (!token) {
    return {
      error: "لطفاً وارد حساب کاربری شوید.",
      status: 401,
    };
  }

  let payload;

  try {
    payload = await verifyToken(token);
  } catch {
    return {
      error: "نشست شما معتبر نیست. دوباره وارد شوید.",
      status: 401,
    };
  }

  if (
    !payload?.userId ||
    !mongoose.Types.ObjectId.isValid(payload.userId)
  ) {
    return {
      error: "دسترسی غیرمجاز است.",
      status: 401,
    };
  }

  await connectDB();

  const admin = await User.findById(payload.userId)
    .select("_id role status")
    .lean();

  if (
    !admin ||
    admin.role !== "admin" ||
    admin.status !== "active"
  ) {
    return {
      error: "اجازه دسترسی ندارید.",
      status: 403,
    };
  }

  return { admin };
}

async function getCustomerId(params) {
  const { id } = await params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return null;
  }

  return id;
}

export async function GET(request, { params }) {
  try {
    const auth = await checkAdmin();

    if (auth.error) {
      return NextResponse.json(
        { message: auth.error },
        { status: auth.status }
      );
    }

    const id = await getCustomerId(params);

    if (!id) {
      return NextResponse.json(
        { message: "شناسه مشتری معتبر نیست." },
        { status: 400 }
      );
    }

    const customer = await User.findOne({
      _id: id,
      role: "customer",
    })
      .select(
        "_id storeName phone province city address status createdAt"
      )
      .lean();

    if (!customer) {
      return NextResponse.json(
        { message: "مشتری پیدا نشد." },
        { status: 404 }
      );
    }

    const orders = await Order.find({
      userId: customer._id,
    })
      .select(
        "_id orderNumber items subtotalAmount totalAmount paymentMethod paymentStatus status createdAt shippingAddress"
      )
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      customer,
      orders,
    });
  } catch (error) {
    console.error("ADMIN CUSTOMER DETAILS ERROR:", error);

    return NextResponse.json(
      { message: "خطا در دریافت اطلاعات مشتری." },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const auth = await checkAdmin();

    if (auth.error) {
      return NextResponse.json(
        { message: auth.error },
        { status: auth.status }
      );
    }

    const id = await getCustomerId(params);

    if (!id) {
      return NextResponse.json(
        { message: "شناسه مشتری معتبر نیست." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const status = body.status;

    if (!["active", "blocked"].includes(status)) {
      return NextResponse.json(
        { message: "وضعیت ارسالی معتبر نیست." },
        { status: 400 }
      );
    }

    const customer = await User.findOneAndUpdate(
      {
        _id: id,
        role: "customer",
      },
      {
        $set: { status },
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("_id storeName phone status");

    if (!customer) {
      return NextResponse.json(
        { message: "مشتری پیدا نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message:
        status === "blocked"
          ? "حساب مشتری مسدود شد."
          : "حساب مشتری دوباره فعال شد.",
      customer,
    });
  } catch (error) {
    console.error("ADMIN CUSTOMER STATUS ERROR:", error);

    return NextResponse.json(
      { message: "تغییر وضعیت مشتری ناموفق بود." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const auth = await checkAdmin();

    if (auth.error) {
      return NextResponse.json(
        { message: auth.error },
        { status: auth.status }
      );
    }

    const id = await getCustomerId(params);

    if (!id) {
      return NextResponse.json(
        { message: "شناسه مشتری معتبر نیست." },
        { status: 400 }
      );
    }

    const customer = await User.findOneAndDelete({
      _id: id,
      role: "customer",
    });

    if (!customer) {
      return NextResponse.json(
        { message: "مشتری پیدا نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "حساب مشتری حذف شد.",
    });
  } catch (error) {
    console.error("ADMIN CUSTOMER DELETE ERROR:", error);

    return NextResponse.json(
      { message: "حذف مشتری ناموفق بود.",
      },
      { status: 500 }
    );
  }
}
