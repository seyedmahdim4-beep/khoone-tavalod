
"use client";

import { useEffect, useState } from "react";
import DatePicker from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import DateObject from "react-date-object";

const categories = [
  { value: "damage", label: "خسارت" },
  { value: "repair", label: "تعمیرات" },
  { value: "return", label: "مرجوعی" },
  { value: "packaging", label: "بسته‌بندی" },
  { value: "other", label: "سایر" },
];

const money = (value) =>
  Number(value || 0).toLocaleString("fa-IR") + " تومان";

const toGregorianDate = (date) => {
  if (!date) return "";

  const value = date instanceof DateObject
    ? date.toDate()
    : new Date(date);

  if (Number.isNaN(value.getTime())) return "";

  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const toPersianDate = (date) => {
  if (!date) return "";

  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "";

  return new DateObject({
    date: value,
    calendar: persian,
    locale: persian_fa,
  }).format("YYYY/MM/DD");
};

const getToday = () =>
  toGregorianDate(new Date());

const emptyForm = {
  title: "",
  amount: "",
  category: "other",
  description: "",
  expenseDate: getToday(),
  orderId: "",
};

export default function AdminExpensesPage() {
  const [expenses, setExpenses] = useState([]);
  const [total, setTotal] = useState(0);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterMonth, setFilterMonth] = useState(null);

  async function loadExpenses() {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();

      if (filterCategory !== "all") {
        params.set("category", filterCategory);
      }

      if (filterMonth) {
        params.set("year", String(filterMonth.year));
        params.set("month", String(filterMonth.month));
      }

      const response = await fetch(
        `/api/admin/expenses?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "خطا در دریافت هزینه‌ها");
      }

      setExpenses(data.expenses || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadExpenses();
  }, [filterCategory, filterMonth]);

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function resetForm() {
    setForm({
      ...emptyForm,
      expenseDate: getToday(),
    });
    setEditingId(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const payload = {
        ...form,
        amount: Number(form.amount),
        orderId: form.orderId.trim() || null,
      };

      const response = await fetch(
        editingId
          ? `/api/admin/expenses/${editingId}`
          : "/api/admin/expenses",
        {
          method: editingId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "ثبت هزینه ناموفق بود");
      }

      setMessage(data.message || "عملیات با موفقیت انجام شد.");
      resetForm();
      await loadExpenses();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function startEdit(expense) {
    setEditingId(expense._id);

    setForm({
      title: expense.title || "",
      amount: String(expense.amount || ""),
      category: expense.category || "other",
      description: expense.description || "",
      expenseDate: expense.expenseDate
        ? toGregorianDate(expense.expenseDate)
        : getToday(),
      orderId:
        typeof expense.order === "object"
          ? expense.order?._id || ""
          : expense.order || "",
    });

    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function deleteExpense(id) {
    const confirmed = window.confirm(
      "از حذف این هزینه مطمئن هستید؟"
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      const response = await fetch(
        `/api/admin/expenses/${id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "حذف هزینه ناموفق بود");
      }

      setMessage(data.message || "هزینه حذف شد.");
      await loadExpenses();
    } catch (err) {
      setError(err.message);
    }
  }

  function getCategoryLabel(value) {
    return (
      categories.find((item) => item.value === value)?.label ||
      "سایر"
    );
  }

  return (
    <main
      className="min-h-screen bg-slate-50 p-4 md:p-8"
      dir="rtl"
    >
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-rose-600 via-pink-600 to-fuchsia-700 p-6 text-white shadow-xl shadow-pink-100 md:p-8">
          <div className="relative z-10">
            <span className="rounded-full bg-white/20 px-4 py-1.5 text-xs font-medium">
              مدیریت مالی فروشگاه
            </span>

            <h1 className="mt-5 text-2xl font-black md:text-3xl">
              هزینه‌های غیرمنتظره
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-white/80">
              ثبت و مدیریت خسارت‌ها، تعمیرات و هزینه‌های جانبی فروشگاه
            </p>
          </div>

          <div className="pointer-events-none absolute -left-10 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-fuchsia-300/20 blur-3xl" />
        </div>

        {/* Statistics */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-3xl border border-rose-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  مجموع هزینه‌های فیلترشده
                </p>
                <p className="mt-3 text-2xl font-black text-rose-600">
                  {money(total)}
                </p>
              </div>

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-2xl">
                💸
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  تعداد هزینه‌های نمایش داده شده
                </p>
                <p className="mt-3 text-2xl font-black text-slate-800">
                  {expenses.length.toLocaleString("fa-IR")}
                </p>
              </div>

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
                📋
              </div>
            </div>
          </div>
        </div>

        {/* Form */}
        <section className="overflow-visible rounded-3xl border border-slate-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 md:px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-50 text-xl">
                {editingId ? "✏️" : "➕"}
              </div>

              <div>
                <h2 className="font-bold text-slate-800">
                  {editingId ? "ویرایش هزینه" : "ثبت هزینه جدید"}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  اطلاعات هزینه را وارد کنید
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-5 md:p-7">
            <div className="grid gap-5 md:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  عنوان هزینه
                </label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  required
                  maxLength={150}
                  placeholder="مثلاً خسارت کالای شکسته"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-pink-400 focus:bg-white focus:ring-4 focus:ring-pink-50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  مبلغ هزینه (تومان)
                </label>
                <input
                  name="amount"
                  type="number"
                  min="1"
                  step="1"
                  value={form.amount}
                  onChange={handleChange}
                  required
                  placeholder="مبلغ به تومان"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-pink-400 focus:bg-white focus:ring-4 focus:ring-pink-50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  دسته‌بندی هزینه
                </label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-pink-400 focus:bg-white"
                >
                  {categories.map((category) => (
                    <option
                      key={category.value}
                      value={category.value}
                    >
                      {category.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  تاریخ هزینه (شمسی)
                </label>

                <DatePicker
                  value={
                    form.expenseDate
                      ? new DateObject({
                          date: new Date(`${form.expenseDate}T12:00:00`),
                          calendar: persian,
                          locale: persian_fa,
                        })
                      : null
                  }
                  onChange={(date) => {
                    setForm((prev) => ({
                      ...prev,
                      expenseDate: date
                        ? toGregorianDate(date)
                        : "",
                    }));
                  }}
                  calendar={persian}
                  locale={persian_fa}
                  format="YYYY/MM/DD"
                  calendarPosition="bottom-right"
                  inputClass="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-pink-400 focus:bg-white"
                  containerClassName="w-full"
                  placeholder="انتخاب تاریخ شمسی"
                  editable={false}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  شناسه سفارش (اختیاری)
                </label>
                <input
                  name="orderId"
                  value={form.orderId}
                  onChange={handleChange}
                  placeholder="شناسه سفارش"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-pink-400 focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  توضیحات
                </label>
                <input
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  maxLength={1000}
                  placeholder="توضیحات تکمیلی"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-pink-400 focus:bg-white"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {message && (
              <div className="rounded-2xl border border-green-100 bg-green-50 p-4 text-sm text-green-700">
                {message}
              </div>
            )}

            <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
              <button
                type="submit"
                disabled={saving}
                className="rounded-2xl bg-gradient-to-l from-pink-600 to-rose-500 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-pink-100 transition hover:-translate-y-0.5 hover:shadow-pink-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "در حال ذخیره..."
                  : editingId
                    ? "ذخیره تغییرات"
                    : "ثبت هزینه"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-2xl border border-slate-200 px-6 py-3.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  انصراف از ویرایش
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Expenses list */}
        <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5 md:p-7">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
              <div>
                <h2 className="text-lg font-black text-slate-800">
                  فهرست هزینه‌ها
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  مشاهده، ویرایش و حذف هزینه‌های ثبت‌شده
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-pink-400"
                >
                  <option value="all">همه دسته‌ها</option>
                  {categories.map((category) => (
                    <option
                      key={category.value}
                      value={category.value}
                    >
                      {category.label}
                    </option>
                  ))}
                </select>

                <div className="min-w-44">
                  <DatePicker
                    onlyMonthPicker
                    value={filterMonth}
                    onChange={(date) => setFilterMonth(date || null)}
                    calendar={persian}
                    locale={persian_fa}
                    format="MMMM YYYY"
                    calendarPosition="bottom-right"
                    inputClass="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-pink-400"
                    containerClassName="w-full"
                    placeholder="فیلتر ماه شمسی"
                    editable={false}
                  />
                </div>

                {(filterMonth || filterCategory !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setFilterMonth(null);
                      setFilterCategory("all");
                    }}
                    className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600 transition hover:bg-rose-100"
                  >
                    پاک کردن فیلترها
                  </button>
                )}
              </div>
            </div>

            {filterMonth && (
              <p className="mt-3 text-xs text-pink-600">
                فیلتر ماه: {filterMonth.format("MMMM YYYY")}
              </p>
            )}
          </div>

          <div className="p-5 md:p-7">
            {loading ? (
              <div className="py-16 text-center">
                <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-pink-100 border-t-pink-600" />
                <p className="mt-4 text-sm text-slate-500">
                  در حال دریافت اطلاعات...
                </p>
              </div>
            ) : expenses.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 py-16 text-center">
                <div className="text-4xl">🧾</div>
                <p className="mt-4 font-bold text-slate-700">
                  هزینه‌ای پیدا نشد
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  با تغییر فیلترها یا ثبت هزینه جدید دوباره تلاش کنید.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {expenses.map((expense) => (
                  <div
                    key={expense._id}
                    className="group rounded-2xl border border-slate-100 bg-white p-4 transition hover:border-pink-100 hover:shadow-lg hover:shadow-pink-50 md:p-5"
                  >
                    <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-slate-800">
                            {expense.title}
                          </h3>

                          <span className="rounded-full bg-pink-50 px-3 py-1 text-xs font-medium text-pink-600">
                            {getCategoryLabel(expense.category)}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
                          <span>
                            📅 {toPersianDate(expense.expenseDate)}
                          </span>

                          {expense.order && (
                            <span className="break-all">
                              سفارش:{" "}
                              {typeof expense.order === "object"
                                ? expense.order._id
                                : expense.order}
                            </span>
                          )}
                        </div>

                        {expense.description && (
                          <p className="mt-3 text-sm leading-7 text-slate-500">
                            {expense.description}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 md:flex-col md:items-end md:border-0 md:pt-0">
                        <p className="text-lg font-black text-rose-600">
                          {money(expense.amount)}
                        </p>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(expense)}
                            className="rounded-xl bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-600 transition hover:bg-blue-100"
                          >
                            ✏️ ویرایش
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteExpense(expense._id)}
                            className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-100"
                          >
                            🗑 حذف
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
