
"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ShoppingBag,
  Sparkles,
} from "lucide-react";

function formatPrice(value) {
  return Math.max(0, Number(value) || 0).toLocaleString("fa-IR");
}

function ProductCard({ product }) {
  const price = Math.max(0, Number(product.price) || 0);
  const discount = Math.min(
    99,
    Math.max(0, Number(product.discountPercent) || 0)
  );
  const finalPrice = Math.round(price * (100 - discount) / 100);

  return (
    <Link
      href={`/products/${product._id}`}
      className="group flex w-[210px] shrink-0 flex-col overflow-hidden rounded-[20px] border border-white/80 bg-white shadow-[0_5px_18px_rgba(136,19,55,0.09)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(136,19,55,0.17)] sm:w-[245px]"
    >
      <div className="relative m-2 flex h-[135px] items-center justify-center overflow-hidden rounded-[15px] bg-gradient-to-br from-pink-50 to-rose-100/70 sm:h-[150px]">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-contain p-3 transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <span className="text-6xl">{product.emoji || "🎁"}</span>
        )}

        {discount > 0 && (
          <span className="absolute right-2 top-2 rounded-full bg-pink-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-md">
            {discount.toLocaleString("fa-IR")}٪ تخفیف
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-3 pb-2 pt-0 text-right">
        <h3 className="line-clamp-2 min-h-[44px] text-xs font-extrabold leading-6 text-gray-800 transition-colors group-hover:text-pink-700 sm:text-sm">
          {product.name}
        </h3>

        <div className="mt-auto pt-2">
          {discount > 0 ? (
            <p className="mb-1 text-[11px] text-gray-400 line-through">
              {formatPrice(price)} تومان
            </p>
          ) : (
            <div className="mb-1 h-[17px]" />
          )}

          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium text-gray-400">
              تومان
            </span>
            <span className="text-sm font-black tracking-tight text-pink-700 sm:text-base">
              {formatPrice(finalPrice)}
            </span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-dashed border-pink-100 pt-2.5">
          <span className="text-[10px] text-gray-400">
            قیمت بر اساس تعداد سفارش
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-pink-50 text-pink-600 transition-all duration-300 group-hover:bg-pink-600 group-hover:text-white">
            <ShoppingBag size={14} />
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function BestSellingSlider({ products = [] }) {
  const sliderRef = useRef(null);

  const scroll = (direction) => {
    sliderRef.current?.scrollBy({
      left: direction * 500,
      behavior: "smooth",
    });
  };

  return (
    <section className="my-7 rounded-[22px] bg-gradient-to-br from-pink-500 via-pink-600 to-rose-600 px-2.5 py-3 shadow-[0_15px_45px_rgba(219,39,119,0.20)] sm:my-16 sm:rounded-[28px] sm:px-6 sm:py-8">
      <div className="mb-3 flex items-end justify-between gap-3 sm:mb-5">
        <div>
          <div className="mb-1.5 flex items-center gap-2 text-white sm:mb-2">
            <Sparkles size={18} />
            <span className="text-xs font-bold">
              انتخاب محبوب مشتریان
            </span>
          </div>

          <h2 className="text-lg font-black text-white sm:text-2xl">
            پرفروش‌ترین محصولات
          </h2>

          <p className="mt-1 text-[11px] text-pink-100 sm:mt-2 sm:text-sm">
            چیزهایی که جشن‌هات رو قشنگ‌تر می‌کنن
          </p>
        </div>

        <Link
          href="/products"
          className="flex shrink-0 items-center gap-1 rounded-full border border-white/40 bg-white px-3 py-2 text-xs font-bold text-pink-700 transition hover:bg-pink-100 sm:px-4"
        >
          همه محصولات
          <ArrowLeft size={15} />
        </Link>
      </div>

      {products.length > 0 ? (
        <div className="relative">
          <div
            ref={sliderRef}
            dir="rtl"
            className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-3 pt-1 scroll-smooth sm:gap-5 sm:pb-5 sm:pt-2"
            style={{ scrollbarWidth: "none" }}
          >
            {products.map((product) => (
              <div key={product._id} className="snap-start">
                <ProductCard product={product} />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="محصولات قبلی"
            className="absolute -right-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-pink-100 bg-white text-pink-700 shadow-lg transition hover:bg-pink-100 lg:flex"
          >
            <ChevronRight size={22} />
          </button>

          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="محصولات بعدی"
            className="absolute -left-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-pink-100 bg-white text-pink-700 shadow-lg transition hover:bg-pink-100 lg:flex"
          >
            <ChevronLeft size={22} />
          </button>
        </div>
      ) : (
        <div className="rounded-3xl border border-white/40 bg-white/95 p-12 text-center">
          <span className="text-4xl">🎁</span>
          <p className="mt-4 text-sm font-bold text-pink-700">
            هنوز محصول پرفروشی انتخاب نشده است.
          </p>
        </div>
      )}
    </section>
  );
}
