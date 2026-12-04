
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Order from "@/models/Order";

export async function GET(request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("khone-token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "لطفاً وارد حساب کاربری شوید." },
        { status: 401 }
      );
    }

    const payload = await verifyToken(token);

    if (!payload?.userId) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز است." },
        { status: 401 }
      );
    }

    await connectDB();

    const admin = await User.findById(payload.userId)
      .select("_id role status")
      .lean();

    if (!admin || admin.role !== "admin" || admin.status !== "active") {
      return NextResponse.json(
        { message: "اجازه دسترسی ندارید." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search")?.trim() || "";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = 20;
    const skip = (page - 1) * limit;

    const customerFilter = { role: "customer" };

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");

      customerFilter.$or = [
        { storeName: regex },
        { phone: regex },
        { city: regex },
      ];
    }

    const [customers, total] = await Promise.all([
      User.find(customerFilter)
        .select("_id storeName phone province city address status createdAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      User.countDocuments(customerFilter),
    ]);

    const now = new Date();

    const startOfWeek = new Date(now);
    const day = (now.getDay() + 6) % 7;
    startOfWeek.setDate(now.getDate() - day);
    startOfWeek.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );

    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const customerIds = customers.map((customer) => customer._id);

    let stats = [];

    if (customerIds.length) {
      stats = await Order.aggregate([
        {
          $match: {
            userId: { $in: customerIds },
            status: { $ne: "cancelled" },
            paymentStatus: { $in: ["pending", "paid"] },
          },
        },
        {
          $group: {
            _id: "$userId",

            totalPurchases: {
              $sum: "$totalAmount",
            },

            weeklyPurchases: {
              $sum: {
                $cond: [
                  { $gte: ["$createdAt", startOfWeek] },
                  "$totalAmount",
                  0,
                ],
              },
            },

            monthlyPurchases: {
              $sum: {
                $cond: [
                  { $gte: ["$createdAt", startOfMonth] },
                  "$totalAmount",
                  0,
                ],
              },
            },

            monthlyOrderCount: {
              $sum: {
                $cond: [
                  { $gte: ["$createdAt", startOfMonth] },
                  1,
                  0,
                ],
              },
            },

            yearlyPurchases: {
              $sum: {
                $cond: [
                  { $gte: ["$createdAt", startOfYear] },
                  "$totalAmount",
                  0,
                ],
              },
            },

            totalDebt: {
              $sum: {
                $cond: [
                  { $eq: ["$paymentStatus", "pending"] },
                  "$totalAmount",
                  0,
                ],
              },
            },

            orderCount: { $sum: 1 },

            unpaidOrders: {
              $sum: {
                $cond: [
                  { $eq: ["$paymentStatus", "pending"] },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]);
    }

    const statsMap = new Map(
      stats.map((item) => [String(item._id), item])
    );

    const result = customers.map((customer) => {
      const stat = statsMap.get(String(customer._id));

      return {
        ...customer,
        stats: {
          totalPurchases: stat?.totalPurchases || 0,
          weeklyPurchases: stat?.weeklyPurchases || 0,
          monthlyPurchases: stat?.monthlyPurchases || 0,
          monthlyOrderCount: stat?.monthlyOrderCount || 0,
          yearlyPurchases: stat?.yearlyPurchases || 0,
          totalDebt: stat?.totalDebt || 0,
          orderCount: stat?.orderCount || 0,
          unpaidOrders: stat?.unpaidOrders || 0,
        },
      };
    });

    return NextResponse.json({
      customers: result,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("ADMIN CUSTOMERS GET ERROR:", error);

    return NextResponse.json(
      { message: "خطا در دریافت اطلاعات مشتریان." },
      { status: 500 }
    );
  }
}
