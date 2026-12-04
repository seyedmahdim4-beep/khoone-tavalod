
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Package,
  ShoppingBag,
  MapPin,
} from "lucide-react";

function formatPrice(price) {
  return new Intl.NumberFormat("fa-IR").format(
    Number(price) || 0
  );
}

export default function OrderSuccessPage() {
  const [order, setOrder] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedOrder = localStorage.getItem("khone-last-order");

      if (savedOrder) {
        setOrder(JSON.parse(savedOrder));
      }
    } catch (error) {
      console.error("Order loading error:", error);
    } finally {
      setLoaded(true);
    }
  }, []);

  if (!loaded) {
    return (
      <main className="py-20 text-center text-gray-500">
        در حال دریافت اطلاعات سفارش...
      </main>
    );
  }

  if (!order || !order.orderNumber) {
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="text-gray-600">
          اطلاعات سفارش پیدا نشد.
        </p>

        <Link
          href="/products"
          className="mt-5 inline-block text-pink-600"
        >
          مشاهده محصولات
        </Link>
      </main>
    );
  }

  const statusLabels = {
    pending: "در انتظار بررسی",
    confirmed: "تأیید شده",
    processing: "در حال آماده‌سازی",
    shipped: "ارسال شده",
    delivered: "تحویل داده شده",
    cancelled: "لغو شده",
  };

  const paymentStatusLabels = {
    pending: "در انتظار پرداخت",
    paid: "پرداخت شده",
    failed: "پرداخت ناموفق",
  };

  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <div className="rounded-3xl border border-pink-100 bg-white p-7 text-center shadow-sm">
        <CheckCircle2
          size={64}
          className="mx-auto text-green-500"
        />

        <h1 className="mt-5 text-2xl font-black text-gray-800">
          سفارش شما با موفقیت ثبت شد
        </h1>

        <p className="mt-3 text-sm leading-7 text-gray-500">
          سفارش شما در سیستم خونه تولد ثبت شد.
          برای پیگیری وضعیت سفارش، شماره سفارش خود را نگه دارید.
        </p>

        <div className="mt-7 rounded-2xl bg-pink-50 p-5 text-right">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-gray-500">شماره سفارش</span>
            <span className="font-bold" dir="ltr">
              {order.orderNumber}
            </span>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 text-sm">
            <span className="text-gray-500">مبلغ نهایی</span>
            <span className="font-black text-pink-600">
              {formatPrice(order.total)} تومان
            </span>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 text-sm">
            <span className="text-gray-500">روش پرداخت</span>
            <span className="font-semibold">
              {order.paymentMethod === "online"
                ? "آنلاین"
                : "حضوری"}
            </span>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 text-sm">
            <span className="text-gray-500">وضعیت سفارش</span>
            <span className="font-semibold">
              {statusLabels[order.status] || "ثبت شده"}
            </span>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 text-sm">
            <span className="text-gray-500">وضعیت پرداخت</span>
            <span className="font-semibold">
              {paymentStatusLabels[order.paymentStatus] ||
                "در انتظار پرداخت"}
            </span>
          </div>
        </div>

        {order.address && (
          <div className="mt-5 rounded-2xl border border-pink-100 p-5 text-right">
            <div className="mb-3 flex items-center gap-2 font-bold text-gray-800">
              <MapPin size={19} className="text-pink-600" />
              نشانی تحویل
            </div>

            <p className="text-sm leading-7 text-gray-600">
              {order.address.province}، {order.address.city}
              <br />
              {order.address.fullAddress}
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3">
          <Link
            href="/products"
            className="flex items-center justify-center gap-2 rounded-xl bg-pink-600 py-3 font-bold text-white hover:bg-pink-700"
          >
            <ShoppingBag size={19} />
            ادامه خرید
          </Link>

          <Link
            href="/"
            className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 py-3 text-sm font-semibold text-gray-600"
          >
            <Package size={19} />
            بازگشت به صفحه اصلی
          </Link>
        </div>
      </div>
    </main>
  );
}
