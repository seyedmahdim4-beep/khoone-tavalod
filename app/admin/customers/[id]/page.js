
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowRight,
  Store,
  Phone,
  MapPin,
  ShoppingBag,
  Wallet,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  FileText,
  Ban,
  UserCheck,
  Trash2,
} from "lucide-react";

const money = (value) =>
  new Intl.NumberFormat("fa-IR").format(value || 0) + " تومان";

const statusLabels = {
  pending: "در انتظار بررسی",
  confirmed: "تأیید شده",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
};

export default function CustomerDetailsPage() {
  const { id } = useParams();
  const router = useRouter();

  const [customer, setCustomer] = useState(null);
  const [orders, setOrders] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const loadCustomer = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`/api/admin/customers/${id}`, {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "خطا در دریافت اطلاعات مشتری");
      }

      setCustomer(data.customer);
      setOrders(data.orders || []);

      const invoiceResponse = await fetch(
        `/api/admin/customers/${id}/invoices`,
        { cache: "no-store" }
      );

      const invoiceData = await invoiceResponse.json();

      if (!invoiceResponse.ok) {
        throw new Error(invoiceData.message || "خطا در دریافت فاکتورها");
      }

      setInvoices(invoiceData.invoices || []);
    } catch (err) {
      setError(err.message || "خطا در دریافت اطلاعات");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) loadCustomer();
  }, [id, loadCustomer]);

  async function changeCustomerStatus() {
    if (!customer || actionLoading) return;

    const nextStatus =
      customer.status === "blocked" ? "active" : "blocked";

    const confirmed = window.confirm(
      nextStatus === "blocked"
        ? `آیا از مسدود کردن حساب ${customer.storeName} مطمئن هستید؟`
        : `آیا حساب ${customer.storeName} دوباره فعال شود؟`
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);

      const response = await fetch(`/api/admin/customers/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "تغییر وضعیت انجام نشد.");
      }

      setCustomer((previous) => ({
        ...previous,
        status: nextStatus,
      }));

      alert(data.message || "وضعیت حساب تغییر کرد.");
    } catch (err) {
      alert(err.message || "خطا در تغییر وضعیت حساب.");
    } finally {
      setActionLoading(false);
    }
  }

  async function deleteCustomer() {
    if (!customer || actionLoading) return;

    const confirmed = window.confirm(
      `آیا از حذف دائمی حساب ${customer.storeName} مطمئن هستید؟ این عملیات قابل بازگشت نیست. سفارش‌ها و فاکتورهای قبلی حذف نمی‌شوند.`
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);

      const response = await fetch(`/api/admin/customers/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "حذف مشتری انجام نشد.");
      }

      alert(data.message || "حساب مشتری حذف شد.");
      router.push("/admin/customers");
    } catch (err) {
      alert(err.message || "خطا در حذف مشتری.");
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <div dir="rtl" className="p-8 text-center text-gray-500">
        <RefreshCw size={25} className="mx-auto animate-spin text-rose-400" />
        <p className="mt-3">در حال دریافت اطلاعات مشتری...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div dir="rtl" className="m-6 rounded-2xl bg-rose-50 p-5 text-rose-700">
        {error}
        <button onClick={loadCustomer} className="mr-3 underline">
          تلاش مجدد
        </button>
      </div>
    );
  }

  if (!customer) return null;

  const validOrders = orders.filter(
    (order) =>
      order.status !== "cancelled" &&
      ["pending", "paid"].includes(order.paymentStatus)
  );

  const totalPurchases = validOrders.reduce(
    (sum, order) => sum + (order.totalAmount || 0),
    0
  );

  const totalDebt = validOrders
    .filter((order) => order.paymentStatus === "pending")
    .reduce((sum, order) => sum + (order.totalAmount || 0), 0);

  const paidTotal = validOrders
    .filter((order) => order.paymentStatus === "paid")
    .reduce((sum, order) => sum + (order.totalAmount || 0), 0);

  const isBlocked = customer.status === "blocked";

  return (
    <div dir="rtl" className="mx-3 my-4 space-y-6 sm:mx-5 lg:mx-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            onClick={() => router.push("/admin/customers")}
            className="mb-3 flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900"
          >
            <ArrowRight size={18} />
            بازگشت به مشتریان
          </button>

          <h1 className="text-2xl font-black text-gray-800">
            جزئیات مشتری
          </h1>
        </div>

        <button
          onClick={loadCustomer}
          disabled={loading || actionLoading}
          className="flex items-center gap-2 rounded-xl border bg-white px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          بروزرسانی
        </button>
      </div>

      <section className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-violet-100 p-3 text-violet-600">
              <Store size={25} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-gray-800">
                {customer.storeName}
              </h2>
              <p className="text-sm text-gray-400">اطلاعات فروشگاه</p>
            </div>
          </div>

          <span
            className={`rounded-full px-4 py-2 text-xs font-bold ${
              isBlocked
                ? "bg-rose-100 text-rose-700"
                : "bg-emerald-100 text-emerald-700"
            }`}
          >
            {isBlocked ? "حساب مسدود است" : "حساب فعال است"}
          </span>
        </div>

        <div className="grid gap-4 text-sm text-gray-600 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex items-center gap-2">
            <Phone size={17} />
            {customer.phone}
          </div>

          <div className="flex items-center gap-2">
            <MapPin size={17} />
            {customer.province}، {customer.city}
          </div>

          <div className="flex items-start gap-2 sm:col-span-2 lg:col-span-1">
            <MapPin size={17} className="shrink-0" />
            {customer.address || "نشانی ثبت نشده"}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3 border-t border-gray-100 pt-5">
          <button
            type="button"
            onClick={changeCustomerStatus}
            disabled={actionLoading}
            className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
              isBlocked
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-amber-500 text-white hover:bg-amber-600"
            }`}
          >
            {isBlocked ? <UserCheck size={18} /> : <Ban size={18} />}
            {actionLoading
              ? "لطفاً صبر کنید..."
              : isBlocked
                ? "آن‌بَن کردن مشتری"
                : "بن کردن مشتری"}
          </button>

          <button
            type="button"
            onClick={deleteCustomer}
            disabled={actionLoading}
            className="flex items-center justify-center gap-2 rounded-xl bg-rose-50 px-5 py-3 text-sm font-bold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 size={18} />
            حذف دائمی مشتری
          </button>
        </div>

        {isBlocked && (
          <p className="mt-4 rounded-xl bg-rose-50 p-3 text-xs leading-6 text-rose-700">
            این حساب مسدود شده است. مشتری نباید بتواند وارد حساب خود شود یا
            سفارش جدید ثبت کند.
          </p>
        )}
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="مجموع خرید"
          value={money(totalPurchases)}
          icon={<ShoppingBag />}
          color="violet"
        />

        <SummaryCard
          title="پرداخت‌شده"
          value={money(paidTotal)}
          icon={<CheckCircle />}
          color="emerald"
        />

        <SummaryCard
          title="بدهی مشتری"
          value={money(totalDebt)}
          icon={<Wallet />}
          color="rose"
        />

        <SummaryCard
          title="تعداد سفارش‌ها"
          value={validOrders.length.toLocaleString("fa-IR")}
          icon={<Clock />}
          color="amber"
        />
      </section>

      <section className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b p-5">
          <h2 className="font-bold text-gray-800">تاریخچه سفارش‌ها</h2>
          <p className="mt-1 text-xs text-gray-400">
            تمام سفارش‌های ثبت‌شده این مشتری
          </p>
        </div>

        {orders.length === 0 ? (
          <div className="p-10 text-center text-gray-400">
            هنوز سفارشی ثبت نشده است.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="p-4 text-right">شماره سفارش</th>
                  <th className="p-4 text-right">تاریخ</th>
                  <th className="p-4 text-right">مبلغ</th>
                  <th className="p-4 text-right">وضعیت سفارش</th>
                  <th className="p-4 text-right">وضعیت پرداخت</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-gray-50">
                    <td className="p-4 font-bold">
                      {order.orderNumber}
                    </td>

                    <td className="p-4 text-gray-500">
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleDateString("fa-IR")
                        : "—"}
                    </td>

                    <td className="p-4 font-semibold">
                      {money(order.totalAmount)}
                    </td>

                    <td className="p-4">
                      <span className="rounded-full bg-violet-50 px-3 py-1 text-xs text-violet-700">
                        {statusLabels[order.status] || order.status}
                      </span>
                    </td>

                    <td className="p-4">
                      {order.paymentStatus === "paid" ? (
                        <span className="flex items-center gap-1 text-emerald-600">
                          <CheckCircle size={15} />
                          پرداخت‌شده
                        </span>
                      ) : order.paymentStatus === "pending" ? (
                        <span className="flex items-center gap-1 text-amber-600">
                          <Clock size={15} />
                          پرداخت‌نشده
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-rose-600">
                          <XCircle size={15} />
                          ناموفق
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b p-5">
          <div className="flex items-center gap-2">
            <FileText size={20} className="text-violet-600" />
            <h2 className="font-bold text-gray-800">
              تاریخچه فاکتورهای مشتری
            </h2>
          </div>

          <p className="mt-1 text-xs text-gray-400">
            فاکتورهای صادرشده برای این مشتری
          </p>
        </div>

        {invoices.length === 0 ? (
          <div className="p-10 text-center text-gray-400">
            هنوز فاکتوری برای این مشتری ثبت نشده است.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="p-4 text-right">شماره فاکتور</th>
                  <th className="p-4 text-right">شماره سفارش</th>
                  <th className="p-4 text-right">تاریخ فاکتور</th>
                  <th className="p-4 text-right">مبلغ کل</th>
                  <th className="p-4 text-right">عملیات</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {invoices.map((invoice) => (
                  <tr key={invoice._id} className="hover:bg-gray-50">
                    <td className="p-4 font-bold">
                      {invoice.invoiceNumber}
                    </td>

                    <td className="p-4 text-gray-500">
                      {invoice.orderNumber || "—"}
                    </td>

                    <td className="p-4 text-gray-500">
                      {invoice.invoiceDate
                        ? new Date(invoice.invoiceDate).toLocaleDateString("fa-IR")
                        : "—"}
                    </td>

                    <td className="p-4 font-semibold">
                      {money(invoice.totalAmount)}
                    </td>

                    <td className="p-4">
                      <button
                        onClick={() =>
                          router.push(
                            `/admin/orders/${invoice.orderId}/invoice`
                          )
                        }
                        className="rounded-xl bg-violet-50 px-3 py-2 text-xs font-bold text-violet-700 hover:bg-violet-100"
                      >
                        مشاهده و ویرایش
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function SummaryCard({ title, value, icon, color }) {
  const styles = {
    violet: "bg-violet-50 text-violet-600",
    emerald: "bg-emerald-50 text-emerald-600",
    rose: "bg-rose-50 text-rose-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className={`mb-4 inline-flex rounded-xl p-3 ${styles[color]}`}>
        {icon}
      </div>

      <p className="text-sm text-gray-500">{title}</p>
      <p className="mt-2 text-lg font-black text-gray-800">{value}</p>
    </div>
  );
}
