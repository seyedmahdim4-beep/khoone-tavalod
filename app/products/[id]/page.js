
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Heart,
  ShoppingCart,
  Minus,
  Plus,
  Package,
  Truck,
  ShieldCheck,
  LockKeyhole,
  X,
  CheckCircle,
  Store,
  ChevronLeft,
  ArrowRight,
} from "lucide-react";

function formatPrice(price) {
  return new Intl.NumberFormat("fa-IR").format(Number(price) || 0);
}

function getDiscountPercent(product) {
  return Math.min(99, Math.max(0, Number(product.discountPercent) || 0));
}

function getDiscountedPrice(product) {
  const price = Math.max(0, Number(product.price) || 0);
  const discount = getDiscountPercent(product);
  return Math.round((price * (100 - discount)) / 100);
}

export default function ProductDetailsPage() {
  const { id } = useParams();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [favorite, setFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [added, setAdded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [showLoginMessage, setShowLoginMessage] = useState(false);
  const [authError, setAuthError] = useState("");
  const [favoriteMessage, setFavoriteMessage] = useState("");

  useEffect(() => {
    async function fetchProduct() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`/api/products/${id}`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "دریافت محصول ناموفق بود.");
        }

        setProduct(data.product);
      } catch (err) {
        setError(err.message || "خطا در دریافت اطلاعات محصول.");
      } finally {
        setLoading(false);
      }
    }

    if (id) fetchProduct();
  }, [id]);

  useEffect(() => {
    async function checkLogin() {
      try {
        const response = await fetch("/api/auth/me");
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "بررسی ورود ناموفق بود.");
        }

        setIsLoggedIn(Boolean(data.isLoggedIn));
      } catch (err) {
        setAuthError(err.message || "خطا در بررسی ورود.");
      } finally {
        setAuthChecked(true);
      }
    }

    checkLogin();
  }, []);

  useEffect(() => {
    if (!id) return;

    async function fetchFavorite() {
      try {
        const response = await fetch("/api/favorites", {
          cache: "no-store",
        });

        if (!response.ok) return;

        const data = await response.json();
        if (!data.success) return;

        const favorites =
          data.favorites || data.products || data.data?.favorites || [];

        setFavorite(
          favorites.some((item) => {
            const favoriteId =
              typeof item === "string" ? item : item._id || item.id;
            return String(favoriteId) === String(id);
          })
        );
      } catch (err) {
        console.error("خطا در دریافت علاقه‌مندی‌ها:", err);
      }
    }

    fetchFavorite();
  }, [id]);

  async function toggleFavorite() {
    if (favoriteLoading) return;

    if (!isLoggedIn) {
      setShowLoginMessage(true);
      return;
    }

    const wasFavorite = favorite;

    setFavoriteLoading(true);
    setFavoriteMessage("");

    try {
      const response = await fetch("/api/favorites", {
        method: wasFavorite ? "DELETE" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ productId: id }),
      });

      const data = await response.json();

      if (response.status === 401) {
        setIsLoggedIn(false);
        setShowLoginMessage(true);
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "تغییر علاقه‌مندی ناموفق بود.");
      }

      setFavorite(!wasFavorite);

      window.dispatchEvent(new Event("favoritesUpdated"));

      setFavoriteMessage(
        wasFavorite
          ? "از علاقه‌مندی‌ها حذف شد."
          : "به علاقه‌مندی‌ها اضافه شد."
      );
    } catch (err) {
      setFavoriteMessage(err.message || "خطا در تغییر علاقه‌مندی.");
    } finally {
      setFavoriteLoading(false);
    }
  }

  function addToCart() {
    if (!product) return;

    const stock = Math.max(0, Number(product.stock) || 0);
    if (stock <= 0) return;

    if (!authChecked) {
      setAuthError("لطفاً چند لحظه صبر کنید.");
      return;
    }

    if (authError) return;

    if (!isLoggedIn) {
      setShowLoginMessage(true);
      return;
    }

    const originalPrice = Math.max(0, Number(product.price) || 0);
    const discountPercent = getDiscountPercent(product);
    const discountedPrice = getDiscountedPrice(product);

    try {
      const cart = JSON.parse(localStorage.getItem("khone-cart") || "[]");

      const existing = cart.find(
        (item) => String(item.id) === String(product._id)
      );

      if (existing) {
        existing.quantity = Math.min(
          stock,
          Math.max(1, Number(existing.quantity) || 0) + quantity
        );
        existing.price = discountedPrice;
        existing.originalPrice = originalPrice;
        existing.discountPercent = discountPercent;
        existing.name = product.name;
        existing.emoji = product.emoji || "📦";
      } else {
        cart.push({
          id: product._id,
          name: product.name,
          price: discountedPrice,
          originalPrice,
          discountPercent,
          quantity: Math.min(quantity, stock),
          emoji: product.emoji || "📦",
        });
      }

      localStorage.setItem("khone-cart", JSON.stringify(cart));
      window.dispatchEvent(new Event("cartUpdated"));

      setAdded(true);
      setShowLoginMessage(false);
    } catch {
      setAuthError("افزودن محصول به سبد خرید ناموفق بود.");
    }
  }

  if (loading) {
    return (
      <main
        dir="rtl"
        className="min-h-screen bg-[#FFFAFC] px-4 py-24 text-center"
      >
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-[#F4DCE5] border-t-[#C97891]" />
        <p className="mt-5 text-sm text-[#9A858E]">
          در حال دریافت اطلاعات محصول...
        </p>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main
        dir="rtl"
        className="min-h-screen bg-[#FFFAFC] px-4 py-24 text-center"
      >
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#F9EEF2] text-5xl">
          📦
        </div>

        <p className="mt-5 font-bold text-[#A95773]">
          {error || "محصول پیدا نشد."}
        </p>

        <Link
          href="/products"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#C97891] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#A95773]"
        >
          <ArrowRight size={17} />
          بازگشت به محصولات
        </Link>
      </main>
    );
  }

  const stock = Math.max(0, Number(product.stock) || 0);
  const isAvailable = stock > 0;
  const discountPercent = getDiscountPercent(product);
  const originalPrice = Math.max(0, Number(product.price) || 0);
  const discountedPrice = getDiscountedPrice(product);
  const totalPrice = discountedPrice * quantity;

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#FFFAFC] pb-16 text-[#35242B]"
    >
      <div className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-6 lg:px-8">
        <nav className="mb-7 flex flex-wrap items-center gap-2 text-xs text-[#AE969F]">
          <Link href="/" className="transition hover:text-[#C97891]">
            خانه
          </Link>
          <ChevronLeft size={14} />
          <Link href="/products" className="transition hover:text-[#C97891]">
            محصولات
          </Link>
          <ChevronLeft size={14} />
          <span className="max-w-[200px] truncate font-semibold text-[#B96882]">
            {product.name}
          </span>
        </nav>

        <div className="grid items-start gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
          <section>
            <div className="relative overflow-hidden rounded-[26px] border border-[#F0E1E7] bg-white p-2 shadow-[0_8px_30px_rgba(169,87,115,0.045)] sm:p-3">
              <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[20px] bg-[#FDF6F8]">
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-full w-full object-contain p-5 transition duration-500 hover:scale-[1.025] sm:p-8"
                  />
                ) : (
                  <span className="text-[130px] sm:text-[180px]">
                    {product.emoji || "📦"}
                  </span>
                )}

                {product.popular && (
                  <span className="absolute right-4 top-4 rounded-lg bg-[#C97891] px-3 py-2 text-[11px] font-bold text-white shadow-sm sm:right-5 sm:top-5">
                    پرفروش
                  </span>
                )}

                {discountPercent > 0 && (
                  <span
                    className={`absolute right-4 rounded-lg bg-[#A95773] px-3 py-2 text-[11px] font-bold text-white shadow-sm sm:right-5 ${
                      product.popular ? "top-14 sm:top-16" : "top-4 sm:top-5"
                    }`}
                  >
                    {formatPrice(discountPercent)}٪ تخفیف
                  </span>
                )}

                <button
                  type="button"
                  onClick={toggleFavorite}
                  disabled={favoriteLoading}
                  aria-label={
                    favorite
                      ? "حذف از علاقه‌مندی‌ها"
                      : "افزودن به علاقه‌مندی‌ها"
                  }
                  aria-pressed={favorite}
                  className={`absolute left-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#F0E1E7] bg-white shadow-sm transition duration-200 hover:scale-105 hover:shadow-md disabled:opacity-50 sm:left-5 sm:top-5 ${
                    favorite ? "text-[#C45F7D]" : "text-[#A68A95]"
                  }`}
                >
                  <Heart
                    size={21}
                    strokeWidth={1.8}
                    fill={favorite ? "currentColor" : "none"}
                  />
                </button>

                {!isAvailable && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/65 backdrop-blur-[2px]">
                    <span className="rounded-xl border border-[#F0E1E7] bg-white px-6 py-3 text-sm font-bold text-[#806B74] shadow-sm">
                      ناموجود
                    </span>
                  </div>
                )}
              </div>
            </div>

            {favoriteMessage && (
              <div className="mt-3 rounded-xl border border-[#F0DCE4] bg-[#FFF1F5] px-4 py-3 text-center text-sm font-semibold text-[#A95773]">
                {favoriteMessage}
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="flex items-center gap-3 rounded-2xl border border-[#F0E1E7] bg-white p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F9EEF2] text-[#C97891]">
                  <Truck size={21} />
                </div>
                <span className="text-xs font-bold leading-6 text-[#806B74]">
                  ارسال به سراسر کشور
                </span>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-[#F0E1E7] bg-white p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F9EEF2] text-[#C97891]">
                  <ShieldCheck size={21} />
                </div>
                <span className="text-xs font-bold leading-6 text-[#806B74]">
                  خرید مطمئن
                </span>
              </div>
            </div>
          </section>

          <section className="rounded-[26px] border border-[#F0E1E7] bg-white p-5 shadow-[0_8px_30px_rgba(169,87,115,0.045)] sm:p-7 lg:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="rounded-lg bg-[#F9EEF2] px-3.5 py-2 text-xs font-bold text-[#B96882]">
                {product.category || "محصولات"}
              </span>

              <span className="text-[11px] text-[#B29DA6]">
                کد کالا: {product.sku || "-"}
              </span>
            </div>

            <h1 className="mt-6 text-[22px] font-black leading-[1.9] text-[#49343D] sm:text-[27px]">
              {product.name}
            </h1>

            <div className="mt-5 h-px bg-[#F3E8EC]" />

            <p className="mt-5 text-sm leading-8 text-[#8F7C84]">
              {product.description || "توضیحات این محصول هنوز ثبت نشده است."}
            </p>

            <div
              className={`mt-6 flex items-center gap-3 rounded-2xl border p-4 ${
                isAvailable
                  ? "border-[#E8DCE7] bg-[#FBF7FA]"
                  : "border-[#F2DDE3] bg-[#FFF6F8]"
              }`}
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  isAvailable
                    ? "bg-[#F1E7F0] text-[#98718D]"
                    : "bg-[#FCE9EF] text-[#BD7187]"
                }`}
              >
                <Package size={22} />
              </div>

              <div>
                <p
                  className={`text-sm font-bold ${
                    isAvailable ? "text-[#86657D]" : "text-[#B45F78]"
                  }`}
                >
                  {isAvailable ? "موجود در انبار" : "ناموجود"}
                </p>

                <p className="mt-1 text-xs text-[#A38E97]">
                  {isAvailable
                    ? `${formatPrice(stock)} عدد موجود`
                    : "در حال حاضر امکان سفارش این محصول وجود ندارد."}
                </p>
              </div>

              {isAvailable && (
                <span className="mr-auto flex h-2.5 w-2.5 rounded-full bg-[#C97891] ring-4 ring-[#F9EEF2]" />
              )}
            </div>

            <div className="mt-6 rounded-2xl border border-[#F0DCE4] bg-[#FFFAFC] p-5 sm:p-6">
              <p className="text-xs font-medium text-[#A38E97]">
                قیمت هر واحد
              </p>

              {discountPercent > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span className="rounded-lg bg-[#A95773] px-3 py-1.5 text-xs font-bold text-white">
                    {formatPrice(discountPercent)}٪ تخفیف
                  </span>

                  <span className="text-sm text-[#BDAAB1] line-through">
                    {formatPrice(originalPrice)} تومان
                  </span>
                </div>
              )}

              <p className="mt-3 text-[27px] font-black tracking-tight text-[#B96882] sm:text-[32px]">
                {formatPrice(discountedPrice)}
                <span className="mr-2 text-xs font-bold text-[#A38E97]">
                  تومان
                </span>
              </p>

              <p className="mt-3 text-[10px] text-[#B29DA6]">
                قیمت بر اساس اطلاعات ثبت‌شده محصول
              </p>
            </div>

            {isAvailable && (
              <>
                <div className="mt-7 flex items-center justify-between gap-3">
                  <span className="text-sm font-bold text-[#604B54]">
                    تعداد سفارش
                  </span>

                  <div className="flex items-center gap-5 rounded-xl border border-[#F0E1E7] bg-white px-3 py-2">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      className="text-[#B96882] transition hover:text-[#A95773] disabled:opacity-30"
                      aria-label="کاهش تعداد"
                    >
                      <Minus size={19} />
                    </button>

                    <span className="min-w-8 text-center font-black text-[#49343D]">
                      {formatPrice(quantity)}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((q) => Math.min(stock, q + 1))
                      }
                      disabled={quantity >= stock}
                      className="text-[#B96882] transition hover:text-[#A95773] disabled:opacity-30"
                      aria-label="افزایش تعداد"
                    >
                      <Plus size={19} />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-[#F9EEF2] p-4 sm:p-5">
                  <span className="text-sm font-bold text-[#806B74]">
                    مبلغ کل سفارش
                  </span>

                  <span className="text-lg font-black text-[#A95773] sm:text-xl">
                    {formatPrice(totalPrice)}
                    <span className="mr-1 text-[10px] font-bold">تومان</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={addToCart}
                  disabled={!authChecked || Boolean(authError)}
                  className="mt-5 flex w-full items-center justify-center gap-3 rounded-2xl bg-[#C97891] py-4 font-bold text-white shadow-[0_8px_20px_rgba(201,120,145,0.22)] transition duration-200 hover:bg-[#B96882] hover:shadow-[0_10px_24px_rgba(185,104,130,0.28)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <ShoppingCart size={21} />
                  افزودن به سبد خرید
                </button>

                {authError && (
                  <p className="mt-3 text-center text-sm text-[#B96882]">
                    {authError}
                  </p>
                )}

                {added && (
                  <p className="mt-4 flex items-center justify-center gap-2 text-sm font-bold text-[#8B7185]">
                    <CheckCircle size={18} />
                    محصول به سبد خرید اضافه شد.
                  </p>
                )}
              </>
            )}

            <div className="mt-7 border-t border-[#F3E8EC] pt-5">
              <div className="flex items-center gap-3 text-xs text-[#927D86]">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F9EEF2] text-[#C97891]">
                  <Store size={19} />
                </div>
                خرید عمده از خونه تولد
              </div>
            </div>
          </section>
        </div>
      </div>

      {showLoginMessage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#39232D]/45 px-4 backdrop-blur-[3px]"
          onClick={() => setShowLoginMessage(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-message-title"
            className="relative w-full max-w-md rounded-[26px] border border-[#F0E1E7] bg-white p-7 text-center shadow-[0_20px_70px_rgba(70,35,50,0.18)]"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowLoginMessage(false)}
              className="absolute left-4 top-4 rounded-full p-2 text-[#A38E97] transition hover:bg-[#F9EEF2] hover:text-[#A95773]"
              aria-label="بستن پیام"
            >
              <X size={20} />
            </button>

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F9EEF2] text-[#B96882]">
              <LockKeyhole size={29} />
            </div>

            <h2
              id="login-message-title"
              className="mt-5 text-xl font-black text-[#49343D]"
            >
              برای خرید وارد سایت شوید
            </h2>

            <p className="mt-3 text-sm leading-8 text-[#927D86]">
              برای افزودن محصول به سبد خرید، ابتدا وارد حساب کاربری شوید یا
              ثبت‌نام کنید.
            </p>

            <Link
              href={`/login?redirect=${encodeURIComponent(`/products/${product._id}`)}`}
              className="mt-6 flex w-full items-center justify-center rounded-xl bg-[#C97891] py-3.5 font-bold text-white transition hover:bg-[#A95773]"
            >
              ورود به حساب کاربری
            </Link>

            <Link
              href={`/register?redirect=${encodeURIComponent(`/products/${product._id}`)}`}
              className="mt-3 flex w-full items-center justify-center rounded-xl border border-[#E8C8D3] bg-[#FFFAFC] py-3.5 font-bold text-[#B96882] transition hover:bg-[#F9EEF2]"
            >
              ثبت‌نام فروشگاه
            </Link>

            <button
              type="button"
              onClick={() => setShowLoginMessage(false)}
              className="mt-3 w-full rounded-xl py-3 text-sm font-semibold text-[#A38E97] transition hover:bg-[#FAF6F8]"
            >
              فعلاً نه
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
