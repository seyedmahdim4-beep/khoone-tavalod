
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  MapPin,
  CreditCard,
  Store,
  TicketPercent,
  X,
} from "lucide-react";

function formatPrice(price) {
  return new Intl.NumberFormat("fa-IR").format(Number(price) || 0);
}

function normalizePersian(value) {
  return String(value || "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .trim();
}

export default function CheckoutPage() {
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("online");

  const [address, setAddress] = useState({
    province: "",
    city: "",
    fullAddress: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [couponCode, setCouponCode] = useState("");
  const [couponInfo, setCouponInfo] = useState(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponStatus, setCouponStatus] = useState("idle");

  const [cartLoaded, setCartLoaded] = useState(false);

  const isGolestan =
    normalizePersian(address.province) === "گلستان";

  useEffect(() => {
    try {
      const savedCart = JSON.parse(
        localStorage.getItem("khone-cart") || "[]"
      );

      const savedCoupon =
        localStorage.getItem("khone-coupon-code") || "";

      setCart(Array.isArray(savedCart) ? savedCart : []);
      setCouponCode(savedCoupon);
    } catch {
      setCart([]);
      setCouponCode("");
    } finally {
      setCartLoaded(true);
    }

    async function loadUserInfo() {
      try {
        const response = await fetch("/api/auth/me");
        const data = await response.json();

        if (data.success && data.isLoggedIn && data.user) {
          setAddress({
            province: data.user.province || "",
            city: data.user.city || "",
            fullAddress: data.user.address || "",
          });
        }
      } catch (error) {
        console.error("Load user info error:", error);
      }
    }

    loadUserInfo();
  }, []);

  useEffect(() => {
    if (!isGolestan) {
      setPaymentMethod("online");
    }
  }, [isGolestan]);

  useEffect(() => {
    if (!cartLoaded) return;

    const code = couponCode.trim().toUpperCase();

    if (!code) {
      setCouponInfo(null);
      setCouponMessage("");
      setCouponStatus("idle");
      return;
    }

    if (!cart.length) {
      setCouponInfo(null);
      setCouponMessage("سبد خرید خالی است.");
      setCouponStatus("invalid");
      return;
    }

    let cancelled = false;

    async function validateCoupon() {
      setCouponInfo(null);
      setCouponStatus("checking");
      setCouponMessage("در حال بررسی کد تخفیف...");

      try {
        const response = await fetch("/api/coupons/validate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            code,
            items: cart.map((item) => ({
              productId: String(item.id),
              quantity: Number(item.quantity),
            })),
          }),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "کد تخفیف معتبر نیست."
          );
        }

        if (cancelled) return;

        setCouponInfo({
          code: data.coupon.code,
          discountAmount: Number(data.discountAmount) || 0,
          subtotalAmount: Number(data.subtotalAmount) || 0,
          totalAmount: Number(data.totalAmount) || 0,
        });

        setCouponStatus("valid");
        setCouponMessage("کد تخفیف با موفقیت تأیید شد.");

        localStorage.setItem(
          "khone-coupon-code",
          data.coupon.code
        );
      } catch (err) {
        if (cancelled) return;

        setCouponInfo(null);
        setCouponStatus("invalid");
        setCouponMessage(
          err.message || "بررسی کد تخفیف ناموفق بود."
        );
      }
    }

    validateCoupon();

    return () => {
      cancelled = true;
    };
  }, [cartLoaded, cart, couponCode]);

  const localSubtotal = cart.reduce(
    (sum, item) =>
      sum +
      (Number(item.price) || 0) *
        (Number(item.quantity) || 0),
    0
  );

  const couponIsValid =
    couponStatus === "valid" && Boolean(couponInfo);

  const subtotal = couponIsValid
    ? couponInfo.subtotalAmount
    : localSubtotal;

  const discount = couponIsValid
    ? Math.min(couponInfo.discountAmount, subtotal)
    : 0;

  const total = couponIsValid
    ? couponInfo.totalAmount
    : localSubtotal;

  function removeCoupon() {
    setCouponCode("");
    setCouponInfo(null);
    setCouponMessage("");
    setCouponStatus("idle");

    localStorage.removeItem("khone-coupon-code");
  }

  async function submitOrder(e) {
    e.preventDefault();

    if (!cart.length || loading) return;

    if (
      !address.province.trim() ||
      !address.city.trim() ||
      !address.fullAddress.trim()
    ) {
      setError("لطفاً نشانی تحویل را کامل وارد کنید.");
      return;
    }

    if (paymentMethod === "onsite" && !isGolestan) {
      setError(
        "پرداخت حضوری فقط برای استان گلستان امکان‌پذیر است."
      );
      setPaymentMethod("online");
      return;
    }

    if (couponCode.trim() && !couponIsValid) {
      setError(
        couponStatus === "checking"
          ? "لطفاً تا پایان بررسی کد تخفیف صبر کنید."
          : "کد تخفیف معتبر نیست. آن را حذف کنید یا دوباره از سبد خرید اعمال کنید."
      );
      return;
    }

    setLoading(true);
    setError("");

    try {
      const normalizedItems = new Map();

      for (const item of cart) {
        const productId = String(item.id || "");
        const quantity = Number(item.quantity);

        if (
          !productId ||
          !Number.isInteger(quantity) ||
          quantity < 1
        ) {
          throw new Error(
            "اطلاعات محصولات سبد خرید معتبر نیست."
          );
        }

        normalizedItems.set(
          productId,
          (normalizedItems.get(productId) || 0) + quantity
        );
      }

      const requestData = {
        items: Array.from(normalizedItems.entries())
          .map(([productId, quantity]) => ({
            productId,
            quantity,
          }))
          .sort((a, b) =>
            a.productId.localeCompare(b.productId)
          ),

        paymentMethod,

        address: {
          province: address.province.trim(),
          city: address.city.trim(),
          fullAddress: address.fullAddress.trim(),
        },

        couponCode: couponIsValid
          ? couponInfo.code
          : "",
      };

      const requestFingerprint = JSON.stringify(requestData);

      let idempotencyKey = localStorage.getItem(
        "khone-pending-order-key"
      );

      const previousFingerprint = localStorage.getItem(
        "khone-pending-order-data"
      );

      if (
        !idempotencyKey ||
        previousFingerprint !== requestFingerprint
      ) {
        idempotencyKey = crypto.randomUUID();

        localStorage.setItem(
          "khone-pending-order-key",
          idempotencyKey
        );

        localStorage.setItem(
          "khone-pending-order-data",
          requestFingerprint
        );
      }

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...requestData,
          idempotencyKey,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "ثبت سفارش انجام نشد."
        );
      }

      localStorage.setItem(
        "khone-last-order",
        JSON.stringify({
          id: data.order.id,
          orderNumber: data.order.orderNumber,
          total: data.order.totalAmount,
          paymentMethod,
          address,
          status: data.order.status,
          paymentStatus: data.order.paymentStatus,
          createdAt: new Date().toISOString(),
        })
      );

      localStorage.setItem("khone-cart", "[]");
      localStorage.removeItem("khone-coupon-code");
      localStorage.removeItem("khone-pending-order-key");
      localStorage.removeItem("khone-pending-order-data");

      window.location.href = "/checkout/success";
    } catch (err) {
      setError(err.message || "خطا در ثبت سفارش.");
      setLoading(false);
    }
  }

  if (!cartLoaded) {
    return (
      <main className="py-20 text-center text-gray-500">
        در حال آماده‌سازی سفارش...
      </main>
    );
  }

  if (!cart.length) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-2xl font-black">
          سبد خرید شما خالی است
        </h1>

        <Link
          href="/products"
          className="mt-6 inline-block rounded-xl bg-pink-600 px-6 py-3 text-white"
        >
          مشاهده محصولات
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <Link
        href="/cart"
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-pink-600"
      >
        <ArrowRight size={18} />
        بازگشت به سبد خرید
      </Link>

      <h1 className="mb-8 text-2xl font-black text-gray-800">
        تکمیل سفارش
      </h1>

      <form
        onSubmit={submitOrder}
        className="grid gap-6 md:grid-cols-3"
      >
        <div className="space-y-6 md:col-span-2">
          <section className="rounded-2xl border border-pink-100 bg-white p-5">
            <div className="mb-5 flex items-center gap-2">
              <MapPin className="text-pink-600" />
              <h2 className="font-bold">
                نشانی تحویل سفارش
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <input
                required
                placeholder="استان"
                value={address.province}
                onChange={(e) =>
                  setAddress({
                    ...address,
                    province: e.target.value,
                  })
                }
                className="rounded-xl border border-gray-200 bg-transparent p-3 outline-none focus:border-pink-400"
              />

              <input
                required
                placeholder="شهر"
                value={address.city}
                onChange={(e) =>
                  setAddress({
                    ...address,
                    city: e.target.value,
                  })
                }
                className="rounded-xl border border-gray-200 bg-transparent p-3 outline-none focus:border-pink-400"
              />

              <textarea
                required
                placeholder="نشانی کامل، پلاک، واحد و کد پستی"
                value={address.fullAddress}
                onChange={(e) =>
                  setAddress({
                    ...address,
                    fullAddress: e.target.value,
                  })
                }
                className="min-h-28 rounded-xl border border-gray-200 bg-transparent p-3 outline-none focus:border-pink-400 sm:col-span-2"
              />
            </div>
          </section>

          {/* روش پرداخت */}
          <section className="rounded-2xl border border-pink-100 bg-white p-5">
            <h2 className="mb-5 font-bold">
              روش پرداخت
            </h2>

            <label className="mb-3 flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 p-4">
              <input
                type="radio"
                name="payment"
                value="online"
                checked={paymentMethod === "online"}
                onChange={() => setPaymentMethod("online")}
                className="accent-pink-600"
              />

              <CreditCard className="text-pink-600" />

              <span className="text-sm font-semibold">
                پرداخت آنلاین
              </span>
            </label>

            <div className="rounded-xl border border-gray-200 p-4">
              <label
                className={`flex items-center gap-3 ${
                  isGolestan
                    ? "cursor-pointer"
                    : "cursor-not-allowed opacity-60"
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value="onsite"
                  checked={paymentMethod === "onsite"}
                  disabled={!isGolestan}
                  onChange={() => setPaymentMethod("onsite")}
                  className="accent-pink-600"
                />

                <Store className="text-pink-600" />

                <span className="text-sm font-semibold">
                  پرداخت حضوری
                </span>
              </label>

              <p className="mt-2 pr-7 text-xs text-gray-500">
                پرداخت حضوری فقط در استان گلستان مجاز می‌باشد.
              </p>
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-pink-100 bg-white p-5">
          <h2 className="mb-4 font-bold">
            خلاصه سفارش
          </h2>

          <div className="space-y-3">
            {cart.map((item) => (
              <div
                key={item.id}
                className="flex justify-between gap-3 text-sm"
              >
                <span className="text-gray-600">
                  {item.name} × {formatPrice(item.quantity)}
                </span>

                <span className="shrink-0 font-semibold">
                  {formatPrice(item.price * item.quantity)} تومان
                </span>
              </div>
            ))}
          </div>

          <div className="my-5 border-t border-gray-100 pt-4">
            <div className="mb-3 flex items-center gap-2 text-sm text-gray-600">
              <TicketPercent
                size={18}
                className="text-pink-600"
              />
              کد تخفیف
            </div>

            {couponCode ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <p
                    className="text-sm font-bold text-gray-800"
                    dir="ltr"
                  >
                    {couponCode}
                  </p>

                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="flex items-center gap-1 text-xs text-red-500"
                  >
                    <X size={14} />
                    حذف
                  </button>
                </div>

                <p
                  className={`mt-2 text-xs ${
                    couponStatus === "valid"
                      ? "text-green-600"
                      : couponStatus === "invalid"
                      ? "text-red-500"
                      : "text-amber-600"
                  }`}
                >
                  {couponMessage}
                </p>
              </>
            ) : (
              <p className="text-xs text-gray-500">
                کد تخفیفی برای این سفارش ثبت نشده است.
              </p>
            )}
          </div>

          <div className="my-5 space-y-3 border-t border-gray-100 pt-4">
            <div className="flex justify-between gap-2 text-sm text-gray-600">
              <span>مبلغ محصولات</span>
              <span>{formatPrice(subtotal)} تومان</span>
            </div>

            {discount > 0 && (
              <div className="flex justify-between gap-2 text-sm font-bold text-green-600">
                <span>میزان تخفیف</span>
                <span>{formatPrice(discount)} تومان</span>
              </div>
            )}

            <div className="flex justify-between gap-2 border-t border-gray-100 pt-3">
              <span className="font-bold text-gray-800">
                مبلغ نهایی
              </span>

              <span className="text-xl font-black text-pink-600">
                {formatPrice(total)} تومان
              </span>
            </div>
          </div>

          {error && (
            <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={
              loading ||
              (Boolean(couponCode.trim()) && !couponIsValid)
            }
            className="w-full rounded-xl bg-pink-600 py-3 font-bold text-white transition hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? "در حال ثبت سفارش..."
              : couponStatus === "checking"
              ? "در حال بررسی کد تخفیف..."
              : "ثبت سفارش"}
          </button>
        </aside>
      </form>
    </main>
  );
}
