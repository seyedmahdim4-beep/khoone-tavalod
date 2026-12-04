
import mongoose from "mongoose";

const products = [
  {
    name: "ماسوره استیل قنادی",
    category: "ابزار قنادی",
    description: "ماسوره استیل مناسب تزئین کیک، خامه‌کشی و شیرینی‌پزی.",
    price: 85000,
    stock: 120,
    sku: "KH-1001",
    emoji: "🧁",
    popular: true,
    isActive: true,
  },
  {
    name: "رنگ خوراکی ژله‌ای",
    category: "رنگ و تزئینات",
    description: "رنگ خوراکی ژله‌ای مناسب رنگ‌آمیزی خامه و خمیر.",
    price: 120000,
    stock: 120,
    sku: "KH-1002",
    emoji: "🎨",
    popular: false,
    isActive: true,
  },
  {
    name: "قالب کیک آلومینیومی",
    category: "ابزار قنادی",
    description: "قالب آلومینیومی مناسب پخت انواع کیک.",
    price: 250000,
    stock: 120,
    sku: "KH-1003",
    emoji: "🍰",
    popular: true,
    isActive: true,
  },
  {
    name: "پودر کاکائو قنادی",
    category: "مواد اولیه",
    description: "پودر کاکائو مناسب تهیه کیک و شیرینی.",
    price: 180000,
    stock: 120,
    sku: "KH-1004",
    emoji: "🍫",
    popular: true,
    isActive: true,
  },
  {
    name: "اسپرینکل رنگی",
    category: "رنگ و تزئینات",
    description: "اسپرینکل رنگی برای تزئین کیک و شیرینی.",
    price: 95000,
    stock: 0,
    sku: "KH-1005",
    emoji: "🌈",
    popular: false,
    isActive: true,
  },
  {
    name: "جعبه کیک مقوایی",
    category: "بسته‌بندی",
    description: "جعبه مقوایی مناسب بسته‌بندی و حمل کیک.",
    price: 65000,
    stock: 120,
    sku: "KH-1006",
    emoji: "🎁",
    popular: false,
    isActive: true,
  },
  {
    name: "لیسک سیلیکونی",
    category: "ابزار قنادی",
    description: "لیسک سیلیکونی مناسب مخلوط کردن مواد قنادی.",
    price: 75000,
    stock: 120,
    sku: "KH-1007",
    emoji: "🥄",
    popular: false,
    isActive: true,
  },
  {
    name: "شکلات تخته‌ای",
    category: "مواد اولیه",
    description: "شکلات تخته‌ای مناسب تهیه انواع شیرینی و دسر.",
    price: 210000,
    stock: 0,
    sku: "KH-1008",
    emoji: "🍫",
    popular: true,
    isActive: true,
  },
];

async function seedProducts() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI در فایل env.local پیدا نشد.");
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log("اتصال به MongoDB برقرار شد.");

    const Product =
      (await import("../models/Product.js")).default;

    for (const product of products) {
      await Product.updateOne(
        { sku: product.sku },
        { $set: product },
        { upsert: true, runValidators: true }
      );

      console.log(`محصول ثبت شد: ${product.name}`);
    }

    console.log("هر ۸ محصول با موفقیت ثبت شدند.");
  } catch (error) {
    console.error("خطا در ثبت محصولات:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedProducts();
