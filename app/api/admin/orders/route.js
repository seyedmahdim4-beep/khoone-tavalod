import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import { randomUUID } from "crypto";

import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Product from "@/models/Product";
import Order from "@/models/Order";
import Invoice from "@/models/Invoice";

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("khone-token")?.value;

  if (!token) return null;

  try {
    const payload = await verifyToken(token);

    if (
      !payload?.userId ||
      !mongoose.Types.ObjectId.isValid(payload.userId)
    ) {
      return null;
    }

    await connectDB();

    const user = await User.findById(payload.userId)
      .select("_id role status")
      .lean();

    if (!user || user.status !== "active" || user.role !== "admin") {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

function getJalaliDate(date) {
  const formatter = new Intl.DateTimeFormat("en-US-u-ca-persian", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    timeZone: "Asia/Tehran",
  });

  const parts = formatter.formatToParts(date);

  return {
    year: Number(parts.find((p) => p.type === "year").value),
    month: Number(parts.find((p) => p.type === "month").value),
    day: Number(parts.find((p) => p.type === "day").value),
  };
}

function jalaliToGregorian(jy, jm, jd) {
  jy += 1595;

  let days =
    -355668 +
    365 * jy +
    Math.floor(jy / 33) * 8 +
    Math.floor(((jy % 33) + 3) / 4) +
    jd;

  if (jm < 7) {
    days += (jm - 1) * 31;
  } else {
    days += 186 + (jm - 7) * 30;
  }

  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;

  if (days > 36524) {
    days--;
    gy += 100 * Math.floor(days / 36524);
    days %= 36524;

    if (days >= 365) days++;
  }

  gy += 4 * Math.floor(days / 1461);
  days %= 1461;

  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }

  let gd = days + 1;

  const leap =
    gy % 4 === 0 &&
    (gy % 100 !== 0 || gy % 400 === 0);

  const monthDays = [
    0, 31, leap ? 29 : 28, 31, 30, 31, 30,
    31, 31, 30, 31, 30, 31,
  ];

  let gm = 1;

  while (gm <= 12 && gd > monthDays[gm]) {
    gd -= monthDays[gm];
    gm++;
  }

  return new Date(
    Date.UTC(gy, gm - 1, gd) - 210 * 60 * 1000
  );
}

