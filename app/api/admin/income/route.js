
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Order from "@/models/Order";
import PurchaseInvoice from "@/models/PurchaseInvoice";

export const dynamic = "force-dynamic";

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function getDateRange(from, to) {
  const filter = {};

  if (from) {
    if (!isValidDate(from)) {
      throw new Error("تاریخ شروع معتبر نیست.");
    }

    filter.$gte = new Date(`${from}T00:00:00.000Z`);
  }

  if (to) {
    if (!isValidDate(to)) {
      throw new Error("تاریخ پایان معتبر نیست.");
    }

    const end = new Date(`${to}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 1);

    filter.$lt = end;
  }

  return Object.keys(filter).length ? filter : undefined;
}

function safeNumber(value) {
  const number = Number(value);

  return Number.isSafeInteger(number) ? number : 0;
}

function isValidCostPrice(value) {
  return (
    value !== null &&
    value !== undefined &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) >= 0
  );
}

function getOrderAmounts(order) {
  const items = Array.isArray(order.items) ? order.items : [];

  const itemSubtotal = items.reduce(
    (sum, item) =>
      sum + safeNumber(item.price) * safeNumber(item.quantity),
    0
  );

  const discount = Math.min(
    Math.max(0, safeNumber(order.coupon?.discountAmount)),
    itemSubtotal
  );

  const costKnown = items.every((item) =>
    isValidCostPrice(item.costPrice)
  );

  const costAmount = items.reduce((sum, item) => {
    if (!isValidCostPrice(item.costPrice)) return sum;

    return sum + Number(item.costPrice) * safeNumber(item.quantity);
  }, 0);

  const netItemRevenue = Math.max(0, itemSubtotal - discount);

  return {
    items,
    itemSubtotal,
    netItemRevenue,
    costKnown,
    costAmount,
    profit: netItemRevenue - costAmount,
  };
}

/**
 * جمع هزینه حمل فاکتورهای خرید در بازه مشخص.
 * خروجی شامل مجموع هزینه و هزینه حمل هر روز است.
 */
async function getPurchaseShipping(from, to) {
  const dateRange = getDateRange(from, to);
  const filter = {};

  if (dateRange) {
    filter.date = dateRange;
  }

  const invoices = await PurchaseInvoice.find(filter)
    .select("date shipping")
    .lean();

  const result = {
    total: 0,
    daily: new Map(),
  };

  for (const invoice of invoices) {
    const shipping = Math.max(0, safeNumber(invoice.shipping));

    if (!shipping) continue;

    result.total += shipping;

    if (!invoice.date) continue;

    const date = new Date(invoice.date);

    if (Number.isNaN(date.getTime())) continue;

    const dayKey = date.toISOString().slice(0, 10);

    result.daily.set(
      dayKey,
      (result.daily.get(dayKey) || 0) + shipping
    );
  }

  return result;
}

async function getComparison(from, to) {
  if (!from || !to) {
    return {
      paidRevenue: 0,
      grossProfit: null,
      costOfGoods: null,
      purchaseShipping: 0,
      paidOrders: 0,
    };
  }

  const start = new Date(`${from}T00:00:00.000Z`);
  const end = new Date(`${to}T00:00:00.000Z`);

  const days =
    Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;

  const previousEnd = new Date(start);
  previousEnd.setUTCDate(previousEnd.getUTCDate() - 1);

  const previousStart = new Date(previousEnd);
  previousStart.setUTCDate(previousStart.getUTCDate() - days + 1);

  const previousFrom = previousStart.toISOString().slice(0, 10);
  const previousTo = previousEnd.toISOString().slice(0, 10);

  const [orders, shipping] = await Promise.all([
    Order.find({
      status: { $ne: "cancelled" },
      createdAt: {
        $gte: previousStart,
        $lt: new Date(start),
      },
    })
      .select("items subtotalAmount coupon totalAmount paymentStatus")
      .lean(),

    getPurchaseShipping(previousFrom, previousTo),
  ]);

  const result = {
    paidRevenue: 0,
    grossProfit: 0,
    costOfGoods: 0,
    purchaseShipping: shipping.total,
    paidOrders: 0,
    unknownProfitOrders: 0,
  };

  for (const order of orders) {
    if (order.paymentStatus !== "paid") continue;

    const amounts = getOrderAmounts(order);

    result.paidRevenue += safeNumber(order.totalAmount);
    result.paidOrders += 1;

    if (amounts.costKnown) {
      result.grossProfit += amounts.profit;
      result.costOfGoods += amounts.costAmount;
    } else {
      result.unknownProfitOrders += 1;
    }
  }

  if (result.unknownProfitOrders > 0) {
    result.grossProfit = null;
    result.costOfGoods = null;
  } else {
    result.grossProfit -= result.purchaseShipping;
  }

  return result;
}

export async function GET(request) {
  try {
    await connectDB();

    const cookieStore = await cookies();
    const token = cookieStore.get("khone-token")?.value;

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message: "ابتدا وارد حساب کاربری شوید.",
        },
        { status: 401 }
      );
    }

    let payload;

    try {
      payload = await verifyToken(token);
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "نشست کاربری معتبر نیست.",
        },
        { status: 401 }
      );
    }

    if (
      !payload?.userId ||
      !mongoose.Types.ObjectId.isValid(payload.userId)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "حساب کاربری معتبر نیست.",
        },
        { status: 401 }
      );
    }

    const admin = await User.findById(payload.userId)
      .select("_id role status")
      .lean();

    if (
      !admin ||
      admin.role !== "admin" ||
      admin.status !== "active"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "دسترسی غیرمجاز است.",
        },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);

    const from = searchParams.get("from") || "";
    const to = searchParams.get("to") || "";

    if (from && to && from > to) {
      return NextResponse.json(
        {
          success: false,
          message: "بازه تاریخ معتبر نیست.",
        },
        { status: 400 }
      );
    }

    const dateRange = getDateRange(from, to);

    const filter = {
      status: { $ne: "cancelled" },
    };

    if (dateRange) {
      filter.createdAt = dateRange;
    }

    const [orders, purchaseShipping] = await Promise.all([
      Order.find(filter)
        .select(
          [
            "orderNumber",
            "userId",
            "items",
            "subtotalAmount",
            "coupon",
            "totalAmount",
            "paymentStatus",
            "status",
            "createdAt",
          ].join(" ")
        )
        .populate("userId", "storeName phone")
        .sort({ createdAt: -1 })
        .lean(),

      getPurchaseShipping(from, to),
    ]);

    const summary = {
      paidRevenue: 0,
      paidOrders: 0,
      pendingClaims: 0,
      pendingOrders: 0,
      failedOrders: 0,
      failedAmount: 0,
      costOfGoods: 0,
      purchaseShipping: purchaseShipping.total,
      grossProfit: 0,
      knownProfitOrders: 0,
      unknownProfitOrders: 0,
      totalItemsSold: 0,
    };

    const dailyMap = new Map();
    const productMap = new Map();
    const transactions = [];

    for (const order of orders) {
      const paymentStatus = order.paymentStatus;
      const isPaid = paymentStatus === "paid";
      const isPending = paymentStatus === "pending";
      const isFailed = paymentStatus === "failed";

      const totalAmount = safeNumber(order.totalAmount);
      const amounts = getOrderAmounts(order);

      const date = new Date(order.createdAt);
      const dayKey = date.toISOString().slice(0, 10);

      if (!dailyMap.has(dayKey)) {
        dailyMap.set(dayKey, {
          date: dayKey,
          revenue: 0,
          profit: 0,
          pending: 0,
          orders: 0,
          costOfGoods: 0,
          purchaseShipping: 0,
          unknownProfitOrders: 0,
        });
      }

      const daily = dailyMap.get(dayKey);
      daily.orders += 1;

      if (isPaid) {
        summary.paidRevenue += totalAmount;
        summary.paidOrders += 1;
        daily.revenue += totalAmount;

        summary.totalItemsSold += amounts.items.reduce(
          (sum, item) => sum + safeNumber(item.quantity),
          0
        );

        if (amounts.costKnown) {
          summary.costOfGoods += amounts.costAmount;
          summary.grossProfit += amounts.profit;
          summary.knownProfitOrders += 1;

          daily.profit += amounts.profit;
          daily.costOfGoods += amounts.costAmount;
        } else {
          summary.unknownProfitOrders += 1;
          daily.unknownProfitOrders += 1;
        }

        for (const item of amounts.items) {
          const productId = String(
            item.productId || item.name || "unknown"
          );

          const quantity = safeNumber(item.quantity);
          const lineRevenue = safeNumber(item.price) * quantity;

          const allocatedDiscount =
            amounts.itemSubtotal > 0
              ? Math.round(
                (Math.min(
                  Math.max(
                    0,
                    safeNumber(order.coupon?.discountAmount)
                  ),
                  amounts.itemSubtotal
                ) *
                  lineRevenue) /
                amounts.itemSubtotal
              )
              : 0;

          const netRevenue = Math.max(
            0,
            lineRevenue - allocatedDiscount
          );

          if (!productMap.has(productId)) {
            productMap.set(productId, {
              productId,
              name: item.name || "محصول بدون نام",
              quantity: 0,
              revenue: 0,
              cost: 0,
              profit: 0,
              costKnown: true,
            });
          }

          const product = productMap.get(productId);

          product.quantity += quantity;
          product.revenue += netRevenue;

          if (!isValidCostPrice(item.costPrice)) {
            product.costKnown = false;
          } else {
            const itemCost = Number(item.costPrice) * quantity;

            product.cost += itemCost;
            product.profit += netRevenue - itemCost;
          }
        }
      } else if (isPending) {
        summary.pendingClaims += totalAmount;
        summary.pendingOrders += 1;
        daily.pending += totalAmount;
      } else if (isFailed) {
        summary.failedAmount += totalAmount;
        summary.failedOrders += 1;
      }

      transactions.push({
        _id: String(order._id),
        orderNumber: order.orderNumber,
        customerName:
          order.userId?.storeName ||
          order.shippingAddress?.storeName ||
          "مشتری",
        customerPhone:
          order.userId?.phone ||
          order.shippingAddress?.phone ||
          "",
        createdAt: order.createdAt,
        totalAmount,
        paymentStatus,
        status: order.status,
        profit:
          isPaid && amounts.costKnown
            ? amounts.profit
            : null,
      });
    }

    // کسر هزینه حمل از سود کل
    if (summary.unknownProfitOrders > 0) {
      summary.grossProfit = null;
      summary.costOfGoods = null;
    } else {
      summary.grossProfit -= summary.purchaseShipping;
    }

    // اعمال هزینه حمل هر فاکتور روی روز ثبت همان فاکتور
    for (const [dayKey, shipping] of purchaseShipping.daily.entries()) {
      if (!dailyMap.has(dayKey)) {
        dailyMap.set(dayKey, {
          date: dayKey,
          revenue: 0,
          profit: 0,
          pending: 0,
          orders: 0,
          costOfGoods: 0,
          purchaseShipping: 0,
          unknownProfitOrders: 0,
        });
      }

      const daily = dailyMap.get(dayKey);

      daily.purchaseShipping += shipping;
      daily.costOfGoods += shipping;
      daily.profit -= shipping;
    }

    const dailyData = Array.from(dailyMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((day) => ({
        ...day,
        profit:
          day.unknownProfitOrders > 0
            ? null
            : day.profit,
      }));

    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10)
      .map((product) => ({
        ...product,
        profit: product.costKnown ? product.profit : null,
      }));

    const comparison = await getComparison(from, to);

    return NextResponse.json({
      success: true,
      summary,
      comparison,
      dailyData,
      topProducts,
      transactions,
      filters: { from, to },
    });
  } catch (error) {
    console.error("Admin income error:", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "خطا در دریافت گزارش مالی.",
      },
      { status: 500 }
    );
  }
}
