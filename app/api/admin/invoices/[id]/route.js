
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Product from "@/models/Product";
import PurchaseInvoice from "@/models/PurchaseInvoice";

async function getAdmin() {
  const token = (await cookies()).get("khone-token")?.value;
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

    return user?.status === "active" && user?.role === "admin"
      ? user
      : null;
  } catch {
    return null;
  }
}

async function recomputeCostPrice(productId, session) {
  const invoices = await PurchaseInvoice.find({
    "items.productId": productId,
  })
    .sort({ createdAt: -1 })
    .session(session);

  let latestPrice = null;

  for (const invoice of invoices) {
    const item = invoice.items.find(
      (entry) => entry.productId.toString() === productId.toString()
    );

    if (item) {
      latestPrice = item.price;
      break;
    }
  }

  await Product.updateOne(
    { _id: productId },
    { $set: { costPrice: latestPrice } },
    { session }
  );
}

function parseItems(items) {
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
      throw new Error("اطلاعات کالا معتبر نیست.");
    }

    return { productId: item.productId, quantity, price };
  });
}

function totalsFor(items, discount, shipping) {
  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.price,
    0
  );

  const d = Number(discount) || 0;
  const s = Number(shipping) || 0;

  if (
    !Number.isSafeInteger(d) ||
    d < 0 ||
    !Number.isSafeInteger(s) ||
    s < 0
  ) {
    throw new Error("تخفیف یا هزینه ارسال معتبر نیست.");
  }

  const safeDiscount = Math.min(subtotal, d);

  return {
    subtotal,
    discount: safeDiscount,
    shipping: s,
    total: subtotal - safeDiscount + s,
  };
}

export async function PATCH(request, { params }) {
  const admin = await getAdmin();

  if (!admin) {
    return NextResponse.json(
      { success: false, message: "دسترسی غیرمجاز است." },
      { status: 403 }
    );
  }

  const { id } = await params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json(
      { success: false, message: "شناسه فاکتور معتبر نیست." },
      { status: 400 }
    );
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "اطلاعات معتبر نیست." },
      { status: 400 }
    );
  }

  let items;

  try {
    items = parseItems(body.items);
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 400 }
    );
  }

  const supplierName = String(body.supplier?.name || "").trim();
  const invoiceNumber = String(body.invoiceNumber || "").trim();
  const date = String(body.date || "").trim();

  if (!supplierName || !invoiceNumber || !date) {
    return NextResponse.json(
      { success: false, message: "شماره، تاریخ و تأمین‌کننده الزامی است." },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    const totals = totalsFor(items, body.discount, body.shipping);
    const paidAmount = Number(body.paidAmount ?? 0);

    if (
      !Number.isSafeInteger(paidAmount) ||
      paidAmount < 0 ||
      paidAmount > totals.total
    ) {
      return NextResponse.json(
        { success: false, message: "مبلغ پرداخت معتبر نیست." },
        { status: 400 }
      );
    }

    const session = await mongoose.startSession();
    let updatedInvoice;

    try {
      await session.withTransaction(async () => {
        const invoice = await PurchaseInvoice.findById(id).session(session);

        if (!invoice) throw new Error("فاکتور پیدا نشد.");

        const oldQuantities = new Map();
        const newQuantities = new Map();

        for (const item of invoice.items) {
          const key = item.productId.toString();
          oldQuantities.set(
            key,
            (oldQuantities.get(key) || 0) + item.quantity
          );
        }

        for (const item of items) {
          const key = item.productId.toString();
          newQuantities.set(
            key,
            (newQuantities.get(key) || 0) + item.quantity
          );
        }

        const allIds = [
          ...new Set([
            ...oldQuantities.keys(),
            ...newQuantities.keys(),
          ]),
        ];

        const products = await Product.find({
          _id: { $in: allIds },
        }).session(session);

        if (products.length !== allIds.length) {
          throw new Error("یکی از محصولات پیدا نشد.");
        }

        const productMap = new Map(
          products.map((product) => [product._id.toString(), product])
        );

        for (const productId of allIds) {
          const product = productMap.get(productId);
          const delta =
            (newQuantities.get(productId) || 0) -
            (oldQuantities.get(productId) || 0);

          if (product.stock + delta < 0) {
            throw new Error(
              `موجودی «${product.name}» برای اصلاح فاکتور کافی نیست.`
            );
          }

          product.stock += delta;
          await product.save({ session });
        }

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

        invoice.invoiceNumber = invoiceNumber;
        invoice.date = date;
        invoice.supplier = {
          name: supplierName,
          phone: String(body.supplier?.phone || "").trim(),
          address: String(body.supplier?.address || "").trim(),
        };
        invoice.items = invoiceItems;
        invoice.discount = totals.discount;
        invoice.shipping = totals.shipping;
        invoice.subtotal = totals.subtotal;
        invoice.total = totals.total;
        invoice.paidAmount = paidAmount;
        invoice.description = String(body.description || "");

        await invoice.save({ session });

        for (const productId of allIds) {
          await recomputeCostPrice(productId, session);
        }

        updatedInvoice = invoice;
      });
    } finally {
      await session.endSession();
    }

    return NextResponse.json({
      success: true,
      message: "فاکتور و موجودی محصولات اصلاح شد.",
      invoice: updatedInvoice,
    });
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: "شماره فاکتور تکراری است." },
        { status: 409 }
      );
    }

    console.error("Purchase invoice PATCH error:", error);

    return NextResponse.json(
      { success: false, message: error.message || "ویرایش ناموفق بود." },
      { status: 400 }
    );
  }
}

export async function DELETE(request, { params }) {
  const admin = await getAdmin();

  if (!admin) {
    return NextResponse.json(
      { success: false, message: "دسترسی غیرمجاز است." },
      { status: 403 }
    );
  }

  const { id } = await params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json(
      { success: false, message: "شناسه فاکتور معتبر نیست." },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        const invoice = await PurchaseInvoice.findById(id).session(session);

        if (!invoice) throw new Error("فاکتور پیدا نشد.");

        const quantities = new Map();

        for (const item of invoice.items) {
          const key = item.productId.toString();
          quantities.set(
            key,
            (quantities.get(key) || 0) + item.quantity
          );
        }

        const productIds = [...quantities.keys()];

        const products = await Product.find({
          _id: { $in: productIds },
        }).session(session);

        for (const product of products) {
          const quantity = quantities.get(product._id.toString()) || 0;

          if (product.stock < quantity) {
            throw new Error(
              `موجودی «${product.name}» کمتر از تعداد این فاکتور است؛ حذف ممکن نیست.`
            );
          }

          product.stock -= quantity;
          await product.save({ session });
        }

        await PurchaseInvoice.deleteOne({ _id: id }).session(session);

        for (const productId of productIds) {
          await recomputeCostPrice(productId, session);
        }
      });
    } finally {
      await session.endSession();
    }

    return NextResponse.json({
      success: true,
      message: "فاکتور حذف شد و موجودی اصلاح شد.",
    });
  } catch (error) {
    console.error("Purchase invoice DELETE error:", error);

    return NextResponse.json(
      { success: false, message: error.message || "حذف ناموفق بود." },
      { status: 400 }
    );
  }
}
