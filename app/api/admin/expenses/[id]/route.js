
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

const allowedCategories = [
  "damage",
  "repair",
  "return",
  "packaging",
  "other",
];

export async function PATCH(request, { params }) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز است." },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "شناسه هزینه معتبر نیست." },
        { status: 400 }
      );
    }

    const expense = await AdminExpense.findById(id);

    if (!expense) {
      return NextResponse.json(
        { message: "هزینه پیدا نشد." },
        { status: 404 }
      );
    }

    const body = await request.json();

    if (body.title !== undefined) {
      const title = String(body.title).trim();

      if (!title || title.length > 150) {
        return NextResponse.json(
          { message: "عنوان معتبر نیست." },
          { status: 400 }
        );
      }

      expense.title = title;
    }

    if (body.amount !== undefined) {
      const amount = Number(body.amount);

      if (!Number.isSafeInteger(amount) || amount < 1) {
        return NextResponse.json(
          { message: "مبلغ باید عدد صحیح مثبت باشد." },
          { status: 400 }
        );
      }

      expense.amount = amount;
    }

    if (body.category !== undefined) {
      if (!allowedCategories.includes(body.category)) {
        return NextResponse.json(
          { message: "دسته‌بندی معتبر نیست." },
          { status: 400 }
        );
      }

      expense.category = body.category;
    }

    if (body.description !== undefined) {
      const description = String(body.description).trim();

      if (description.length > 1000) {
        return NextResponse.json(
          { message: "توضیحات بیش از حد طولانی است." },
          { status: 400 }
        );
      }

      expense.description = description;
    }

    if (body.expenseDate !== undefined) {
      const date = new Date(body.expenseDate);

      if (isNaN(date.getTime())) {
        return NextResponse.json(
          { message: "تاریخ معتبر نیست." },
          { status: 400 }
        );
      }

      expense.expenseDate = date;
    }

    if (body.orderId !== undefined) {
      if (body.orderId === null || body.orderId === "") {
        expense.order = null;
      } else {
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
            { message: "سفارش پیدا نشد." },
            { status: 404 }
          );
        }

        expense.order = body.orderId;
      }
    }

    expense.updatedBy = admin._id;

    await expense.save();

    return NextResponse.json({
      success: true,
      message: "هزینه ویرایش شد.",
      expense,
    });
  } catch (error) {
    console.error("PATCH ADMIN EXPENSE ERROR:", error);

    return NextResponse.json(
      { message: "خطا در ویرایش هزینه." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز است." },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "شناسه هزینه معتبر نیست." },
        { status: 400 }
      );
    }

    const expense = await AdminExpense.findByIdAndDelete(id);

    if (!expense) {
      return NextResponse.json(
        { message: "هزینه پیدا نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "هزینه حذف شد.",
    });
  } catch (error) {
    console.error("DELETE ADMIN EXPENSE ERROR:", error);

    return NextResponse.json(
      { message: "خطا در حذف هزینه." },
      { status: 500 }
    );
  }
}
