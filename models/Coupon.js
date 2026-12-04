
import mongoose from "mongoose";

const CouponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
      match: /^[A-Z0-9_-]+$/,
    },

    type: {
      type: String,
      enum: ["fixed", "percentage"],
      required: true,
    },

    value: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator(value) {
          if (!Number.isSafeInteger(value)) return false;
          if (this.type === "percentage") return value <= 100;
          return true;
        },
        message: "مقدار کد تخفیف معتبر نیست.",
      },
    },

    minPurchase: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "حداقل مبلغ خرید معتبر نیست.",
      },
    },

    maxDiscount: {
      type: Number,
      default: null,
      min: 1,
      validate: {
        validator(value) {
          return value === null || Number.isSafeInteger(value);
        },
        message: "سقف تخفیف معتبر نیست.",
      },
    },

    assignedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    usageLimit: {
      type: Number,
      default: null,
      min: 1,
      validate: {
        validator(value) {
          return value === null || Number.isSafeInteger(value);
        },
        message: "محدودیت استفاده معتبر نیست.",
      },
    },

    usedCount: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "تعداد استفاده معتبر نیست.",
      },
    },

    startAt: {
      type: Date,
      default: null,
    },

    expiresAt: {
      type: Date,
      default: null,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

CouponSchema.pre("validate", function () {
  if (this.type === "fixed" && this.maxDiscount !== null) {
    this.invalidate(
      "maxDiscount",
      "سقف تخفیف فقط برای کد درصدی استفاده می‌شود."
    );
  }

  if (
    this.usageLimit !== null &&
    this.usedCount > this.usageLimit
  ) {
    this.invalidate(
      "usedCount",
      "تعداد استفاده نمی‌تواند از محدودیت بیشتر باشد."
    );
  }

  if (
    this.startAt &&
    this.expiresAt &&
    this.startAt >= this.expiresAt
  ) {
    this.invalidate(
      "expiresAt",
      "تاریخ پایان باید بعد از تاریخ شروع باشد."
    );
  }
});

CouponSchema.index({ isActive: 1, startAt: 1, expiresAt: 1 });

const Coupon =
  mongoose.models.Coupon ||
  mongoose.model("Coupon", CouponSchema);

export default Coupon;
