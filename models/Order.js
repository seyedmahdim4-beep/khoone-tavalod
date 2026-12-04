import mongoose from "mongoose";

const OrderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      default: "",
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "قیمت محصول معتبر نیست.",
      },
    },
    costPrice: {
      type: Number,
      min: 0,
      default: null,
      validate: {
        validator: (value) =>
          value === null || Number.isSafeInteger(value),
        message: "بهای خرید محصول معتبر نیست.",
      },
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "تعداد محصول معتبر نیست.",
      },
    },
  },
  { _id: false }
);

const OrderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    orderSource: {
      type: String,
      enum: ["online", "phone"],
      default: "online",
      index: true,
    },

    idempotencyKey: {
      type: String,
      default: undefined,
    },

    requestHash: {
      type: String,
      default: undefined,
    },

    items: {
      type: [OrderItemSchema],
      required: true,
      validate: {
        validator: (items) =>
          Array.isArray(items) && items.length > 0,
        message: "سفارش باید حداقل یک محصول داشته باشد.",
      },
    },

    subtotalAmount: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },

    coupon: {
      couponId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Coupon",
        default: null,
      },
      code: {
        type: String,
        default: null,
        trim: true,
      },
      discountAmount: {
        type: Number,
        default: 0,
        min: 0,
        validate: Number.isSafeInteger,
      },
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },

    shippingAddress: {
      storeName: String,
      phone: String,
      province: {
        type: String,
        required: true,
        trim: true,
      },
      city: {
        type: String,
        required: true,
        trim: true,
      },
      address: {
        type: String,
        required: true,
        trim: true,
      },
    },

    paymentMethod: {
      type: String,
      enum: ["online", "onsite", "manual"],
      required: true,
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },

    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ],
      default: "pending",
    },
  },
  { timestamps: true }
);

OrderSchema.pre("validate", function () {
  if (this.paymentMethod !== "onsite") return;

  const province = String(this.shippingAddress?.province || "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .trim()
    .replace(/\s+/g, " ");

  if (province !== "گلستان") {
    this.invalidate(
      "paymentMethod",
      "پرداخت حضوری فقط برای استان گلستان امکان‌پذیر است."
    );
  }
});

OrderSchema.index(
  { userId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: "string" },
    },
  }
);

export default mongoose.models.Order ||
  mongoose.model("Order", OrderSchema);