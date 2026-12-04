"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Heart,
  ShoppingBag,
  Trash2,
  ArrowRight,
  Loader2,
  Package,
  ArrowLeft,
} from "lucide-react";

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);
  const [error, setError] = useState("");

  async function loadFavorites() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/favorites", {
        cache: "no-store",
      });

      const data = await response.json();

      if (response.status === 401) {
        setError("برای مشاهده علاقه‌مندی‌ها ابتدا وارد حساب شوید.");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "دریافت علاقه‌مندی‌ها ناموفق بود."
        );
      }

      setFavorites(data.favorites || []);
    } catch (err) {
      setError(err.message || "خطا در دریافت اطلاعات.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFavorites();
  }, []);

  async function removeFavorite(productId) {
    try {
      setRemovingId(productId);

      const response = await fetch("/api/favorites", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ productId }),
      });

      const data = await response.json();

      if (response.status === 401) {
        setError("نشست شما منقضی شده است. دوباره وارد شوید.");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "حذف محصول ناموفق بود.");
      }

      setFavorites((current) =>
        current.filter((product) => product._id !== productId)
      );

      window.dispatchEvent(new Event("favoritesUpdated"));
    } catch (err) {
      setError(err.message || "خطا در حذف محصول.");
    } finally {
      setRemovingId(null);
    }
  }

  const formatPrice = (price) =>
    new Intl.NumberFormat("fa-IR").format(Number(price) || 0);

  const buttonClass =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#C97891] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#A95773] active:scale-[0.98]";

  return (
    <main
      className="min-h-screen bg-[#FFFAFC] px-4 py-8 sm:py-12"
      dir="rtl"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#B96882]">
              <Heart size={21} fill="currentColor" />
              علاقه‌مندی‌های من
            </div>

            <h1 className="text-2xl font-black text-[#604B54] sm:text-3xl">
              محصولات مورد علاقه
            </h1>

            <p className="mt-2 text-sm text-[#A38E97]">
              محصولاتی که برای خرید بعدی ذخیره کرده‌اید
            </p>
          </div>

          <Link
            href="/products"
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#E8C8D3] bg-white px-4 py-3 text-sm font-bold text-[#B96882] transition hover:border-[#C97891] hover:bg-[#F9EEF2] sm:self-auto"
          >
            <ArrowRight size={17} />
            ادامه خرید
          </Link>
        </div>

        {error && (
          <div className="mb-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm leading-7 text-red-600">
            {error}

            {error.includes("وارد") || error.includes("نشست") ? (
              <Link
                href="/login?redirect=%2Ffavorites"
                className="mr-2 font-bold underline"
              >
                ورود به حساب
              </Link>
            ) : (
              <button
                type="button"
                onClick={loadFavorites}
                className="mr-2 font-bold underline"
              >
                تلاش مجدد
              </button>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-3xl border border-[#F0E1E7] bg-white text-[#A38E97]">
            <Loader2
              className="animate-spin text-[#C97891]"
              size={32}
            />
            <p className="text-sm font-semibold">
              در حال دریافت محصولات...
            </p>
          </div>
        ) : !error && favorites.length === 0 ? (
          <div className="rounded-3xl border border-[#F0E1E7] bg-white px-6 py-16 text-center shadow-sm sm:py-20">
            <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-[#F9EEF2] text-[#C97891]">
              <Heart size={42} />
            </div>

            <h2 className="text-xl font-black text-[#604B54]">
              هنوز محصولی ذخیره نکرده‌اید!
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#A38E97]">
              محصولات مورد علاقه‌تان را با زدن علامت قلب ذخیره کنید
              تا بعداً راحت‌تر به آن‌ها دسترسی داشته باشید.
            </p>

            <Link
              href="/products"
              className={`mt-7 ${buttonClass}`}
            >
              <ShoppingBag size={18} />
              مشاهده محصولات
              <ArrowLeft size={17} />
            </Link>
          </div>
        ) : !loading && !error ? (
          <>
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#F0E1E7] bg-white px-4 py-3 text-sm text-[#806B74]">
              <Package size={18} className="text-[#C97891]" />
              <span>
                <strong className="text-[#B96882]">
                  {formatPrice(favorites.length)}
                </strong>{" "}
                محصول ذخیره‌شده
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {favorites.map((product) => (
                <article
                  key={product._id}
                  className="group overflow-hidden rounded-2xl border border-[#F0E1E7] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#E8C8D3] hover:shadow-lg"
                >
                  <Link
                    href={`/products/${product._id}`}
                    className="relative flex h-56 items-center justify-center overflow-hidden bg-[#FFFAFC]"
                  >
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-contain p-5 transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <span className="text-7xl">
                        {product.emoji || "🧁"}
                      </span>
                    )}

                    <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#C97891] shadow-sm">
                      <Heart size={18} fill="currentColor" />
                    </span>
                  </Link>

                  <div className="p-4">
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <Link
                        href={`/products/${product._id}`}
                        className="line-clamp-2 min-h-12 font-bold leading-6 text-[#604B54] transition hover:text-[#B96882]"
                      >
                        {product.name}
                      </Link>

                      <button
                        type="button"
                        onClick={() => removeFavorite(product._id)}
                        disabled={removingId === product._id}
                        title="حذف از علاقه‌مندی‌ها"
                        aria-label="حذف از علاقه‌مندی‌ها"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F9EEF2] text-[#B96882] transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                      >
                        {removingId === product._id ? (
                          <Loader2
                            size={18}
                            className="animate-spin"
                          />
                        ) : (
                          <Trash2 size={18} />
                        )}
                      </button>
                    </div>

                    <div className="flex items-end justify-between gap-2 border-t border-[#F7EDF1] pt-4">
                      <div className="min-w-0">
                        <p className="text-xs text-[#A38E97]">
                          قیمت محصول
                        </p>

                        <p className="mt-1 font-black text-[#604B54]">
                          {formatPrice(product.price)}
                          <span className="mr-1 text-xs font-normal text-[#A38E97]">
                            تومان
                          </span>
                        </p>
                      </div>

                      <Link
                        href={`/products/${product._id}`}
                        className="shrink-0 rounded-xl bg-[#C97891] px-3 py-2.5 text-xs font-bold !text-white transition hover:bg-[#A95773]"
                      >
                        مشاهده محصول
                      </Link>
                    </div>

                    {typeof product.stock === "number" && (
                      <div className="mt-4 border-t border-[#F7EDF1] pt-3">
                        <p
                          className={`text-xs font-semibold ${
                            product.stock > 0
                              ? "text-[#8B9B78]"
                              : "text-red-500"
                          }`}
                        >
                          {product.stock > 0
                            ? `موجودی: ${formatPrice(product.stock)} عدد`
                            : "ناموجود"}
                        </p>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}