function getPeriodFilter(period) {
  const now = new Date();
  let startDate = null;

  if (period === "week") {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (period === "month") {
    const { year, month } = getJalaliDate(now);
    startDate = jalaliToGregorian(year, month, 1);
  } else if (period === "year") {
    const { year } = getJalaliDate(now);
    startDate = jalaliToGregorian(year, 1, 1);
  }

  if (!startDate) return {};

  return {
    createdAt: {
      $gte: startDate,
      $lte: now,
    },
  };
}

export async function GET(request) {
  try {
    await connectDB();

    if (!(await getAdmin())) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز است." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);

    const page = Math.max(1, Number(searchParams.get("page")) || 1);

    const limit = Math.min(
      100,
      Math.max(1, Number(searchParams.get("limit")) || 20)
    );

    const status = searchParams.get("status");
    const paymentStatus = searchParams.get("paymentStatus");
    const search = searchParams.get("search")?.trim();

    const requestedPeriod = searchParams.get("period");
    const validPeriods = ["week", "month", "year", "all"];

    const period = validPeriods.includes(requestedPeriod)
      ? requestedPeriod
      : "all";

    const filter = {};

    const validStatuses = [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
    ];

    if (status && validStatuses.includes(status)) {
      filter.status = status;
    }

    if (
      paymentStatus &&
      ["pending", "paid", "failed"].includes(paymentStatus)
    ) {
      filter.paymentStatus = paymentStatus;
    }

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escapedSearch, "i");

      const matchingUsers = await User.find({ storeName: regex })
        .select("_id")
        .lean();

      const userIds = matchingUsers.map((user) => user._id);

      filter.$or = [
        { orderNumber: regex },
        { userId: { $in: userIds } },
        { "shippingAddress.storeName": regex },
        { "shippingAddress.phone": regex },
      ];
    }

    const periodFilter = getPeriodFilter(period);
    const periodCount = await Order.countDocuments(periodFilter);
    const total = await Order.countDocuments(filter);

    const orders = await Order.find(filter)
      .populate("userId", "storeName phone")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const formattedOrders = orders.map((order) => {
      const customer = order.userId;
      const shippingAddress = order.shippingAddress || {};

      return {
        ...order,
        _id: order._id.toString(),
        userId: {
          _id: customer?._id?.toString() || null,
          storeName:
            shippingAddress.storeName ||
            customer?.storeName ||
            "بدون نام",
          phone: shippingAddress.phone || customer?.phone || "",
          province: shippingAddress.province || "",
          city: shippingAddress.city || "",
          address: shippingAddress.address || "",
        },
      };
    });

    return NextResponse.json({
      success: true,
      orders: formattedOrders,
      period,
      periodCount,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin orders list error:", error);

    return NextResponse.json(
      { success: false, message: "خطا در دریافت لیست سفارش‌ها." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const admin = await getAdmin();

  if (!admin) {
    return NextResponse.json(
      { success: false, message: "دسترسی غیرمجاز است." },
      { status: 403 }
    );
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "اطلاعات ارسال‌شده معتبر نیست." },
      { status: 400 }
    );
  }

  const storeName = String(body?.customerName || "").trim();
  const phone = String(body?.phone || "").trim();
  const province = String(body?.province || "").trim();
  const city = String(body?.city || "").trim();
  const address = String(body?.address || "").trim();
  const paymentStatus = body?.paymentStatus || "pending";
  const requestedItems = body?.items;

  if (
    !storeName ||
    !phone ||
    !province ||
    !city ||
    !address ||
    !Array.isArray(requestedItems) ||
    requestedItems.length === 0
  ) {
    return NextResponse.json(
      { success: false, message: "مشخصات مشتری و اقلام سفارش الزامی است." },
      { status: 400 }
    );
  }

  if (!["pending", "paid", "failed"].includes(paymentStatus)) {
    return NextResponse.json(
      { success: false, message: "وضعیت پرداخت معتبر نیست." },
      { status: 400 }
    );
  }

  const quantities = new Map();

  for (const item of requestedItems) {
    const productId = String(item?.productId || "");
    const quantity = Number(item?.quantity);

    if (
      !mongoose.Types.ObjectId.isValid(productId) ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1
    ) {
      return NextResponse.json(
        { success: false, message: "یکی از اقلام سفارش معتبر نیست." },
        { status: 400 }
      );
    }

    const totalQuantity = (quantities.get(productId) || 0) + quantity;

    if (!Number.isSafeInteger(totalQuantity)) {
      return NextResponse.json(
        { success: false, message: "تعداد یکی از محصولات معتبر نیست." },
        { status: 400 }
      );
    }

    quantities.set(productId, totalQuantity);
  }

  await connectDB();

  const session = await mongoose.startSession();

  try {
    let createdOrder = null;

    await session.withTransaction(async () => {
      const orderItems = [];
      let subtotalAmount = 0;

      for (const [productId, quantity] of quantities) {
        const product = await Product.findOneAndUpdate(
          {
            _id: productId,
            isActive: true,
            stock: { $gte: quantity },
          },
          {
            $inc: { stock: -quantity },
          },
          {
            returnDocument: "before",
            session,
          }
        );

        if (!product) {
          const exists = await Product.exists({
            _id: productId,
            isActive: true,
          }).session(session);

          if (!exists) {
            throw new Error("PRODUCT_NOT_FOUND");
          }

          throw new Error("INSUFFICIENT_STOCK");
        }

        const discountPercent = Math.min(
          99,
          Math.max(0, Number(product.discountPercent) || 0)
        );

        const price = Math.round(
          Number(product.price) * (1 - discountPercent / 100)
        );

        const costPrice =
          product.costPrice == null
            ? null
            : Number(product.costPrice);

        if (
          !Number.isSafeInteger(price) ||
          price < 0 ||
          (costPrice !== null &&
            (!Number.isSafeInteger(costPrice) || costPrice < 0))
        ) {
          throw new Error("INVALID_PRODUCT_PRICE");
        }

        const itemTotal = price * quantity;

        if (!Number.isSafeInteger(itemTotal)) {
          throw new Error("INVALID_TOTAL");
        }

        subtotalAmount += itemTotal;

        if (!Number.isSafeInteger(subtotalAmount)) {
          throw new Error("INVALID_TOTAL");
        }

        orderItems.push({
          productId: product._id,
          name: product.name,
          image: product.image || "",
          price,
          costPrice,
          quantity,
        });
      }

      const uniqueCode = `${Date.now()}-${randomUUID()
        .replace(/-/g, "")
        .slice(0, 8)
        .toUpperCase()}`;

      const orderNumber = `PH-${uniqueCode}`;
      const invoiceNumber = `INV-${uniqueCode}`;

      const [order] = await Order.create(
        [
          {
            orderNumber,
            userId: null,
            orderSource: "phone",
            idempotencyKey: randomUUID(),
            items: orderItems,
            subtotalAmount,
            coupon: {
              couponId: null,
              code: null,
              discountAmount: 0,
            },
            totalAmount: subtotalAmount,
            shippingAddress: {
              storeName,
              phone,
              province,
              city,
              address,
            },
            paymentMethod: "manual",
            paymentStatus,
            status: "confirmed",
          },
        ],
        { session }
      );

      const [invoice] = await Invoice.create(
        [
          {
            invoiceNumber,
            orderId: order._id,
            orderNumber,
            customerName: storeName,
            customerPhone: phone,
            province,
            city,
            address,
            items: orderItems.map((item) => ({
              name: item.name,
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.price,
              stockAppliedQuantity: item.quantity,
            })),
            subtotalAmount,
            discountAmount: 0,
            shippingAmount: 0,
            previousDebtAmount: 0,
            totalAmount: subtotalAmount,
          },
        ],
        { session }
      );

      createdOrder = {
        order,
        invoiceId: invoice._id,
      };
    });

    return NextResponse.json(
      {
        success: true,
        message: "سفارش تلفنی با موفقیت ثبت شد.",
        orderId: createdOrder.order._id.toString(),
        invoiceId: createdOrder.invoiceId.toString(),
      },
      { status: 201 }
    );
  } catch (error) {
    if (error.message === "PRODUCT_NOT_FOUND") {
      return NextResponse.json(
        { success: false, message: "یکی از محصولات فعال و قابل سفارش نیست." },
        { status: 404 }
      );
    }

    if (error.message === "INSUFFICIENT_STOCK") {
      return NextResponse.json(
        { success: false, message: "موجودی یکی از محصولات کافی نیست." },
        { status: 400 }
      );
    }

    if (
      error.message === "INVALID_PRODUCT_PRICE" ||
      error.message === "INVALID_TOTAL"
    ) {
      return NextResponse.json(
        { success: false, message: "قیمت یکی از محصولات معتبر نیست." },
        { status: 400 }
      );
    }

    console.error("Admin phone order create error:", error);

    return NextResponse.json(
      { success: false, message: "ثبت سفارش تلفنی ناموفق بود." },
      { status: 500 }
    );
  } finally {
    await session.endSession();
  }
}