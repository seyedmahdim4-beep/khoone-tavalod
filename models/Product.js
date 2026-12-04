
import mongoose from "mongoose";

const ProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, default: "" },

    // قیمت فروش
    price: { type: Number, required: true, min: 0 },

    // قیمت خرید
    costPrice: { type: Number, default: null, min: 0 },

    discountPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 99,
    },

    // موجودی انبار
    stock: { type: Number, default: 0, min: 0 },

    // وقتی موجودی به این عدد یا کمتر برسد هشدار داده می‌شود
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0,
    },

    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    image: { type: String, default: "" },
    emoji: { type: String, default: "📦" },
    popular: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.Product ||
  mongoose.model("Product", ProductSchema);
