import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Product from "@/models/Product";
import PurchaseInvoice from "@/models/PurchaseInvoice";

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("khone-token")?.value;

  if (!token) return null;

  try {
    const payload = await verifyToken(token);

    if (!payload?.userId || !mongoose.Types.ObjectId.isValid(payload.userId)) {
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

const responseError = (message, status = 400) =>
  NextResponse.json({ success: false, message }, { status });

function normalizeItems(items) {
  if (!Array.isArray(items) || !items.length) {
    throw new Error("حداقل یک کالا وارد کن.");
  }

  return items.map((item) => {
    const quantity = Number(item.quantity);
    const price = Number(item.price);

    if (
      !mongoose.Types.ObjectId.isValid(item.productId) ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      !Number.isSafeInteger(price) ||
      price < 0
    ) {
      throw new Error("اطلاعات کالا یا تعداد و قیمت معتبر نیست.");
    }

    return { productId: item.productId, quantity, price };
  });
}

function calculateTotals(items, discount, shipping) {
  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.price,
    0
  );

  const safeDiscount = Number(discount) || 0;
  const safeShipping = Number(shipping) || 0;

  if (
    !Number.isSafeInteger(safeDiscount) ||
    safeDiscount < 0 ||
    !Number.isSafeInteger(safeShipping) ||
    safeShipping < 0
  ) {
    throw new Error("تخفیف یا هزینه ارسال معتبر نیست.");
  }

  const finalDiscount = Math.min(subtotal, safeDiscount);

  return {
    subtotal,
    discount: finalDiscount,
    shipping: safeShipping,
    total: Math.max(0, subtotal - finalDiscount + safeShipping),
  };
}

export async function GET(request) {
  try {
    const admin = await getAdmin();
    if (!admin) return responseError("دسترسی غیرمجاز است.", 403);

    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";

    const query = search
      ? {
          $or: [
            { invoiceNumber: { $regex: search, $options: "i" } },
            { "supplier.name": { $regex: search, $options: "i" } },
            { "supplier.phone": { $regex: search, $options: "i" } },
          ],
        }
      : {};

    const [invoices, allInvoices, lowStock] = await Promise.all([
      PurchaseInvoice.find(query).sort({ createdAt: -1 }).limit(300).lean(),
      PurchaseInvoice.find({})
        .select("supplier total paidAmount createdAt")
        .lean(),
      Product.find({
        $expr: {
          $lte: ["$stock", { $ifNull: ["$lowStockThreshold", 5] }],
        },
      })
        .select("name sku stock lowStockThreshold")
        .sort({ stock: 1 })
        .limit(30)
        .lean(),
    ]);

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const yearStart = new Date(now.getFullYear(), 0, 1);

    const stats = { today: 0, month: 0, year: 0, total: 0 };
    const supplierMap = new Map();

    for (const invoice of allInvoices) {
      const amount = Number(invoice.total) || 0;
      const created = new Date(invoice.createdAt);

      stats.total += amount;
      if (created >= today) stats.today += amount;
      if (created >= monthStart) stats.month += amount;
      if (created >= yearStart) stats.year += amount;

      const name = invoice.supplier?.name || "بدون نام";
      const current = supplierMap.get(name) || {
        name,
        total: 0,
        paid: 0,
        debt: 0,
      };

      current.total += amount;
      current.paid += Number(invoice.paidAmount) || 0;
      current.debt += Math.max(0, amount - (Number(invoice.paidAmount) || 0));
      supplierMap.set(name, current);
    }

    return NextResponse.json({
      success: true,
      invoices,
      // دیگر تمام محصولات از دیتابیس به صفحه ارسال نمی‌شوند
      products: [],
      stats,
      lowStock: lowStock.map((p) => ({ ...p, _id: String(p._id) })),
      suppliers: [...supplierMap.values()].sort((a, b) => b.debt - a.debt),
    });
  } catch (error) {
    console.error("Purchase invoices GET error:", error);
    return NextResponse.json(
      { success: false, message: "دریافت فاکتورها ناموفق بود." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const admin = await getAdmin();
  if (!admin) return responseError("دسترسی غیرمجاز است.", 403);

  let body;
  try {
    body = await request.json();
  } catch {
    return responseError("اطلاعات ارسال‌شده معتبر نیست.");
  }

  let items;
  try {
    items = normalizeItems(body.items);
  } catch (error) {
    return responseError(error.message);
  }

  const supplierName = String(body.supplier?.name || "").trim();
  const invoiceNumber = String(body.invoiceNumber || "").trim();
  const date = String(body.date || "").trim();

  if (!supplierName || !invoiceNumber || !date) {
    return responseError("شماره فاکتور، تاریخ و نام تأمین‌کننده الزامی است.");
  }

  try {
    await connectDB();

    const totals = calculateTotals(items, body.discount, body.shipping);
    const paidAmount = Number(body.paidAmount ?? 0);

    if (
      !Number.isSafeInteger(paidAmount) ||
      paidAmount < 0 ||
      paidAmount > totals.total
    ) {
      return responseError("مبلغ پرداخت‌شده معتبر نیست.");
    }

    const session = await mongoose.startSession();
    let createdInvoice;

    try {
      await session.withTransaction(async () => {
        const productIds = [
          ...new Set(items.map((item) => item.productId.toString())),
        ];

        const products = await Product.find({
          _id: { $in: productIds },
        }).session(session);

        if (products.length !== productIds.length) {
          throw new Error("یکی از محصولات پیدا نشد.");
        }

        const productMap = new Map(
          products.map((product) => [product._id.toString(), product])
        );

        const invoiceItems = items.map((item) => {
          const product = productMap.get(item.productId.toString());

          return {
            productId: product._id,
            title: product.name,
            sku: product.sku,
            quantity: item.quantity,
            price: item.price,
          };
        });

        [createdInvoice] = await PurchaseInvoice.create(
          [
            {
              invoiceNumber,
              date,
              supplier: {
                name: supplierName,
                phone: String(body.supplier?.phone || "").trim(),
                address: String(body.supplier?.address || "").trim(),
              },
              items: invoiceItems,
              ...totals,
              paidAmount,
              description: String(body.description || ""),
              createdBy: admin._id,
            },
          ],
          { session }
        );

        for (const item of items) {
          const product = productMap.get(item.productId.toString());
          product.stock += item.quantity;
          product.costPrice = item.price;
          await product.save({ session });
        }
      });
    } finally {
      await session.endSession();
    }

    return NextResponse.json(
      {
        success: true,
        message: "فاکتور خرید ثبت شد و موجودی محصولات به‌روزرسانی شد.",
        invoice: createdInvoice,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === 11000) {
      return responseError("شماره فاکتور قبلاً ثبت شده است.", 409);
    }

    if (error.message?.includes("Transaction")) {
      return responseError(
        "برای ثبت امن فاکتور، MongoDB باید از تراکنش پشتیبانی کند.",
        500
      );
    }

    console.error("Purchase invoices POST error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "ثبت فاکتور ناموفق بود." },
      { status: 500 }
    );
  }
}