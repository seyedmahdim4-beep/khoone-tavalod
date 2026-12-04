import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { cookies } from "next/headers";

import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Order from "@/models/Order";
import Invoice from "@/models/Invoice";

export async function GET(request, { params }) {
  try {
    await connectDB();

    const cookieStore = await cookies();
    const token = cookieStore.get("khone-token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز" },
        { status: 401 }
      );
    }

    const payload = await verifyToken(token);

    const admin = await User.findById(payload.userId)
      .select("_id role status")
      .lean();

    if (!admin || admin.role !== "admin" || admin.status !== "active") {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "شناسه مشتری معتبر نیست" },
        { status: 400 }
      );
    }

    const customer = await User.findById(id)
      .select("_id storeName phone")
      .lean();

    if (!customer) {
      return NextResponse.json(
        { message: "مشتری پیدا نشد" },
        { status: 404 }
      );
    }

    const orders = await Order.find({ userId: customer._id })
      .select("_id orderNumber")
      .lean();

    const orderIds = orders.map((order) => order._id);

    if (!orderIds.length) {
      return NextResponse.json({ invoices: [] });
    }

    const orderMap = new Map(
      orders.map((order) => [
        order._id.toString(),
        order.orderNumber,
      ])
    );

    const invoices = await Invoice.find({
      orderId: { $in: orderIds },
    })
      .sort({ invoiceDate: -1, createdAt: -1 })
      .lean();

    const result = invoices.map((invoice) => ({
      ...invoice,
      orderNumber:
        orderMap.get(invoice.orderId.toString()) || "",
    }));

    return NextResponse.json({ invoices: result });
  } catch (error) {
    console.error("Customer invoices error:", error);

    return NextResponse.json(
      { message: "خطا در دریافت تاریخچه فاکتورها" },
      { status: 500 }
    );
  }
}