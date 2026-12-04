
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Save,
  Loader2,
  FileText,
} from "lucide-react";

const statuses = [
  ["pending", "در انتظار بررسی"],
  ["confirmed", "تأیید شده"],
  ["processing", "در حال آماده‌سازی"],
  ["shipped", "ارسال شده"],
  ["delivered", "تحویل شده"],
  ["cancelled", "لغو شده"],
];

const payments = [
  ["pending", "در انتظار پرداخت"],
  ["paid", "پرداخت شده"],
  ["failed", "پرداخت ناموفق"],
];

const price = (value) =>
  new Intl.NumberFormat("fa-IR").format(value || 0) + " تومان";

const date = (value) =>
  new Date(value).toLocaleString("fa-IR");

export default function AdminOrderDetailsPage() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!id) return;

    async function loadOrder() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`/api/admin/orders/${id}`, {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "دریافت سفارش ناموفق بود.");
        }

        setOrder(data.order);
        setStatus(data.order.status);
        setPaymentStatus(data.order.paymentStatus);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadOrder();
  }, [id]);

  async function saveChanges() {
    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status,
          paymentStatus,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "ذخیره تغییرات ناموفق بود.");
      }

      setOrder((prev) => ({
        ...prev,
        ...data.order,
      }));

      setMessage("تغییرات سفارش ذخیره شد.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div dir="rtl" className="p-8 text-center text-gray-500">
        در حال دریافت سفارش...
      </div>
    );
  }

  if (!order) {
    return (
      <div dir="rtl" className="p-8">
        <p className="text-red-600">
          {error || "سفارش پیدا نشد."}
        </p>

        <Link
          href="/admin/orders"
          className="mt-4 inline-block text-blue-600"
        >
          بازگشت به سفارش‌ها
        </Link>
      </div>
    );
  }

  const address = order.shippingAddress || {};
  const customer = order.userId || {};

  return (
    <div dir="rtl" className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/admin/orders"
          className="rounded-xl border p-2 hover:bg-gray-50"
        >
          <ArrowRight size={20} />
        </Link>

        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold">
            سفارش {order.orderNumber}
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            ثبت شده در {date(order.createdAt)}
          </p>
        </div>

        <Link
          href={`/admin/orders/${id}/invoice`}
          className="flex items-center justify-center gap-2 rounded-xl bg-pink-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-pink-700"
        >
          <FileText size={18} />
          ساخت و ویرایش فاکتور
        </Link>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 p-3 text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-xl bg-green-50 p-3 text-green-700">
          {message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border bg-white p-5">
            <h2 className="mb-4 text-lg font-bold">
              محصولات سفارش
            </h2>

            <div className="space-y-4">
              {order.items?.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 border-b pb-4 last:border-0 last:pb-0"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-16 w-16 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-gray-100">
                      📦
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{item.name}</p>

                    <p className="mt-1 text-sm text-gray-500">
                      تعداد: {item.quantity}
                    </p>
                  </div>

                  <p className="whitespace-nowrap text-sm font-semibold">
                    {price(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 space-y-2 border-t pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">مبلغ اولیه</span>
                <span>{price(order.subtotalAmount)}</span>
              </div>

              {order.coupon?.discountAmount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>تخفیف</span>
                  <span>
                    - {price(order.coupon.discountAmount)}
                  </span>
                </div>
              )}

              <div className="flex justify-between pt-2 text-base font-bold">
                <span>مبلغ نهایی</span>
                <span>{price(order.totalAmount)}</span>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border bg-white p-5">
            <h2 className="mb-4 text-lg font-bold">
              آدرس ارسال
            </h2>

            <div className="space-y-2 text-sm leading-7">
              <p>
                نام فروشگاه: {address.storeName || customer.storeName || "ثبت نشده"}
              </p>

              <p>
                تلفن: {address.phone || customer.phone || "ثبت نشده"}
              </p>

              <p>
                استان و شهر: {address.province || "—"}، {address.city || "—"}
              </p>

              <p>
                نشانی: {address.address || "ثبت نشده"}
              </p>
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="space-y-4 rounded-2xl border bg-white p-5">
            <h2 className="text-lg font-bold">
              وضعیت سفارش
            </h2>

            <label className="block text-sm">
              <span className="mb-2 block text-gray-600">
                وضعیت سفارش
              </span>

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border px-3 py-3"
              >
                {statuses.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm">
              <span className="mb-2 block text-gray-600">
                وضعیت پرداخت
              </span>

              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
                className="w-full rounded-xl border px-3 py-3"
              >
                {payments.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <button
              onClick={saveChanges}
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Save size={18} />
              )}

              ذخیره تغییرات
            </button>
          </section>

          <section className="rounded-2xl border bg-white p-5">
            <h2 className="mb-4 font-bold">
              اطلاعات مشتری
            </h2>

            <div className="space-y-3 text-sm">
              <div>
                <p className="text-gray-500">نام فروشگاه</p>
                <p className="mt-1 font-semibold">
                  {customer.storeName || address.storeName || "ثبت نشده"}
                </p>
              </div>

              <div>
                <p className="text-gray-500">شماره تماس</p>
                <p className="mt-1 font-semibold" dir="ltr">
                  {customer.phone || address.phone || "ثبت نشده"}
                </p>
              </div>

              <div>
                <p className="text-gray-500">روش پرداخت</p>
                <p className="mt-1">
                  {order.paymentMethod === "online"
                    ? "آنلاین"
                    : "پرداخت در محل"}
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
