
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import { randomUUID, createHash } from "crypto";

import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";

import User from "@/models/User";
import Order from "@/models/Order";
import Product from "@/models/Product";
import Coupon from "@/models/Coupon";
import Invoice from "@/models/Invoice";

function normalizeProvince(value) {
  return String(value || "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .trim()
    .replace(/\s+/g, " ");
}

export async function GET() {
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

    if (
      !payload?.userId ||
      !mongoose.Types.ObjectId.isValid(payload.userId)
    ) {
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

    const orders = await Order.find({ userId: user._id })
      .sort({ createdAt: -1 })
      .select(
        "orderNumber items subtotalAmount coupon totalAmount paymentMethod paymentStatus status createdAt shippingAddress"
      )
      .lean();

    return NextResponse.json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error("Get orders error:", error);

    return NextResponse.json(
      { success: false, message: "خطا در دریافت سفارش‌ها." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  let session;
  let idempotencyKey = null;
  let requestHash = null;
  let userId = null;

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
        {
          success: false,
          message: "نشست کاربری معتبر نیست. دوباره وارد شوید.",
        },
        { status: 401 }
      );
    }

    if (
      !payload?.userId ||
      !mongoose.Types.ObjectId.isValid(payload.userId)
    ) {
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

    userId = user._id;

    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "اطلاعات سفارش معتبر نیست." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: "اطلاعات سفارش معتبر نیست." },
        { status: 400 }
      );
    }

    const {
      items,
      paymentMethod,
      address,
      idempotencyKey: requestKey,
    } = body;

    const couponCode =
      typeof body.couponCode === "string"
        ? body.couponCode.trim().toUpperCase()
        : "";

    if (
      typeof requestKey !== "string" ||
      !/^[0-9a-f-]{36}$/i.test(requestKey)
    ) {
      return NextResponse.json(
        { success: false, message: "شناسه درخواست معتبر نیست." },
        { status: 400 }
      );
    }

    idempotencyKey = requestKey;

    if (!["online", "onsite"].includes(paymentMethod)) {
      return NextResponse.json(
        { success: false, message: "روش پرداخت معتبر نیست." },
        { status: 400 }
      );
    }

    if (
      !address ||
      typeof address.province !== "string" ||
      !address.province.trim() ||
      typeof address.city !== "string" ||
      !address.city.trim() ||
      typeof address.fullAddress !== "string" ||
      !address.fullAddress.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "اطلاعات نشانی کامل نیست." },
        { status: 400 }
      );
    }

    const shippingProvince = normalizeProvince(address.province);

    if (
      paymentMethod === "onsite" &&
      shippingProvince !== "گلستان"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "پرداخت حضوری فقط برای استان گلستان امکان‌پذیر است.",
        },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 100
    ) {
      return NextResponse.json(
        { success: false, message: "سبد خرید معتبر نیست." },
        { status: 400 }
      );
    }

    if (couponCode && !/^[A-Z0-9_-]{3,30}$/.test(couponCode)) {
      return NextResponse.json(
        { success: false, message: "فرمت کد تخفیف معتبر نیست." },
        { status: 400 }
      );
    }

    const quantities = new Map();

    for (const item of items) {
      if (
        !item ||
        typeof item.productId !== "string" ||
        !mongoose.Types.ObjectId.isValid(item.productId) ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "اطلاعات یکی از محصولات معتبر نیست.",
          },
          { status: 400 }
        );
      }

      const id = item.productId.toLowerCase();
      const newQuantity = (quantities.get(id) || 0) + item.quantity;

      if (!Number.isSafeInteger(newQuantity) || newQuantity > 10000) {
        return NextResponse.json(
          { success: false, message: "تعداد محصولات معتبر نیست." },
          { status: 400 }
        );
      }

      quantities.set(id, newQuantity);
    }

    const normalizedRequest = {
      items: Array.from(quantities.entries()).sort(([a], [b]) =>
        a.localeCompare(b)
      ),
      paymentMethod,
      couponCode,
      address: {
        province: address.province.trim(),
        city: address.city.trim(),
        fullAddress: address.fullAddress.trim(),
      },
    };

    requestHash = createHash("sha256")
      .update(JSON.stringify(normalizedRequest))
      .digest("hex");

    const existingOrder = await Order.findOne({
      userId: user._id,
      idempotencyKey,
    });

    if (existingOrder) {
      if (existingOrder.requestHash !== requestHash) {
        return NextResponse.json(
          {
            success: false,
            message:
              "اطلاعات این درخواست با سفارش قبلی متفاوت است. لطفاً دوباره اقدام کنید.",
          },
          { status: 409 }
        );
      }

      return NextResponse.json({
        success: true,
        message: "این سفارش قبلاً ثبت شده است.",
        order: {
          id: existingOrder._id,
          orderNumber: existingOrder.orderNumber,
          subtotalAmount: existingOrder.subtotalAmount,
          discountAmount: existingOrder.coupon?.discountAmount || 0,
          couponCode: existingOrder.coupon?.code || null,
          totalAmount: existingOrder.totalAmount,
          status: existingOrder.status,
          paymentStatus: existingOrder.paymentStatus,
        },
      });
    }

    session = await mongoose.startSession();

    let createdOrder;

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
            new: false,
            session,
          }
        );

        if (!product) {
          throw new Error(
            "یکی از محصولات موجود نیست یا موجودی آن برای این سفارش کافی نیست."
          );
        }

        const originalPrice = Number(product.price);

        const discountPercent = Math.min(
          99,
          Math.max(0, Number(product.discountPercent) || 0)
        );

        if (
          !Number.isSafeInteger(originalPrice) ||
          originalPrice < 0
        ) {
          throw new Error("مبلغ محصول معتبر نیست.");
        }

        const discountedPrice = Math.round(
          (originalPrice * (100 - discountPercent)) / 100
        );

        const itemTotal = discountedPrice * quantity;

        if (
          !Number.isSafeInteger(discountedPrice) ||
          !Number.isSafeInteger(itemTotal) ||
          itemTotal < 0 ||
          !Number.isSafeInteger(subtotalAmount + itemTotal)
        ) {
          throw new Error("مبلغ سفارش معتبر نیست.");
        }

        const costPrice =
          product.costPrice !== null &&
          product.costPrice !== undefined &&
          Number.isSafeInteger(Number(product.costPrice)) &&
          Number(product.costPrice) >= 0
            ? Number(product.costPrice)
            : null;

        orderItems.push({
          productId: product._id,
          name: product.name,
          image: product.image || "",
          price: discountedPrice,
          costPrice,
          quantity,
        });

        subtotalAmount += itemTotal;
      }

      let discountAmount = 0;

      const couponSnapshot = {
        couponId: null,
        code: null,
        discountAmount: 0,
      };

      if (couponCode) {
        const serverNow = new Date();

        const coupon = await Coupon.findOne({
          code: couponCode,
          isActive: true,
        }).session(session);

        if (!coupon) {
          throw new Error("کد تخفیف نامعتبر یا غیرفعال است.");
        }

        if (coupon.startAt) {
          const startAt = new Date(coupon.startAt);

          if (
            Number.isNaN(startAt.getTime()) ||
            startAt.getTime() > serverNow.getTime()
          ) {
            throw new Error(
              "زمان استفاده از این کد تخفیف هنوز شروع نشده است."
            );
          }
        }

        if (coupon.expiresAt) {
          const expiresAt = new Date(coupon.expiresAt);

          if (
            Number.isNaN(expiresAt.getTime()) ||
            expiresAt.getTime() <= serverNow.getTime()
          ) {
            throw new Error(
              "مهلت استفاده از این کد تخفیف به پایان رسیده است."
            );
          }
        }

        if (
          coupon.usageLimit != null &&
          coupon.usedCount >= coupon.usageLimit
        ) {
          throw new Error(
            "ظرفیت استفاده از این کد تخفیف تمام شده است."
          );
        }

        if (
          coupon.assignedUser &&
          !coupon.assignedUser.equals(user._id)
        ) {
          throw new Error(
            "این کد تخفیف برای حساب کاربری شما صادر نشده است."
          );
        }

        if (
          !Number.isSafeInteger(coupon.minPurchase) ||
          coupon.minPurchase < 0 ||
          subtotalAmount < coupon.minPurchase
        ) {
          throw new Error(
            `حداقل مبلغ خرید برای این کد تخفیف ${Number(
              coupon.minPurchase || 0
            ).toLocaleString("fa-IR")} تومان است.`
          );
        }

        if (coupon.type === "percentage") {
          if (
            !Number.isSafeInteger(coupon.value) ||
            coupon.value < 1 ||
            coupon.value > 100
          ) {
            throw new Error("مقدار کد تخفیف معتبر نیست.");
          }

          discountAmount = Math.floor(
            (subtotalAmount * coupon.value) / 100
          );

          if (coupon.maxDiscount != null) {
            if (
              !Number.isSafeInteger(coupon.maxDiscount) ||
              coupon.maxDiscount < 0
            ) {
              throw new Error("سقف تخفیف معتبر نیست.");
            }

            discountAmount = Math.min(
              discountAmount,
              coupon.maxDiscount
            );
          }
        } else if (coupon.type === "fixed") {
          if (
            !Number.isSafeInteger(coupon.value) ||
            coupon.value < 0
          ) {
            throw new Error("مقدار کد تخفیف معتبر نیست.");
          }

          discountAmount = coupon.value;
        } else {
          throw new Error("نوع کد تخفیف معتبر نیست.");
        }

        discountAmount = Math.min(discountAmount, subtotalAmount);

        if (
          !Number.isSafeInteger(discountAmount) ||
          discountAmount < 0
        ) {
          throw new Error("مبلغ تخفیف معتبر نیست.");
        }

        const couponFilter = {
          _id: coupon._id,
          isActive: true,
          $and: [
            {
              $or: [
                { startAt: null },
                { startAt: { $exists: false } },
                { startAt: { $lte: serverNow } },
              ],
            },
            {
              $or: [
                { expiresAt: null },
                { expiresAt: { $exists: false } },
                { expiresAt: { $gt: serverNow } },
              ],
            },
            {
              $or: [
                { assignedUser: null },
                { assignedUser: { $exists: false } },
                { assignedUser: user._id },
              ],
            },
          ],
        };

        if (coupon.usageLimit != null) {
          couponFilter.usedCount = {
            $lt: coupon.usageLimit,
          };
        }

        const couponUpdate = await Coupon.updateOne(
          couponFilter,
          {
            $inc: { usedCount: 1 },
          },
          { session }
        );

        if (couponUpdate.modifiedCount !== 1) {
          throw new Error(
            "اعتبار یا ظرفیت استفاده از این کد تخفیف به پایان رسیده است."
          );
        }

        couponSnapshot.couponId = coupon._id;
        couponSnapshot.code = coupon.code;
        couponSnapshot.discountAmount = discountAmount;
      }

      const totalAmount = subtotalAmount - discountAmount;

      const orders = await Order.create(
        [
          {
            orderNumber: `KT-${randomUUID()
              .replace(/-/g, "")
              .slice(0, 12)
              .toUpperCase()}`,
            userId: user._id,
            idempotencyKey,
            requestHash,
            items: orderItems,
            subtotalAmount,
            coupon: couponSnapshot,
            totalAmount,
            shippingAddress: {
              storeName: user.storeName,
              phone: user.phone,
              province: address.province.trim(),
              city: address.city.trim(),
              address: address.fullAddress.trim(),
            },
            paymentMethod,
            paymentStatus: "pending",
            status: "pending",
          },
        ],
        { session }
      );

      createdOrder = orders[0];

      await Invoice.create(
        [
          {
            orderId: createdOrder._id,
            invoiceNumber: `F-${createdOrder.orderNumber}`,
            invoiceDate: createdOrder.createdAt || new Date(),
            title: "فاکتور فروش",

            sellerName: "خونه تولد",
            sellerPhone: "",
            sellerAddress: "",

            customerName: user.storeName || "",
            customerPhone: user.phone || "",
            customerProvince: address.province.trim(),
            customerCity: address.city.trim(),
            customerAddress: address.fullAddress.trim(),

            items: createdOrder.items.map((item) => ({
              name: item.name,
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.price,

              // موجودی این تعداد قبلاً هنگام ثبت سفارش کم شده است.
              stockAppliedQuantity: item.quantity,
            })),

            discountAmount:
              createdOrder.coupon?.discountAmount || 0,
            shippingAmount: 0,
            notes: "",

            subtotalAmount: createdOrder.subtotalAmount,
            totalAmount: createdOrder.totalAmount,
          },
        ],
        { session }
      );
    });

    return NextResponse.json(
      {
        success: true,
        message: "سفارش با موفقیت ثبت شد.",
        order: {
          id: createdOrder._id,
          orderNumber: createdOrder.orderNumber,
          subtotalAmount: createdOrder.subtotalAmount,
          discountAmount: createdOrder.coupon.discountAmount,
          couponCode: createdOrder.coupon.code,
          totalAmount: createdOrder.totalAmount,
          status: createdOrder.status,
          paymentStatus: createdOrder.paymentStatus,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create order error:", error);

    if (error.code === 11000 && idempotencyKey && userId) {
      try {
        const existingOrder = await Order.findOne({
          userId,
          idempotencyKey,
        });

        if (existingOrder) {
          if (existingOrder.requestHash !== requestHash) {
            return NextResponse.json(
              {
                success: false,
                message:
                  "این شناسه قبلاً برای اطلاعات سفارش دیگری استفاده شده است.",
              },
              { status: 409 }
            );
          }

          return NextResponse.json({
            success: true,
            message: "این سفارش قبلاً ثبت شده است.",
            order: {
              id: existingOrder._id,
              orderNumber: existingOrder.orderNumber,
              subtotalAmount: existingOrder.subtotalAmount,
              discountAmount:
                existingOrder.coupon?.discountAmount || 0,
              couponCode: existingOrder.coupon?.code || null,
              totalAmount: existingOrder.totalAmount,
              status: existingOrder.status,
              paymentStatus: existingOrder.paymentStatus,
            },
          });
        }
      } catch (lookupError) {
        console.error("Duplicate order lookup error:", lookupError);
      }
    }

    const isServerError =
      error.name === "MongoServerError" ||
      error.name === "MongoNetworkError" ||
      error.name === "MongoServerSelectionError" ||
      error.name === "MongoTransactionError" ||
      error.name === "MongoTopologyClosedError";

    return NextResponse.json(
      {
        success: false,
        message: error.message || "خطا در ثبت سفارش.",
      },
      { status: isServerError ? 500 : 400 }
    );
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}
