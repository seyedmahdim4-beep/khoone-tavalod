
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Package,
  ArrowRight,
  MapPin,
  CalendarDays,
  CreditCard,
} from "lucide-react";

function formatPrice(price) {
  return new Intl.NumberFormat("fa-IR").format(price || 0);
}

const statusLabels = {
  pending: "در انتظار بررسی",
  confirmed: "تأیید شده",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال شده",
  delivered: "تحویل داده شده",
  cancelled: "لغو شده",
};

const paymentLabels = {
  pending: "در انتظار پرداخت",
  paid: "پرداخت شده",
  failed: "پرداخت ناموفق",
};

export default function OrderDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchOrder() {
      try {
        const response = await fetch(`/api/orders/${params.id}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "دریافت سفارش ناموفق بود.");
        }

        setOrder(data.order);
      } catch (err) {
        setError(err.message || "خطا در دریافت سفارش.");
      } finally {
        setLoading(false);
      }
    }

    if (params.id) {
      fetchOrder();
    }
  }, [params.id]);

  if (loading) {
    return (
      <main className="py-20 text-center text-gray-500">
        در حال دریافت اطلاعات سفارش...
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <Package size={55} className="mx-auto text-pink-300" />
        <p className="mt-5 text-gray-600">
          {error || "سفارش پیدا نشد."}
        </p>
        <button
          onClick={() => router.push("/orders")}
          className="mt-5 rounded-xl bg-pink-600 px-6 py-3 font-bold text-white"
        >
          بازگشت به سفارش‌ها
        </button>
      </main>
    );
  }

  const address = order.shippingAddress || {};

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <Link
        href="/orders"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-pink-600"
      >
        <ArrowRight size={18} />
        بازگشت به سفارش‌های من
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-black text-gray-800">
          جزئیات سفارش
        </h1>
        <p className="mt-2 text-sm text-gray-500" dir="ltr">
          {order.orderNumber}
        </p>
      </div>

      <div className="space-y-5">
        <section className="rounded-2xl border border-pink-100 bg-white p-5">
          <h2 className="mb-4 font-bold text-gray-800">
            وضعیت سفارش
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-pink-50 p-4">
              <p className="text-sm text-gray-500">وضعیت سفارش</p>
              <p className="mt-2 font-bold text-pink-600">
                {statusLabels[order.status] || order.status}
              </p>
            </div>

            <div className="rounded-xl bg-pink-50 p-4">
              <p className="text-sm text-gray-500">وضعیت پرداخت</p>
              <p className="mt-2 font-bold text-pink-600">
                {paymentLabels[order.paymentStatus] || "نامشخص"}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-pink-100 bg-white p-5">
          <h2 className="mb-4 flex items-center gap-2 font-bold text-gray-800">
            <Package size={20} className="text-pink-600" />
            محصولات سفارش
          </h2>

          <div className="space-y-4">
            {order.items?.map((item, index) => (
              <div
                key={`${item.productId}-${index}`}
                className="flex items-center justify-between gap-3 border-b border-gray-100 pb-4 last:border-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="font-bold text-gray-800">
                    {item.name}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {formatPrice(item.price)} تومان ×{" "}
                    {formatPrice(item.quantity)}
                  </p>
                </div>

                <p className="shrink-0 font-bold text-pink-600">
                  {formatPrice(item.price * item.quantity)} تومان
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-5">
            <span className="font-bold text-gray-700">
              مبلغ کل سفارش
            </span>
            <span className="text-lg font-black text-pink-600">
              {formatPrice(order.totalAmount)} تومان
            </span>
          </div>
        </section>

        <section className="rounded-2xl border border-pink-100 bg-white p-5">
          <h2 className="mb-4 flex items-center gap-2 font-bold text-gray-800">
            <MapPin size={20} className="text-pink-600" />
            نشانی تحویل
          </h2>

          <p className="text-sm leading-8 text-gray-600">
            {address.storeName}
            <br />
            {address.phone}
            <br />
            {address.province}، {address.city}
            <br />
            {address.address}
          </p>
        </section>

        <section className="rounded-2xl border border-pink-100 bg-white p-5">
          <h2 className="mb-4 font-bold text-gray-800">
            اطلاعات پرداخت و ثبت سفارش
          </h2>

          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-gray-500">
                <CreditCard size={18} />
                روش پرداخت
              </span>
              <span className="font-bold text-gray-800">
                {order.paymentMethod === "online" ? "آنلاین" : "حضوری"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-gray-500">
                <CalendarDays size={18} />
                تاریخ ثبت سفارش
              </span>
              <span className="font-bold text-gray-800">
                {new Date(order.createdAt).toLocaleDateString("fa-IR")}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-gray-500">شماره سفارش</span>
              <span className="font-bold text-gray-800" dir="ltr">
                {order.orderNumber}
              </span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
