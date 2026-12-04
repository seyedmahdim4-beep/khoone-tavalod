import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Order from "@/models/Order";
import Product from "@/models/Product";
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

const statuses = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

function errorResponse(message, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

export async function GET(request, { params }) {
  try {
    if (!(await getAdmin())) {
      return errorResponse("دسترسی غیرمجاز است.", 403);
    }

    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("شناسه سفارش معتبر نیست.");
    }

    const order = await Order.findById(id)
      .populate("userId", "storeName phone")
      .lean();

    if (!order) {
      return errorResponse("سفارش پیدا نشد.", 404);
    }

    const shippingAddress = order.shippingAddress || {};

    return NextResponse.json({
      success: true,
      order: {
        ...order,
        _id: order._id.toString(),
        userId: order.userId
          ? {
              _id: order.userId._id.toString(),
              storeName:
                shippingAddress.storeName ||
                order.userId.storeName ||
                "",
              phone:
                shippingAddress.phone ||
                order.userId.phone ||
                "",
            }
          : {
              _id: null,
              storeName: shippingAddress.storeName || "",
              phone: shippingAddress.phone || "",
            },
      },
    });
  } catch (error) {
    console.error("Admin get order error:", error);

    return errorResponse("خطا در دریافت سفارش.", 500);
  }
}

export async function PATCH(request, { params }) {
  if (!(await getAdmin())) {
    return errorResponse("دسترسی غیرمجاز است.", 403);
  }

  let session;

  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("شناسه سفارش معتبر نیست.");
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return errorResponse("اطلاعات نامعتبر است.");
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return errorResponse("اطلاعات نامعتبر است.");
    }

    const update = {};

    if (body.status !== undefined) {
      if (!statuses.includes(body.status)) {
        return errorResponse("وضعیت سفارش معتبر نیست.");
      }

      update.status = body.status;
    }

    if (body.paymentStatus !== undefined) {
      if (!["pending", "paid", "failed"].includes(body.paymentStatus)) {
        return errorResponse("وضعیت پرداخت معتبر نیست.");
      }

      update.paymentStatus = body.paymentStatus;
    }

    if (Object.keys(update).length === 0) {
      return errorResponse("تغییری برای ثبت ارسال نشده است.");
    }

    session = await mongoose.startSession();

    let updatedOrder;

    await session.withTransaction(async () => {
      const order = await Order.findById(id).session(session);

      if (!order) {
        throw new Error("ORDER_NOT_FOUND");
      }

      if (order.status === "cancelled") {
        if (
          body.status !== undefined &&
          body.status !== "cancelled"
        ) {
          throw new Error("ORDER_ALREADY_CANCELLED");
        }

        if (
          body.paymentStatus !== undefined &&
          body.paymentStatus !== order.paymentStatus
        ) {
          throw new Error("CANCELLED_ORDER_PAYMENT_LOCKED");
        }
      }

      const shouldRestoreStock =
        body.status === "cancelled" &&
        order.status !== "cancelled";

      if (shouldRestoreStock) {
        const invoice = await Invoice.findOne({
          orderId: order._id,
        }).session(session);

        if (invoice) {
          const invoiceItems = invoice.items || [];
          const orderItems = order.items || [];

          for (const item of invoiceItems) {
            if (!item.productId) continue;

            let quantity = Number(
              item.stockAppliedQuantity || 0
            );

            // سازگاری با فاکتورهای قدیمی فاقد ردیابی موجودی
            if (quantity <= 0) {
              const originalItem = orderItems.find(
                (orderItem) =>
                  orderItem.productId &&
                  orderItem.productId.toString() ===
                    item.productId.toString() &&
                  orderItem.name === item.name &&
                  orderItem.price === item.unitPrice
              );

              if (originalItem) {
                quantity = Number(originalItem.quantity || 0);
              }
            }

            if (
              !Number.isSafeInteger(quantity) ||
              quantity < 0
            ) {
              throw new Error("INVALID_STOCK_QUANTITY");
            }

            if (quantity > 0) {
              const result = await Product.updateOne(
                { _id: item.productId },
                {
                  $inc: {
                    stock: quantity,
                  },
                },
                { session }
              );

              if (result.matchedCount !== 1) {
                throw new Error("PRODUCT_NOT_FOUND");
              }
            }

            item.stockAppliedQuantity = 0;
          }

          await invoice.save({ session });
        } else {
          // سفارش قدیمی بدون فاکتور
          for (const item of orderItems) {
            if (!item.productId) continue;

            const quantity = Number(item.quantity || 0);

            if (
              !Number.isSafeInteger(quantity) ||
              quantity <= 0
            ) {
              throw new Error("INVALID_STOCK_QUANTITY");
            }

            const result = await Product.updateOne(
              { _id: item.productId },
              {
                $inc: {
                  stock: quantity,
                },
              },
              { session }
            );

            if (result.matchedCount !== 1) {
              throw new Error("PRODUCT_NOT_FOUND");
            }
          }
        }
      }

      const updateResult = await Order.updateOne(
        { _id: id },
        { $set: update },
        { session, runValidators: true }
      );

      if (updateResult.matchedCount !== 1) {
        throw new Error("ORDER_NOT_FOUND");
      }

      updatedOrder = await Order.findById(id)
        .session(session)
        .lean();
    });

    return NextResponse.json({
      success: true,
      message:
        updatedOrder.status === "cancelled"
          ? "سفارش لغو شد و موجودی محصولات به انبار برگشت."
          : "سفارش با موفقیت بروزرسانی شد.",
      order: {
        ...updatedOrder,
        _id: updatedOrder._id.toString(),
      },
    });
  } catch (error) {
    console.error("Admin update order error:", error);

    if (error.message === "ORDER_NOT_FOUND") {
      return errorResponse("سفارش پیدا نشد.", 404);
    }

    if (error.message === "ORDER_ALREADY_CANCELLED") {
      return errorResponse(
        "سفارش لغوشده قابل فعال‌سازی مجدد نیست."
      );
    }

    if (error.message === "CANCELLED_ORDER_PAYMENT_LOCKED") {
      return errorResponse(
        "وضعیت پرداخت سفارش لغوشده قابل تغییر نیست."
      );
    }

    if (error.message === "PRODUCT_NOT_FOUND") {
      return errorResponse(
        "یکی از محصولات سفارش پیدا نشد؛ تغییری ثبت نشد.",
        409
      );
    }

    if (error.message === "INVALID_STOCK_QUANTITY") {
      return errorResponse(
        "تعداد موجودی یکی از اقلام معتبر نیست؛ تغییری ثبت نشد.",
        409
      );
    }

    return errorResponse("بروزرسانی سفارش ناموفق بود.", 500);
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}