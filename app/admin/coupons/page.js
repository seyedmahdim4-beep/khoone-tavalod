
"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  TicketPercent,
  Plus,
  RefreshCw,
  Power,
  CalendarDays,
  Trash2,
} from "lucide-react";

import TimePicker from "react-multi-date-picker/plugins/time_picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";

const DatePicker = dynamic(
  () => import("react-multi-date-picker"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[46px] w-full items-center rounded-xl border border-gray-200 px-3 text-sm text-gray-400">
        در حال بارگذاری تقویم...
      </div>
    ),
  }
);

const money = (value) =>
  `${Number(value || 0).toLocaleString("fa-IR")} تومان`;

async function readResponse(response) {
  const text = await response.text();

  if (!text.trim()) {
    throw new Error(`پاسخ سرور خالی است (کد ${response.status}).`);
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`پاسخ API معتبر نیست (کد ${response.status}).`);
  }
}

const initialForm = {
  code: "",
  type: "percentage",
  value: "",
  minPurchase: "0",
  maxDiscount: "",
  usageLimit: "",
  assignedUser: "",
  expiresAt: null,
};

const inputClass =
  "w-full min-h-[46px] rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100 disabled:cursor-not-allowed disabled:bg-gray-100";

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [serverNow, setServerNow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState(initialForm);

  const [customerSearch, setCustomerSearch] = useState("");
  const [customers, setCustomers] = useState([]);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/coupons", {
        cache: "no-store",
      });

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "خطا در دریافت کدها");
      }

      if (!data.serverNow || Number.isNaN(new Date(data.serverNow).getTime())) {
        throw new Error("زمان سرور دریافت نشد؛ وضعیت انقضا قابل بررسی نیست.");
      }

      setCoupons(data.coupons || []);
      setServerNow(new Date(data.serverNow).getTime());
    } catch (err) {
      setError(err.message || "خطا در دریافت اطلاعات");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  useEffect(() => {
    const query = customerSearch.trim();

    if (query.length < 2 || selectedCustomer) {
      setCustomers([]);
      setCustomerLoading(false);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setCustomerLoading(true);

      try {
        const response = await fetch(
          `/api/admin/coupons/customers?q=${encodeURIComponent(query)}`,
          { signal: controller.signal }
        );

        const data = await readResponse(response);

        if (!response.ok) {
          throw new Error(data.message || "جست‌وجوی مشتری ناموفق بود");
        }

        setCustomers(data.customers || []);
      } catch (err) {
        if (err.name !== "AbortError") {
          setCustomers([]);
          console.error(err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setCustomerLoading(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [customerSearch, selectedCustomer]);

  const changeForm = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const selectCustomer = (customer) => {
    setSelectedCustomer(customer);
    changeForm("assignedUser", customer._id);
    setCustomerSearch("");
    setCustomers([]);
  };

  const removeSelectedCustomer = () => {
    setSelectedCustomer(null);
    changeForm("assignedUser", "");
    setCustomerSearch("");
    setCustomers([]);
  };

  const resetForm = () => {
    setForm({ ...initialForm });
    setSelectedCustomer(null);
    setCustomerSearch("");
    setCustomers([]);
  };

  const createCoupon = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: form.code.trim().toUpperCase(),
          type: form.type,
          value: Number(form.value),
          minPurchase: Number(form.minPurchase || 0),
          maxDiscount:
            form.type === "fixed" || form.maxDiscount === ""
              ? null
              : Number(form.maxDiscount),
          usageLimit:
            form.usageLimit === "" ? null : Number(form.usageLimit),
          assignedUser: form.assignedUser || null,
          expiresAt: form.expiresAt
            ? form.expiresAt.toDate().toISOString()
            : null,
        }),
      });

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "ساخت کد تخفیف ناموفق بود");
      }

      setMessage(data.message || "کد تخفیف ساخته شد.");
      resetForm();
      await loadCoupons();
    } catch (err) {
      setError(err.message || "ساخت کد تخفیف ناموفق بود");
    } finally {
      setSaving(false);
    }
  };

  const toggleCoupon = async (coupon) => {
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/coupons", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: coupon._id,
          isActive: !coupon.isActive,
        }),
      });

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "تغییر وضعیت ناموفق بود");
      }

      setMessage(data.message || "وضعیت کد تغییر کرد.");
      await loadCoupons();
    } catch (err) {
      setError(err.message || "تغییر وضعیت ناموفق بود");
    }
  };

  const deleteCoupon = async (coupon) => {
    const confirmed = window.confirm(
      `آیا مطمئن هستید کد تخفیف «${coupon.code}» حذف شود؟ این عملیات قابل بازگشت نیست.`
    );

    if (!confirmed) return;

    setDeletingId(coupon._id);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/coupons", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: coupon._id }),
      });

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "حذف کد تخفیف ناموفق بود");
      }

      setCoupons((prev) => prev.filter((item) => item._id !== coupon._id));
      setMessage(data.message || "کد تخفیف حذف شد.");
    } catch (err) {
      setError(err.message || "حذف کد تخفیف ناموفق بود");
    } finally {
      setDeletingId(null);
    }
  };

  // تشخیص انقضا فقط با زمان دریافتی از سرور
  const isExpired = (coupon) => {
    if (!coupon.expiresAt) return false;
    if (serverNow === null) return null;

    const expiryTime = new Date(coupon.expiresAt).getTime();

    if (Number.isNaN(expiryTime)) return false;

    return expiryTime <= serverNow;
  };

  const formatDate = (date) => {
    if (!date) return "بدون انقضا";
    return new Date(date).toLocaleDateString("fa-IR");
  };

  return (
    <div dir="rtl" className="mx-3 my-4 space-y-6 sm:mx-5 sm:my-6 lg:mx-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-gray-800">کدهای تخفیف</h1>
          <p className="mt-1 text-sm text-gray-500">
            ساخت و مدیریت تخفیف‌های فروشگاه
          </p>
        </div>

        <button
          type="button"
          onClick={loadCoupons}
          className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          بروزرسانی
        </button>
      </div>

      {message && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={createCoupon}
        className="rounded-2xl border border-violet-100 bg-white p-5 shadow-sm"
      >
        <div className="mb-5 flex items-center gap-2">
          <div className="rounded-xl bg-violet-100 p-2 text-violet-700">
            <Plus size={20} />
          </div>
          <h2 className="text-lg font-black text-gray-800">
            ساخت کد تخفیف جدید
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="کد تخفیف">
            <input
              required
              value={form.code}
              onChange={(e) => changeForm("code", e.target.value.toUpperCase())}
              placeholder="مثلاً YALDA20"
              className={inputClass}
            />
          </Field>

          <Field label="نوع تخفیف">
            <select
              value={form.type}
              onChange={(e) => {
                const type = e.target.value;
                changeForm("type", type);
                if (type === "fixed") changeForm("maxDiscount", "");
              }}
              className={inputClass}
            >
              <option value="percentage">درصدی</option>
              <option value="fixed">مبلغ ثابت</option>
            </select>
          </Field>

          <Field label={form.type === "percentage" ? "درصد تخفیف" : "مبلغ تخفیف (تومان)"}>
            <input
              required
              type="number"
              min="1"
              max={form.type === "percentage" ? "100" : undefined}
              value={form.value}
              onChange={(e) => changeForm("value", e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="کف خرید (تومان)">
            <input
              type="number"
              min="0"
              value={form.minPurchase}
              onChange={(e) => changeForm("minPurchase", e.target.value)}
              placeholder="مثلاً ۵۰۰۰۰۰"
              className={inputClass}
            />
          </Field>

          <Field label="سقف تخفیف (تومان)">
            <input
              type="number"
              min="1"
              value={form.maxDiscount}
              onChange={(e) => changeForm("maxDiscount", e.target.value)}
              placeholder="بدون سقف"
              disabled={form.type === "fixed"}
              className={inputClass}
            />
          </Field>

          <Field label="حداکثر دفعات استفاده">
            <input
              type="number"
              min="1"
              value={form.usageLimit}
              onChange={(e) => changeForm("usageLimit", e.target.value)}
              placeholder="نامحدود"
              className={inputClass}
            />
          </Field>

          <Field label="اختصاص به مشتری (اختیاری)">
            <div className="relative">
              {selectedCustomer ? (
                <div className="flex min-h-[46px] items-center justify-between gap-2 rounded-xl border border-green-200 bg-green-50 p-3">
                  <div className="min-w-0">
                    <div className="truncate font-bold text-green-800">
                      {selectedCustomer.storeName}
                    </div>
                    <div className="mt-1 text-xs text-green-700">
                      {selectedCustomer.phone}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={removeSelectedCustomer}
                    className="shrink-0 rounded-lg bg-white px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                  >
                    تغییر مشتری
                  </button>
                </div>
              ) : (
                <>
                  <input
                    value={customerSearch}
                    onChange={(e) => {
                      setCustomerSearch(e.target.value);
                      setCustomers([]);
                    }}
                    placeholder="نام فروشگاه یا شماره موبایل..."
                    className={inputClass}
                  />

                  {customerLoading && (
                    <p className="mt-2 text-xs text-gray-400">در حال جست‌وجو...</p>
                  )}

                  {customers.length > 0 && (
                    <div className="absolute right-0 top-full z-[100] mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-xl">
                      {customers.map((customer) => (
                        <button
                          key={customer._id}
                          type="button"
                          onClick={() => selectCustomer(customer)}
                          className="block w-full border-b border-gray-100 p-3 text-right hover:bg-violet-50"
                        >
                          <div className="font-bold text-gray-800">{customer.storeName}</div>
                          <div className="mt-1 text-xs text-gray-500">{customer.phone}</div>
                        </button>
                      ))}
                    </div>
                  )}

                  {customerSearch.trim().length >= 2 &&
                    !customerLoading &&
                    customers.length === 0 && (
                      <p className="mt-2 text-xs text-gray-400">مشتری‌ای پیدا نشد.</p>
                    )}
                </>
              )}
            </div>
          </Field>

          <Field label="تاریخ و ساعت انقضا (شمسی)">
            <DatePicker
              calendar={persian}
              locale={persian_fa}
              value={form.expiresAt}
              onChange={(date) => changeForm("expiresAt", date || null)}
              format="YYYY/MM/DD HH:mm"
              calendarPosition="bottom-right"
              editable={false}
              inputClass={inputClass}
              placeholder="برای انتخاب تاریخ کلیک کنید"
              containerClassName="w-full"
              className="rmdp-mobile"
              portal
              zIndex={99999}
              plugins={[<TimePicker key="time-picker" position="bottom" />]}
            />
          </Field>
        </div>

        <p className="mt-3 text-xs text-gray-400">
          تاریخ انقضا اختیاری است. در صورت خالی بودن، کد تاریخ انقضا ندارد.
        </p>

        {form.expiresAt && (
          <button
            type="button"
            onClick={() => changeForm("expiresAt", null)}
            className="mt-2 text-xs font-bold text-red-500 hover:text-red-700"
          >
            حذف تاریخ انقضا
          </button>
        )}

        <button
          type="submit"
          disabled={saving}
          className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 font-bold text-white transition hover:bg-violet-700 disabled:opacity-50"
        >
          <TicketPercent size={18} />
          {saving ? "در حال ساخت..." : "ساخت کد تخفیف"}
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 p-5">
          <h2 className="font-black text-gray-800">لیست کدهای تخفیف</h2>
        </div>

        {loading ? (
          <div className="p-10 text-center text-gray-500">در حال دریافت اطلاعات...</div>
        ) : coupons.length === 0 ? (
          <div className="p-10 text-center text-gray-500">
            هنوز کد تخفیفی ساخته نشده است.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="p-4 text-right">کد</th>
                  <th className="p-4 text-right">تخفیف</th>
                  <th className="p-4 text-right">کف خرید</th>
                  <th className="p-4 text-right">استفاده</th>
                  <th className="p-4 text-right">انقضا</th>
                  <th className="p-4 text-right">وضعیت</th>
                  <th className="p-4 text-right">عملیات</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {coupons.map((coupon) => {
                  const expired = isExpired(coupon);

                  return (
                    <tr key={coupon._id} className="hover:bg-gray-50">
                      <td className="p-4">
                        <div className="font-black text-violet-700">{coupon.code}</div>
                        {coupon.assignedUser?.storeName && (
                          <div className="mt-1 text-xs text-gray-400">
                            {coupon.assignedUser.storeName}
                          </div>
                        )}
                      </td>

                      <td className="p-4 font-bold text-gray-700">
                        {coupon.type === "percentage"
                          ? `${Number(coupon.value).toLocaleString("fa-IR")}٪`
                          : money(coupon.value)}
                        {coupon.type === "percentage" && coupon.maxDiscount != null && (
                          <div className="mt-1 text-xs text-gray-400">
                            سقف: {money(coupon.maxDiscount)}
                          </div>
                        )}
                      </td>

                      <td className="p-4 text-gray-600">{money(coupon.minPurchase)}</td>

                      <td className="p-4 text-gray-600">
                        {Number(coupon.usedCount || 0).toLocaleString("fa-IR")}
                        {" / "}
                        {coupon.usageLimit == null
                          ? "∞"
                          : Number(coupon.usageLimit).toLocaleString("fa-IR")}
                      </td>

                      <td className="p-4 text-gray-600">
                        <div className="flex items-center gap-1">
                          <CalendarDays size={14} />
                          {formatDate(coupon.expiresAt)}
                        </div>
                      </td>

                      <td className="p-4">
                        {expired === null ? (
                          <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-bold text-gray-500">
                            زمان نامشخص
                          </span>
                        ) : expired ? (
                          <span className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700">
                            منقضی شده
                          </span>
                        ) : (
                          <span
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                              coupon.isActive
                                ? "bg-green-50 text-green-700"
                                : "bg-gray-100 text-gray-500"
                            }`}
                          >
                            {coupon.isActive ? "فعال" : "غیرفعال"}
                          </span>
                        )}
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleCoupon(coupon)}
                            disabled={expired === null || (expired && !coupon.isActive)}
                            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40 ${
                              coupon.isActive
                                ? "bg-red-50 text-red-600 hover:bg-red-100"
                                : "bg-green-50 text-green-700 hover:bg-green-100"
                            }`}
                          >
                            <Power size={14} />
                            {coupon.isActive ? "غیرفعال کردن" : "فعال کردن"}
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteCoupon(coupon)}
                            disabled={deletingId === coupon._id}
                            className="flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Trash2 size={14} />
                            {deletingId === coupon._id ? "در حال حذف..." : "حذف"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-sm font-bold text-gray-600">{label}</span>
      {children}
    </label>
  );
}
