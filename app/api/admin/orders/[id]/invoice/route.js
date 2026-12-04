import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { cookies } from "next/headers";

import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Order from "@/models/Order";
import Invoice from "@/models/Invoice";
import Product from "@/models/Product";

export const runtime = "nodejs";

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

    return user?.role === "admin" && user?.status === "active"
      ? user
      : null;
  } catch {
    return null;
  }
}

function jsonError(message, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

function makeDraft(order) {
  const address = order.shippingAddress || {};

  const user =
    order.userId && typeof order.userId === "object"
      ? order.userId
      : {};

  const items = (order.items || []).map((item) => ({
    name: item.name,
    productId: item.productId || null,
    quantity: item.quantity,
    unitPrice: item.price,
    stockAppliedQuantity: item.productId ? item.quantity : 0,
  }));

  const subtotalAmount = items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );

  const discountAmount = order.coupon?.discountAmount || 0;

  const shippingAmount = Math.max(
    0,
    order.totalAmount - subtotalAmount + discountAmount
  );

  const totalAmount =
    subtotalAmount - discountAmount + shippingAmount;

  return {
    orderId: order._id,
    invoiceNumber: `F-${order.orderNumber}`,
    invoiceDate: order.createdAt || new Date(),
    title: "فاکتور فروش",
    sellerName: "خونه تولد",
    sellerPhone: "",
    sellerAddress: "",
    customerName: address.storeName || user.storeName || "",
    customerPhone: address.phone || user.phone || "",
    customerProvince: address.province || "",
    customerCity: address.city || "",
    customerAddress: address.address || "",
    items,
    discountAmount,
    shippingAmount,
    previousDebtAmount: 0,
    notes: "",
    subtotalAmount,
    totalAmount,
  };
}

function serializeInvoice(invoice) {
  const paidAmount = 0;
  const balanceAmount = invoice.totalAmount - paidAmount;

  return {
    ...invoice,
    _id: invoice._id?.toString(),
    orderId: invoice.orderId?.toString(),
    invoiceDate: new Date(invoice.invoiceDate).toISOString(),
    previousDebtAmount: invoice.previousDebtAmount || 0,
    paidAmount,
    balanceAmount: Math.max(0, balanceAmount),
    creditAmount: Math.max(0, -balanceAmount),
  };
}

function calculate(
  items,
  discountAmount,
  shippingAmount,
  previousDebtAmount
) {
  const subtotalAmount = items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );

  const totalAmount =
    subtotalAmount -
    discountAmount +
    shippingAmount +
    previousDebtAmount;

  if (
    !Number.isSafeInteger(subtotalAmount) ||
    !Number.isSafeInteger(totalAmount) ||
    totalAmount < 0
  ) {
    throw new Error("مبالغ فاکتور معتبر نیستند.");
  }

  return { subtotalAmount, totalAmount };
}

function sameOriginalItem(invoiceItem, orderItem) {
  return (
    invoiceItem.name === orderItem.name &&
    invoiceItem.quantity === orderItem.quantity &&
    invoiceItem.unitPrice === orderItem.price
  );
}

function migrateOldItems(invoiceItems, orderItems) {
  const remainingOrderItems = (orderItems || []).map((item) => ({
    ...item,
    matched: false,
  }));

  let unresolved = false;

  const migratedItems = (invoiceItems || []).map((item) => {
    const oldItem = item.toObject
      ? item.toObject()
      : { ...item };

    if (
      oldItem.productId &&
      Number.isSafeInteger(oldItem.stockAppliedQuantity)
    ) {
      return oldItem;
    }

    let original = null;

    if (oldItem.productId) {
      original = remainingOrderItems.find(
        (orderItem) =>
          !orderItem.matched &&
          orderItem.productId?.toString() ===
            oldItem.productId.toString()
      );
    }

    if (!original) {
      const matches = remainingOrderItems.filter(
        (orderItem) =>
          !orderItem.matched &&
          sameOriginalItem(oldItem, orderItem)
      );

      if (matches.length === 1) {
        original = matches[0];
      }
    }

    if (!original) {
      unresolved = true;

      return {
        ...oldItem,
        productId: oldItem.productId || null,
        stockAppliedQuantity: 0,
      };
    }

    original.matched = true;

    return {
      ...oldItem,
      productId: original.productId || null,
      stockAppliedQuantity: original.productId
        ? original.quantity
        : 0,
    };
  });

  if (unresolved) {
    throw new Error(
      "تطبیق اقلام فاکتور قدیمی با سفارش اولیه ممکن نیست. برای جلوگیری از تغییر اشتباه موجودی، این فاکتور نیاز به بررسی دارد."
    );
  }

  return migratedItems;
}

