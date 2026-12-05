"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Heart,
  Package,
  X,
  ChevronDown,
  ArrowLeft,
} from "lucide-react";

function formatPrice(price) {
  return new Intl.NumberFormat("fa-IR").format(Number(price) || 0);
}

function getDiscountPercent(product) {
  return Math.min(99, Math.max(0, Number(product.discountPercent) || 0));
}

function getDiscountedPrice(product) {
  const price = Math.max(0, Number(product.price) || 0);
  return Math.round(price * (100 - getDiscountPercent(product)) / 100);
}

function ProductsPageContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "همه محصولات";

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState("default");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [favoriteMessage, setFavoriteMessage] = useState("");
  const [favoriteActionId, setFavoriteActionId] = useState(null);

  useEffect(() => {
    setCategory(searchParams.get("category") || "همه محصولات");
  }, [searchParams]);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError("");

        const [productsResponse, categoriesResponse] = await Promise.all([
          fetch("/api/products"),
          fetch("/api/categories", { cache: "no-store" }),
        ]);

        const productsData = await productsResponse.json();
        const categoriesData = await categoriesResponse.json();

        if (!productsResponse.ok || !productsData.success) {
          throw new Error(productsData.message || "خطا در دریافت محصولات");
        }

        setProducts(productsData.products || []);

        if (categoriesResponse.ok && categoriesData.success) {
          setCategories(
            (categoriesData.categories || []).filter(
              (item) => item.isActive !== false
            )
          );
        }
      } catch (err) {
        setError(err.message || "ارتباط با سرور برقرار نشد.");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  useEffect(() => {
    async function fetchFavorites() {
      try {
        const response = await fetch("/api/favorites", {
          cache: "no-store",
        });
        const data = await response.json();

        if (response.ok && data.success) {
          setFavorites(
            (data.favorites || []).map((product) => String(product._id))
          );
        }
      } catch (error) {
        console.error("Fetch favorites error:", error);
      }
    }

    fetchFavorites();
  }, []);

  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    const result = products.filter((product) => {
      const matchesSearch = (product.name || "")
        .toLowerCase()
        .includes(normalizedSearch);

      const matchesCategory =
        category === "همه محصولات" || product.category === category;

      const matchesStock = !availableOnly || Number(product.stock) > 0;

      return matchesSearch && matchesCategory && matchesStock;
    });

    if (sort === "low") {
      result.sort((a, b) => getDiscountedPrice(a) - getDiscountedPrice(b));
    } else if (sort === "high") {
      result.sort((a, b) => getDiscountedPrice(b) - getDiscountedPrice(a));
    } else if (sort === "popular") {
      result.sort((a, b) => Number(b.popular) - Number(a.popular));
    }

    return result;
  }, [products, search, category, sort, availableOnly]);

  async function toggleFavorite(id) {
    if (favoriteActionId) return;

    setFavoriteMessage("");
    setFavoriteActionId(id);

    const isFavorite = favorites.includes(String(id));

    try {
      const response = await fetch("/api/favorites", {
        method: isFavorite ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: id }),
      });

      const data = await response.json();

      if (response.status === 401) {
        setFavoriteMessage("برای ثبت علاقه‌مندی ابتدا وارد حساب کاربری شو.");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "عملیات ناموفق بود.");
      }

      setFavorites((current) => {
        const updated = isFavorite
          ? current.filter((item) => item !== String(id))
          : [...current, String(id)];

        return updated;
      });

      window.dispatchEvent(new Event("favoritesUpdated"));

      setFavoriteMessage(
        isFavorite
          ? "محصول از علاقه‌مندی‌ها حذف شد."
          : "محصول به علاقه‌مندی‌ها اضافه شد."
      );
    } catch (error) {
      setFavoriteMessage(error.message || "خطا در ثبت علاقه‌مندی.");
    } finally {
      setFavoriteActionId(null);
    }
  }

  function resetFilters() {
    setSearch("");
    setCategory("همه محصولات");
    setSort("default");
    setAvailableOnly(false);
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#FFFAFC] text-[#35242B]">
      <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col gap-4 border-b border-[#F0E1E7] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-medium text-[#C97891]">
              خونه تولد / فروشگاه
            </p>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#35242B] sm:text-3xl">
              محصولات
            </h1>
            <p className="mt-2 text-sm text-[#9A858E]">
              هر چیزی که برای یک جشن قشنگ نیاز داری
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={18}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#C49BA8]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جست‌وجوی محصول..."
              className="h-12 w-full rounded-xl border border-[#F0E1E7] bg-white pr-11 pl-4 text-sm outline-none transition placeholder:text-[#B9A5AD] focus:border-[#D58DA3] focus:ring-2 focus:ring-[#F9EEF2]"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#B99BA5]"
                aria-label="پاک کردن جست‌وجو"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="mb-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#49343D]">
              دسته‌بندی محصولات
            </h2>
            <span className="text-xs text-[#AE969F]">
              {categories.length} دسته
            </span>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2">
            <button
              onClick={() => setCategory("همه محصولات")}
              className={`shrink-0 rounded-lg px-5 py-3 text-sm transition ${
                category === "همه محصولات"
                  ? "bg-[#C97891] text-white shadow-sm shadow-[#C97891]/20"
                  : "border border-[#F0E1E7] bg-white text-[#806B74] hover:border-[#D99BAE] hover:bg-[#FFF5F8]"
              }`}
            >
              همه محصولات
            </button>

            {categories.map((item) => (
              <button
                key={item._id}
                onClick={() => setCategory(item.name)}
                className={`shrink-0 rounded-lg px-5 py-3 text-sm transition ${
                  category === item.name
                    ? "bg-[#C97891] text-white shadow-sm shadow-[#C97891]/20"
                    : "border border-[#F0E1E7] bg-white text-[#806B74] hover:border-[#D99BAE] hover:bg-[#FFF5F8]"
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-y border-[#F0E1E7] py-4">
          <div className="flex items-center gap-2 text-sm">
            <Package size={17} className="text-[#C97891]" />
            <span className="font-bold text-[#49343D]">
              {formatPrice(filteredProducts.length)}
            </span>
            <span className="text-[#A38E97]">محصول</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-[#806B74]">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="h-4 w-4 accent-[#C97891]"
              />
              فقط کالاهای موجود
            </label>

            <div className="relative">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="h-10 appearance-none rounded-lg border border-[#F0E1E7] bg-white py-2 pl-9 pr-3 text-sm text-[#806B74] outline-none focus:border-[#D58DA3]"
              >
                <option value="default">مرتب‌سازی: پیش‌فرض</option>
                <option value="popular">محبوب‌ترین</option>
                <option value="low">ارزان‌ترین</option>
                <option value="high">گران‌ترین</option>
              </select>
              <ChevronDown
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#B99BA5]"
              />
            </div>
          </div>
        </div>

        {favoriteMessage && (
          <div className="mb-4 flex items-center justify-between rounded-lg border border-[#F0DCE4] bg-[#FFF1F5] px-4 py-3 text-sm text-[#A95773]">
            <span>{favoriteMessage}</span>
            <button onClick={() => setFavoriteMessage("")}>
              <X size={16} />
            </button>
          </div>
        )}

        {error ? (
          <div className="rounded-xl border border-red-100 bg-white p-10 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-[#A95773] px-5 py-2.5 text-sm text-white"
            >
              تلاش مجدد
            </button>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-2xl border border-[#F0E1E7] bg-white"
              >
                <div className="aspect-[4/4.2] animate-pulse bg-[#F9EEF2]" />
                <div className="space-y-3 p-4">
                  <div className="h-3 w-3/4 animate-pulse rounded bg-[#F9EEF2]" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-[#F9EEF2]" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-[#F0E1E7] bg-white px-5 py-20 text-center">
            <Package size={34} className="mx-auto mb-4 text-[#D8AEBB]" />
            <h3 className="font-bold text-[#49343D]">محصولی پیدا نشد</h3>
            <p className="mt-2 text-sm text-[#A38E97]">
              عبارت جست‌وجو یا فیلترها را تغییر بده.
            </p>
            <button
              onClick={resetFilters}
              className="mt-5 text-sm font-bold text-[#B96882] hover:underline"
            >
              پاک کردن فیلترها
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-9">
            {filteredProducts.map((product) => {
              const discount = getDiscountPercent(product);
              const discountedPrice = getDiscountedPrice(product);
              const isFavorite = favorites.includes(String(product._id));
              const outOfStock = Number(product.stock) <= 0;

              return (
                <article
                  key={product._id}
                  className="group min-w-0 overflow-hidden rounded-2xl border border-[#F0E1E7] bg-white transition duration-300 hover:-translate-y-1 hover:border-[#E5B9C7] hover:shadow-[0_12px_35px_rgba(169,87,115,0.10)]"
                >
                  <div className="relative overflow-hidden bg-[#F9EEF2]">
                    <Link
                      href={`/products/${product._id}`}
                      className="relative block aspect-[4/4.2] overflow-hidden"
                    >
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.055]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-6xl">
                          {product.emoji || "🎁"}
                        </div>
                      )}

                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#A95773]/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    </Link>

                    {discount > 0 && (
                      <span className="absolute right-3 top-3 rounded-md bg-[#A95773] px-2.5 py-1.5 text-[10px] font-bold text-white shadow-sm">
                        {formatPrice(discount)}٪ تخفیف
                      </span>
                    )}

                    <button
                      onClick={() => toggleFavorite(String(product._id))}
                      disabled={favoriteActionId === String(product._id)}
                      aria-label={
                        isFavorite
                          ? "حذف از علاقه‌مندی‌ها"
                          : "افزودن به علاقه‌مندی‌ها"
                      }
                      className={`absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-[#F0E1E7] bg-white/95 shadow-sm backdrop-blur transition duration-200 hover:scale-105 hover:bg-white disabled:opacity-50 ${
                        isFavorite ? "text-[#C45F7D]" : "text-[#9E8790]"
                      }`}
                    >
                      <Heart
                        size={17}
                        strokeWidth={1.8}
                        fill={isFavorite ? "currentColor" : "none"}
                      />
                    </button>

                    {outOfStock && (
                      <div className="absolute inset-0 flex items-center justify-center bg-white/65 backdrop-blur-[2px]">
                        <span className="rounded-lg border border-[#F0E1E7] bg-white px-4 py-2 text-xs font-bold text-[#806B74] shadow-sm">
                          ناموجود
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-3.5 sm:p-4">
                    <div className="mb-2 flex min-h-5 items-center justify-between gap-2">
                      <p className="truncate text-[10px] font-medium text-[#B17F90] sm:text-[11px]">
                        {product.category || "محصولات"}
                      </p>

                      {Number(product.stock) > 0 && (
                        <span className="flex shrink-0 items-center gap-1 text-[9px] text-[#A16E83] sm:text-[10px]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#C97891]" />
                          موجود
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/products/${product._id}`}
                      className="block min-h-[44px] text-[12px] font-bold leading-6 text-[#49343D] transition-colors hover:text-[#B96882] sm:text-[13px]"
                    >
                      <span className="line-clamp-2">{product.name}</span>
                    </Link>

                    <div className="my-3 border-t border-[#F5E9ED]" />

                    <div className="flex min-h-[43px] items-end justify-between gap-2">
                      <div className="min-w-0">
                        {discount > 0 && (
                          <p className="mb-1 text-[10px] text-[#BDAAB1] line-through">
                            {formatPrice(product.price)}
                          </p>
                        )}

                        <p className="whitespace-nowrap text-[13px] font-extrabold tracking-tight text-[#49343D] sm:text-[15px]">
                          {formatPrice(discountedPrice)}
                          <span className="mr-1 text-[9px] font-normal text-[#A38E97] sm:text-[10px]">
                            تومان
                          </span>
                        </p>
                      </div>

                      <Link
                        href={`/products/${product._id}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F9EEF2] text-[#B96882] transition duration-200 hover:bg-[#C97891] hover:text-white"
                        aria-label="مشاهده محصول"
                      >
                        <ArrowLeft size={17} strokeWidth={1.8} />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <main dir="rtl" className="min-h-screen bg-[#FFFAFC] px-4 py-8">
          <div className="mx-auto max-w-[1320px] animate-pulse">
            <div className="mb-6 h-8 w-40 rounded bg-[#F9EEF2]" />
            <div className="mb-8 h-12 w-full rounded-xl bg-[#F9EEF2]" />
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className="overflow-hidden rounded-2xl bg-white"
                >
                  <div className="aspect-[4/4.2] bg-[#F9EEF2]" />
                  <div className="p-4">
                    <div className="h-3 w-3/4 rounded bg-[#F9EEF2]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </main>
      }
    >
      <ProductsPageContent />
    </Suspense>
  );
}