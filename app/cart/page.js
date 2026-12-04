
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  ArrowLeft,
  ShoppingBag,
  LockKeyhole,
  X,
  TicketPercent,
} from "lucide-react";

function formatPrice(price) {
  return new Intl.NumberFormat("fa-IR").format(Number(price) || 0);
}

export default function CartPage() {
  const [cart, setCart] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [authError, setAuthError] = useState("");
  const [showLoginMessage, setShowLoginMessage] = useState(false);

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponError, setCouponError] = useState(false);
  const [couponLoading, setCouponLoading] = useState(false);

  useEffect(() => {
    async function loadCart() {
      try {
        const savedCart = JSON.parse(
          localStorage.getItem("khone-cart") || "[]"
        );

        const updatedCart = await Promise.all(
          savedCart.map(async (item) => {
            try {
              const response = await fetch(`/api/products/${item.id}`);
              const data = await response.json();

              if (!response.ok || !data.success) {
                return { ...item, available: false, stock: 0 };
              }

              const product = data.product;
              const discountPercent = Math.min(
                99,
                Math.max(0, Number(product.discountPercent) || 0)
              );

              const originalPrice = Number(product.price) || 0;
              const discountedPrice = Math.round(
                originalPrice * (100 - discountPercent) / 100
              );

              return {
                ...item,
                id: String(product._id),
                name: product.name,
                originalPrice,
                discountPercent,
                price: discountedPrice,
                emoji: product.emoji || "📦",
                stock: Number(product.stock) || 0,
                available: Number(product.stock) > 0,
                quantity: Math.min(
                  Math.max(1, Number(item.quantity) || 1),
                  Number(product.stock) > 0 ? Number(product.stock) : 1
                ),
              };
            } catch {
              return { ...item, available: false, stock: 0 };
            }
          })
        );

        setCart(updatedCart);
      } catch (error) {
        console.error("Cart loading error:", error);
        setCart([]);
      } finally {
        setLoaded(true);
      }
    }

    loadCart();
  }, []);

  useEffect(() => {
    async function checkLogin() {
      try {
        const response = await fetch("/api/auth/me");
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "بررسی ورود ناموفق بود.");
        }

        setIsLoggedIn(Boolean(data.isLoggedIn));
      } catch (error) {
        setAuthError(error.message || "خطا در بررسی وضعیت ورود.");
      } finally {
        setAuthChecked(true);
      }
    }

    checkLogin();
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem("khone-cart", JSON.stringify(cart));

      // به‌روزرسانی فوری نشانگر سبد خرید در هدر
      window.dispatchEvent(new Event("cartUpdated"));
    }
  }, [cart, loaded]);

  function clearAppliedCoupon() {
    setAppliedCoupon(null);
    setCouponMessage("");
    setCouponError(false);
    localStorage.removeItem("khone-coupon-code");
  }

  function updateQuantity(id, amount) {
    clearAppliedCoupon();

    setCart((current) =>
      current.map((item) =>
        item.id === id && item.available
          ? {
              ...item,
              quantity: Math.min(
                item.stock,
                Math.max(1, item.quantity + amount)
              ),
            }
          : item
      )
    );
  }

  function removeItem(id) {
    clearAppliedCoupon();
    setCart((current) => current.filter((item) => item.id !== id));
  }

  const availableItems = cart.filter((item) => item.available);

  const subtotal = availableItems.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0
  );

  const couponIsValid =
    appliedCoupon &&
    Math.round(Number(appliedCoupon.subtotalAmount)) ===
      Math.round(subtotal);

  const discount = couponIsValid
    ? Math.min(Number(appliedCoupon.discountAmount) || 0, subtotal)
    : 0;

  const total = Math.max(0, subtotal - discount);

  async function applyCoupon() {
    const code = couponCode.trim().toUpperCase();

    if (!code) {
      setCouponError(true);
      setCouponMessage("لطفاً کد تخفیف را وارد کن.");
      return;
    }

    if (!authChecked) {
      setCouponError(true);
      setCouponMessage("لطفاً کمی صبر کن...");
      return;
    }

    if (!isLoggedIn) {
      setShowLoginMessage(true);
      return;
    }

    if (availableItems.length === 0) {
      setCouponError(true);
      setCouponMessage("سبد خرید محصول قابل سفارش ندارد.");
      return;
    }

    setCouponLoading(true);
    setCouponMessage("");
    setCouponError(false);

    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code,
          items: availableItems.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "این کد تخفیف معتبر نیست.");
      }

      setAppliedCoupon({
        code: data.coupon.code,
        discountAmount: Number(data.discountAmount) || 0,
        subtotalAmount: Number(data.subtotalAmount) || 0,
        totalAmount: Number(data.totalAmount) || 0,
      });

      setCouponCode(data.coupon.code);
      setCouponMessage("کد تخفیف با موفقیت اعمال شد.");
      setCouponError(false);

      localStorage.setItem("khone-coupon-code", data.coupon.code);
    } catch (error) {
      setAppliedCoupon(null);
      localStorage.removeItem("khone-coupon-code");
      setCouponError(true);
      setCouponMessage(error.message || "خطا در بررسی کد تخفیف.");
    } finally {
      setCouponLoading(false);
    }
  }

  function removeCoupon() {
    clearAppliedCoupon();
    setCouponCode("");
  }

  function continueToCheckout() {
    if (!authChecked || authError) return;

    if (!isLoggedIn) {
      setShowLoginMessage(true);
      return;
    }

    if (appliedCoupon && !couponIsValid) {
      clearAppliedCoupon();
    }

    window.location.href = "/checkout";
  }

  const inputClass =
    "w-full rounded-xl border border-[#EAD5DE] bg-white px-4 py-3 text-sm text-[#604B54] outline-none transition placeholder:text-[#B9A5AD] focus:border-[#C97891] focus:ring-2 focus:ring-[#F6E7ED]";

  const buttonClass =
    "rounded-xl bg-[#C97891] px-5 py-3 font-bold text-white transition hover:bg-[#A95773] disabled:cursor-not-allowed disabled:bg-gray-300";

  if (!loaded) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-[#FFFAFC]">
        <p className="text-sm font-semibold text-[#A95773]">
          در حال بررسی سبد خرید...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FFFAFC] px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <div className="mb-2 flex items-center gap-2 text-xs text-[#A38E97]">
            <Link href="/" className="transition hover:text-[#C97891]">
              خونه تولد
            </Link>
            <span>/</span>
            <span className="font-semibold text-[#C97891]">سبد خرید</span>
          </div>

          <h1 className="text-2xl font-black text-[#604B54] sm:text-3xl">
            سبد خرید من
          </h1>

          <p className="mt-2 text-sm text-[#A38E97]">
            محصولات انتخاب‌شده برای سفارش
          </p>
        </div>

        {cart.length === 0 ? (
          <div className="rounded-3xl border border-[#F0E1E7] bg-white px-5 py-16 text-center shadow-sm">
            <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-[#F9EEF2]">
              <ShoppingCart size={45} className="text-[#C97891]" />
            </div>

            <h2 className="text-xl font-black text-[#604B54]">
              سبد خریدت خالیه!
            </h2>

            <p className="mt-3 text-sm text-[#A38E97]">
              هنوز محصولی به سبد خرید اضافه نکردی.
            </p>

            <Link
              href="/products"
              className={`mt-7 inline-flex items-center gap-2 ${buttonClass}`}
            >
              مشاهده محصولات
              <ArrowLeft size={17} />
            </Link>
          </div>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_350px]">
            <section className="space-y-4">
              {cart.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[#F0E1E7] bg-white p-4 shadow-sm transition hover:border-[#E8C8D3] sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="flex h-24 w-24 shrink-0 items-center justify-center self-center rounded-2xl bg-[#F9EEF2] text-5xl sm:self-auto">
                      {item.emoji || "📦"}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h2 className="font-bold text-[#604B54]">
                        {item.name}
                      </h2>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {item.discountPercent > 0 && (
                          <>
                            <span className="rounded-full bg-[#FCE8ED] px-2.5 py-1 text-xs font-bold text-[#B96882]">
                              {formatPrice(item.discountPercent)}٪ تخفیف
                            </span>

                            <span className="text-xs text-[#B9A5AD] line-through">
                              {formatPrice(item.originalPrice)} تومان
                            </span>
                          </>
                        )}

                        <span className="text-sm font-bold text-[#B96882]">
                          {formatPrice(item.price)} تومان
                        </span>
                      </div>

                      {!item.available && (
                        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-500">
                          این محصول دیگر موجود نیست یا قابل سفارش نیست.
                        </p>
                      )}

                      {item.available && (
                        <>
                          <p className="mt-3 text-xs text-[#A38E97]">
                            موجودی: {formatPrice(item.stock)} عدد
                          </p>

                          <div className="mt-3 inline-flex items-center gap-3 rounded-xl border border-[#F0E1E7] bg-[#FFFAFC] p-1">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, -1)}
                              disabled={item.quantity <= 1}
                              className="rounded-lg p-2 text-[#B96882] transition hover:bg-[#F9EEF2] disabled:opacity-30"
                              aria-label="کاهش تعداد"
                            >
                              <Minus size={16} />
                            </button>

                            <span className="min-w-7 text-center text-sm font-bold text-[#604B54]">
                              {formatPrice(item.quantity)}
                            </span>

                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, 1)}
                              disabled={item.quantity >= item.stock}
                              className="rounded-lg p-2 text-[#B96882] transition hover:bg-[#F9EEF2] disabled:opacity-30"
                              aria-label="افزایش تعداد"
                            >
                              <Plus size={16} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-[#F7EDF1] pt-3 sm:flex-col sm:items-end sm:gap-5 sm:border-0 sm:pt-0">
                      <p className="font-black text-[#604B54]">
                        {formatPrice(item.price * item.quantity)} تومان
                      </p>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-[#C66F7D] transition hover:bg-red-50"
                      >
                        <Trash2 size={15} />
                        حذف محصول
                      </button>
                    </div>
                  </div>
                </article>
              ))}

              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-[#B96882] transition hover:bg-[#F9EEF2]"
              >
                <ShoppingBag size={17} />
                ادامه خرید
              </Link>
            </section>

            <aside className="rounded-2xl border border-[#F0E1E7] bg-white p-5 shadow-sm sm:p-6 lg:sticky lg:top-24">
              <h2 className="text-lg font-black text-[#604B54]">
                خلاصه سفارش
              </h2>

              <div className="my-5 space-y-3 text-sm">
                <div className="flex justify-between text-[#806B74]">
                  <span>محصولات قابل سفارش</span>
                  <span className="font-bold text-[#604B54]">
                    {formatPrice(availableItems.length)} محصول
                  </span>
                </div>

                <div className="flex justify-between text-[#806B74]">
                  <span>مجموع تعداد</span>
                  <span className="font-bold text-[#604B54]">
                    {formatPrice(
                      availableItems.reduce(
                        (sum, item) => sum + item.quantity,
                        0
                      )
                    )}
                  </span>
                </div>
              </div>

              <div className="my-5 border-t border-[#F0E1E7]" />

              <div className="rounded-2xl border border-[#F0E1E7] bg-[#FFFAFC] p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#604B54]">
                  <TicketPercent size={19} className="text-[#C97891]" />
                  کد تخفیف داری؟
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(event) => {
                      setCouponCode(event.target.value.toUpperCase());

                      if (appliedCoupon) clearAppliedCoupon();

                      setCouponMessage("");
                    }}
                    placeholder="کد تخفیف"
                    dir="ltr"
                    className="min-w-0 flex-1 rounded-xl border border-[#EAD5DE] bg-white px-3 py-2.5 text-center text-sm font-bold text-[#604B54] outline-none focus:border-[#C97891]"
                  />

                  <button
                    type="button"
                    onClick={applyCoupon}
                    disabled={couponLoading || !couponCode.trim()}
                    className="shrink-0 rounded-xl bg-[#C97891] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#A95773] disabled:cursor-not-allowed disabled:bg-gray-300"
                  >
                    {couponLoading ? "..." : "اعمال"}
                  </button>
                </div>

                {couponMessage && (
                  <p
                    className={`mt-3 text-xs font-semibold ${
                      couponError ? "text-red-500" : "text-green-600"
                    }`}
                  >
                    {couponMessage}
                  </p>
                )}

                {appliedCoupon && (
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="mt-3 text-xs font-bold text-red-500 transition hover:text-red-700"
                  >
                    حذف کد تخفیف
                  </button>
                )}
              </div>

              <div className="my-5 space-y-3 text-sm">
                <div className="flex justify-between gap-2 text-[#806B74]">
                  <span>مبلغ محصولات</span>
                  <span>{formatPrice(subtotal)} تومان</span>
                </div>

                {discount > 0 && (
                  <div className="flex justify-between gap-2 font-bold text-green-600">
                    <span>تخفیف ({appliedCoupon.code})</span>
                    <span>{formatPrice(discount)} تومان</span>
                  </div>
                )}
              </div>

              <div className="my-5 border-t border-[#F0E1E7]" />

              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#604B54]">
                  مبلغ نهایی
                </span>

                <span className="text-lg font-black text-[#B96882]">
                  {formatPrice(total)} تومان
                </span>
              </div>

              <button
                type="button"
                onClick={continueToCheckout}
                disabled={
                  availableItems.length === 0 ||
                  !authChecked ||
                  Boolean(authError)
                }
                className={`mt-6 flex w-full items-center justify-center gap-2 ${buttonClass}`}
              >
                ادامه و ثبت سفارش
                <ArrowLeft size={18} />
              </button>

              {authError && (
                <p className="mt-3 text-center text-xs text-red-500">
                  {authError}
                </p>
              )}

              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-[#A38E97]">
                <LockKeyhole size={14} />
                خرید امن از خونه تولد
              </div>
            </aside>
          </div>
        )}
      </div>

      {showLoginMessage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#3D2730]/50 px-4 backdrop-blur-sm"
          onClick={() => setShowLoginMessage(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-login-title"
            className="relative w-full max-w-md rounded-3xl border border-[#F0E1E7] bg-white p-7 text-center shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowLoginMessage(false)}
              className="absolute left-4 top-4 rounded-full p-2 text-[#A38E97] transition hover:bg-[#F9EEF2]"
              aria-label="بستن پیام"
            >
              <X size={20} />
            </button>

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F9EEF2] text-[#C97891]">
              <LockKeyhole size={30} />
            </div>

            <h2
              id="cart-login-title"
              className="mt-5 text-xl font-black text-[#604B54]"
            >
              برای ثبت سفارش وارد سایت شوید
            </h2>

            <p className="mt-3 text-sm leading-7 text-[#A38E97]">
              برای ادامه خرید و ثبت سفارش، ابتدا وارد حساب کاربری خود شوید یا
              ثبت‌نام کنید. محصولات سبد خریدت حفظ می‌شوند.
            </p>

            <Link
              href={`/login?redirect=${encodeURIComponent("/cart")}`}
              className={`mt-6 flex w-full items-center justify-center ${buttonClass}`}
            >
              ورود / ثبت‌نام
            </Link>

            <Link
              href={`/register?redirect=${encodeURIComponent("/cart")}`}
              className="mt-3 flex w-full items-center justify-center rounded-xl border border-[#E8C8D3] py-3 font-bold text-[#B96882] transition hover:bg-[#F9EEF2]"
            >
              ثبت‌نام فروشگاه
            </Link>

            <button
              type="button"
              onClick={() => setShowLoginMessage(false)}
              className="mt-3 w-full rounded-xl border border-[#F0E1E7] py-3 text-sm font-semibold text-[#806B74] transition hover:bg-[#FFFAFC]"
            >
              فعلاً نه
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
