
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Package, ShoppingBag, Clock, ChevronLeft } from "lucide-react";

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

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchOrders() {
      try {
        const response = await fetch("/api/orders");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "دریافت سفارش‌ها ناموفق بود.");
        }

        setOrders(data.orders || []);
      } catch (err) {
        setError(err.message || "خطا در دریافت سفارش‌ها.");
      } finally {
        setLoading(false);
      }
    }

    fetchOrders();
  }, []);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-black text-gray-800">
          سفارش‌های من
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          فهرست سفارش‌هایی که در خونه تولد ثبت کرده‌اید.
        </p>
      </div>

      {loading && (
        <div className="py-16 text-center text-gray-500">
          در حال دریافت سفارش‌ها...
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center text-red-600">
          {error}
          <div className="mt-4">
            <button
              onClick={() => window.location.reload()}
              className="font-bold underline"
            >
              تلاش دوباره
            </button>
          </div>
        </div>
      )}

      {!loading && !error && orders.length === 0 && (
        <div className="rounded-3xl border border-pink-100 bg-white px-5 py-14 text-center">
          <Package size={55} className="mx-auto text-pink-300" />
          <h2 className="mt-5 text-lg font-bold text-gray-800">
            هنوز سفارشی ثبت نکرده‌اید
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            محصولات مورد نیاز فروشگاهتان را انتخاب کنید.
          </p>
          <Link
            href="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-pink-600 px-6 py-3 font-bold text-white"
          >
            <ShoppingBag size={18} />
            مشاهده محصولات
          </Link>
        </div>
      )}

      {!loading && !error && orders.length > 0 && (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order._id}
              className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-gray-500">
                    شماره سفارش
                  </p>
                  <p className="mt-1 font-black text-gray-800" dir="ltr">
                    {order.orderNumber}
                  </p>
                </div>

                <span className="rounded-full bg-pink-50 px-3 py-1.5 text-xs font-bold text-pink-600">
                  {statusLabels[order.status] || order.status}
                </span>
              </div>

              <div className="my-4 border-t border-gray-100" />

              <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-gray-500">مبلغ سفارش</p>
                  <p className="mt-1 font-bold text-gray-800">
                    {formatPrice(order.totalAmount)} تومان
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">روش پرداخت</p>
                  <p className="mt-1 font-bold text-gray-800">
                    {order.paymentMethod === "online" ? "آنلاین" : "حضوری"}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">وضعیت پرداخت</p>
                  <p className="mt-1 font-bold text-gray-800">
                    {paymentLabels[order.paymentStatus] || "نامشخص"}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Clock size={15} />
                  {new Date(order.createdAt).toLocaleDateString("fa-IR")}
                </div>

                <Link
                  href={`/orders/${order._id}`}
                  className="flex items-center gap-1 text-sm font-bold text-pink-600"
                >
                  جزئیات سفارش
                  <ChevronLeft size={17} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