function sumAppliedStock(items) {
  const result = new Map();

  for (const item of items || []) {
    if (!item.productId) continue;

    const id = item.productId.toString();
    const quantity = Number(item.stockAppliedQuantity || 0);

    result.set(id, (result.get(id) || 0) + quantity);
  }

  return result;
}

function sumDesiredStock(items) {
  const result = new Map();

  for (const item of items || []) {
    if (!item.productId) continue;

    const id = item.productId.toString();

    result.set(
      id,
      (result.get(id) || 0) + item.quantity
    );
  }

  return result;
}

export async function GET(request, context) {
  try {
    await connectDB();

    if (!(await getAdmin())) {
      return jsonError("دسترسی غیرمجاز است.", 401);
    }

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonError("شناسه سفارش معتبر نیست.");
    }

    const order = await Order.findById(id)
      .populate("userId", "storeName phone")
      .lean();

    if (!order) {
      return jsonError("سفارش پیدا نشد.", 404);
    }

    let invoice = await Invoice.findOne({
      orderId: order._id,
    }).lean();

    if (!invoice) {
      const draft = makeDraft(order);

      try {
        invoice = await Invoice.findOneAndUpdate(
          { orderId: order._id },
          { $setOnInsert: draft },
          {
            new: true,
            upsert: true,
            runValidators: true,
            setDefaultsOnInsert: true,
          }
        ).lean();
      } catch (error) {
        if (error.code === 11000) {
          invoice = await Invoice.findOne({
            orderId: order._id,
          }).lean();
        } else {
          throw error;
        }
      }
    }

    if (!invoice) {
      return jsonError("ساخت فاکتور ناموفق بود.", 500);
    }

    const products = await Product.find({})
      .select("_id name price stock sku isActive")
      .sort({ name: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      invoice: serializeInvoice(invoice),
      products: products.map((product) => ({
        _id: product._id.toString(),
        name: product.name,
        price: product.price,
        stock: product.stock,
        sku: product.sku,
        isActive: product.isActive,
      })),
      saved: true,
    });
  } catch (error) {
    console.error("GET invoice error:", error);
    return jsonError("دریافت فاکتور ناموفق بود.", 500);
  }
}

