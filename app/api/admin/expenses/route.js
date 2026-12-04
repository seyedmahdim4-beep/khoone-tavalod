
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import { verifyToken } from "@/lib/auth";
import connectDB from "@/lib/db";
import User from "@/models/User";
import AdminExpense from "@/models/AdminExpense";
import Order from "@/models/Order";

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("khone-token")?.value;

  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload) return null;

  const userId = payload.userId || payload.id || payload._id;

  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return null;
  }

  await connectDB();

  const user = await User.findById(userId).select("_id role status");

  if (!user || user.role !== "admin" || user.status !== "active") {
    return null;
  }

  return user;
}

export async function GET(request) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز است." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);

    const month = searchParams.get("month");
    const year = searchParams.get("year");
    const category = searchParams.get("category");

    const filter = {};

    if (category && category !== "all") {
      filter.category = category;
    }

    if (month && year) {
      const monthNumber = Number(month);
      const yearNumber = Number(year);

      if (
        !Number.isInteger(monthNumber) ||
        monthNumber < 1 ||
        monthNumber > 12 ||
        !Number.isInteger(yearNumber) ||
        yearNumber < 2000 ||
        yearNumber > 2100
      ) {
        return NextResponse.json(
          { message: "فیلتر تاریخ نامعتبر است." },
          { status: 400 }
        );
      }

      filter.expenseDate = {
        $gte: new Date(yearNumber, monthNumber - 1, 1),
        $lt: new Date(yearNumber, monthNumber, 1),
      };
    }

    const expenses = await AdminExpense.find(filter)
      .populate("createdBy", "storeName")
      .populate("updatedBy", "storeName")
      .populate("order", "_id")
      .sort({ expenseDate: -1, createdAt: -1 })
      .lean();

    const total = expenses.reduce(
      (sum, expense) => sum + Number(expense.amount || 0),
      0
    );

    return NextResponse.json({
      success: true,
      expenses,
      total,
      count: expenses.length,
    });
  } catch (error) {
    console.error("GET ADMIN EXPENSES ERROR:", error);

    return NextResponse.json(
      { message: "خطا در دریافت هزینه‌ها." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز است." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const title = String(body.title || "").trim();
    const amount = Number(body.amount);
    const category = body.category || "other";
    const description = String(body.description || "").trim();
    const expenseDate = body.expenseDate
      ? new Date(body.expenseDate)
      : new Date();

    const allowedCategories = [
      "damage",
      "repair",
      "return",
      "packaging",
      "other",
    ];

    if (!title || title.length > 150) {
      return NextResponse.json(
        { message: "عنوان هزینه معتبر نیست." },
        { status: 400 }
      );
    }

    if (!Number.isSafeInteger(amount) || amount < 1) {
      return NextResponse.json(
        { message: "مبلغ هزینه باید عدد صحیح مثبت باشد." },
        { status: 400 }
      );
    }

    if (!allowedCategories.includes(category)) {
      return NextResponse.json(
        { message: "دسته‌بندی هزینه معتبر نیست." },
        { status: 400 }
      );
    }

    if (description.length > 1000 || isNaN(expenseDate.getTime())) {
      return NextResponse.json(
        { message: "توضیحات یا تاریخ معتبر نیست." },
        { status: 400 }
      );
    }

    let orderId = null;

    if (body.orderId) {
      if (!mongoose.Types.ObjectId.isValid(body.orderId)) {
        return NextResponse.json(
          { message: "شناسه سفارش معتبر نیست." },
          { status: 400 }
        );
      }

      const orderExists = await Order.exists({
        _id: body.orderId,
      });

      if (!orderExists) {
        return NextResponse.json(
          { message: "سفارش موردنظر پیدا نشد." },
          { status: 404 }
        );
      }

      orderId = body.orderId;
    }

    const expense = await AdminExpense.create({
      title,
      amount,
      category,
      description,
      expenseDate,
      order: orderId,
      createdBy: admin._id,
    });

    return NextResponse.json(
      {
        success: true,
        message: "هزینه با موفقیت ثبت شد.",
        expense,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST ADMIN EXPENSE ERROR:", error);

    return NextResponse.json(
      { message: "خطا در ثبت هزینه." },
      { status: 500 }
    );
  }
}