export async function PUT(request, context) {
  let session;

  try {
    await connectDB();

    if (!(await getAdmin())) {
      return jsonError("دسترسی غیرمجاز است.", 401);
    }

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonError("شناسه سفارش معتبر نیست.");
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return jsonError("اطلاعات فاکتور معتبر نیست.");
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonError("اطلاعات فاکتور معتبر نیست.");
    }

    const stringFields = [
      "invoiceNumber",
      "title",
      "sellerName",
      "sellerPhone",
      "sellerAddress",
      "customerName",
      "customerPhone",
      "customerProvince",
      "customerCity",
      "customerAddress",
      "notes",
    ];

    for (const field of stringFields) {
      if (
        typeof body[field] !== "string" ||
        body[field].length > 2000
      ) {
        return jsonError(`مقدار ${field} معتبر نیست.`);
      }
    }

    if (
      !Array.isArray(body.items) ||
      body.items.length < 1 ||
      body.items.length > 100
    ) {
      return jsonError("اقلام فاکتور معتبر نیستند.");
    }

    const discountAmount = body.discountAmount;
    const shippingAmount = body.shippingAmount;
    const previousDebtAmount = body.previousDebtAmount ?? 0;

    if (
      !Number.isSafeInteger(discountAmount) ||
      discountAmount < 0 ||
      !Number.isSafeInteger(shippingAmount) ||
      shippingAmount < 0 ||
      !Number.isSafeInteger(previousDebtAmount) ||
      previousDebtAmount < 0
    ) {
      return jsonError(
        "مبلغ تخفیف، ارسال یا بدهی قبلی معتبر نیست."
      );
    }

    const invoiceNumber = body.invoiceNumber.trim();
    const title = body.title.trim();

    if (!invoiceNumber || !title) {
      return jsonError("شماره فاکتور و عنوان الزامی است.");
    }

    const invoiceDate = new Date(body.invoiceDate);

    if (Number.isNaN(invoiceDate.getTime())) {
      return jsonError("تاریخ فاکتور معتبر نیست.");
    }

    session = await mongoose.startSession();

    let savedInvoice = null;

    await session.withTransaction(async () => {
      const order = await Order.findById(id).session(session);

      if (!order) {
        throw new Error("سفارش پیدا نشد.");
      }

      if (order.status === "cancelled") {
        throw new Error(
          "امکان ویرایش فاکتور سفارش لغوشده وجود ندارد."
        );
      }

      let previousInvoice = await Invoice.findOne({
        orderId: order._id,
      }).session(session);

      if (!previousInvoice) {
        const draft = makeDraft(order);

        [previousInvoice] = await Invoice.create(
          [draft],
          { session }
        );
      }

      const oldItems = migrateOldItems(
        previousInvoice.items,
        order.items
      );

      const cleanItems = body.items.map((item, index) => {
        if (
          !item ||
          typeof item.name !== "string" ||
          !item.name.trim() ||
          item.name.length > 200 ||
          !Number.isSafeInteger(item.quantity) ||
          item.quantity < 1 ||
          !Number.isSafeInteger(item.unitPrice) ||
          item.unitPrice < 0
        ) {
          throw new Error(
            "اطلاعات یکی از اقلام فاکتور معتبر نیست."
          );
        }

        let productId = null;

        if (item.productId === undefined) {
          productId = oldItems[index]?.productId || null;
        } else if (
          item.productId !== null &&
          item.productId !== ""
        ) {
          if (!mongoose.Types.ObjectId.isValid(item.productId)) {
            throw new Error("شناسه یکی از کالاها معتبر نیست.");
          }

          productId = new mongoose.Types.ObjectId(item.productId);
        }

        return {
          name: item.name.trim(),
          productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          stockAppliedQuantity: productId ? item.quantity : 0,
        };
      });

      const productIds = [
        ...new Set(
          cleanItems
            .filter((item) => item.productId)
            .map((item) => item.productId.toString())
        ),
      ];

      if (productIds.length) {
        const existingProducts = await Product.find({
          _id: { $in: productIds },
        })
          .select("_id")
          .session(session)
          .lean();

        if (existingProducts.length !== productIds.length) {
          throw new Error(
            "یکی از کالاهای انتخاب‌شده در انبار وجود ندارد."
          );
        }
      }

      const oldStock = sumAppliedStock(oldItems);
      const newStock = sumDesiredStock(cleanItems);

      const allProductIds = new Set([
        ...oldStock.keys(),
        ...newStock.keys(),
      ]);

      for (const productId of allProductIds) {
        const oldQuantity = oldStock.get(productId) || 0;
        const newQuantity = newStock.get(productId) || 0;
        const difference = newQuantity - oldQuantity;

        if (difference === 0) continue;

        if (difference > 0) {
          const product = await Product.findOneAndUpdate(
            {
              _id: productId,
              isActive: true,
              stock: { $gte: difference },
            },
            {
              $inc: { stock: -difference },
            },
            {
              returnDocument: "after",
              session,
            }
          );

          if (!product) {
            throw new Error(
              "موجودی یکی از کالاها برای تعداد درخواستی کافی نیست یا کالا غیرفعال است."
            );
          }
        } else {
          const product = await Product.findByIdAndUpdate(
            productId,
            {
              $inc: { stock: Math.abs(difference) },
            },
            {
              returnDocument: "after",
              session,
            }
          );

          if (!product) {
            throw new Error(
              "کالای موردنظر برای بازگرداندن موجودی پیدا نشد."
            );
          }
        }
      }

      const { subtotalAmount, totalAmount } = calculate(
        cleanItems,
        discountAmount,
        shippingAmount,
        previousDebtAmount
      );

      // بازیابی آدرس قبلی سفارش در صورت خالی بودن اطلاعات فاکتور
      const oldAddress = order.shippingAddress || {};

      const customerName =
        body.customerName.trim() || oldAddress.storeName || "";

      const customerPhone =
        body.customerPhone.trim() || oldAddress.phone || "";

      const customerProvince =
        body.customerProvince.trim() || oldAddress.province || "";

      const customerCity =
        body.customerCity.trim() || oldAddress.city || "";

      const customerAddress =
        body.customerAddress.trim() || oldAddress.address || "";

      const data = {
        invoiceNumber,
        invoiceDate,
        title,
        sellerName: body.sellerName.trim(),
        sellerPhone: body.sellerPhone.trim(),
        sellerAddress: body.sellerAddress.trim(),
        customerName,
        customerPhone,
        customerProvince,
        customerCity,
        customerAddress,
        items: cleanItems,
        discountAmount,
        shippingAmount,
        previousDebtAmount,
        notes: body.notes.trim(),
        subtotalAmount,
        totalAmount,
      };

      savedInvoice = await Invoice.findOneAndUpdate(
        { orderId: order._id },
        {
          $set: data,
          $setOnInsert: { orderId: order._id },
        },
        {
          new: true,
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
          session,
        }
      ).lean();

      // همگام‌سازی سفارش با فاکتور با حفظ قیمت تمام‌شده تاریخی
      const orderItems = [];

      for (const item of cleanItems) {
        const oldOrderItem = order.items.find((oldItem) => {
          const sameProduct =
            item.productId &&
            oldItem.productId &&
            oldItem.productId.toString() ===
              item.productId.toString();

          const sameManualItem =
            !item.productId &&
            !oldItem.productId &&
            oldItem.name === item.name &&
            oldItem.price === item.unitPrice;

          return sameProduct || sameManualItem;
        });

        let costPrice = oldOrderItem?.costPrice ?? null;
        let image = oldOrderItem?.image || "";

        if (item.productId) {
          const product = await Product.findById(item.productId)
            .select("costPrice image")
            .session(session)
            .lean();

          if (!product) {
            throw new Error("کالای انتخاب‌شده پیدا نشد.");
          }

          if (!oldOrderItem) {
            costPrice =
              product.costPrice == null
                ? null
                : Number(product.costPrice);
          }

          if (!image) {
            image = product.image || "";
          }
        }

        orderItems.push({
          productId: item.productId || null,
          name: item.name,
          image,
          price: item.unitPrice,
          costPrice,
          quantity: item.quantity,
        });
      }

      const orderSaleTotal =
        subtotalAmount - discountAmount + shippingAmount;

      if (
        !Number.isSafeInteger(orderSaleTotal) ||
        orderSaleTotal < 0
      ) {
        throw new Error("مبلغ فروش سفارش معتبر نیست.");
      }

      const orderUpdate = {
        items: orderItems,
        subtotalAmount,
        totalAmount: orderSaleTotal,
      };

      if (order.orderSource === "phone" || !order.userId) {
        if (
          !customerProvince ||
          !customerCity ||
          !customerAddress
        ) {
          throw new Error(
            "استان، شهر و آدرس مشتری الزامی است. لطفاً اطلاعات آدرس را در فاکتور تکمیل کنید."
          );
        }

        orderUpdate.shippingAddress = {
          ...oldAddress,
          storeName: customerName,
          phone: customerPhone,
          province: customerProvince,
          city: customerCity,
          address: customerAddress,
        };
      }

      if (order.coupon) {
        order.coupon.discountAmount = discountAmount;
      }

      await Order.updateOne(
        { _id: order._id },
        {
          $set: orderUpdate,
        },
        { session, runValidators: true }
      );
    });

    return NextResponse.json({
      success: true,
      message: "فاکتور و سفارش با موفقیت ذخیره شدند.",
      invoice: serializeInvoice(savedInvoice),
    });
  } catch (error) {
    console.error("PUT invoice error:", error);

    return jsonError(
      error.message || "ذخیره فاکتور ناموفق بود.",
      400
    );
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}