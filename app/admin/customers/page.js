
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  RefreshCw,
  MapPin,
  X,
  Copy,
  Users,
  ShoppingBag,
  Wallet,
  ChevronRight,
  ChevronLeft,
  Phone,
  Store,
  Sparkles,
  Ban,
  Trash2,
  UserCheck,
} from "lucide-react";

const money = (value) =>
  `${Number(value || 0).toLocaleString("fa-IR")} تومان`;

export default function AdminCustomersPage() {
  const router = useRouter();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
  });
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [copied, setCopied] = useState(false);
  const [actionId, setActionId] = useState(null);

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);

      const params = new URLSearchParams({
        search,
        page: String(page),
      });

      const response = await fetch(
        `/api/admin/customers?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "دریافت اطلاعات ناموفق بود.");
      }

      setCustomers(data.customers || []);
      setPagination(
        data.pagination || {
          page: 1,
          total: 0,
          totalPages: 1,
        }
      );
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const copyAddress = async () => {
    if (!selectedCustomer?.address) return;

    try {
      await navigator.clipboard.writeText(selectedCustomer.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      alert("کپی آدرس انجام نشد.");
    }
  };

  async function handleCustomerStatus(customer) {
    const nextStatus =
      customer.status === "blocked" ? "active" : "blocked";

    const message =
      nextStatus === "blocked"
        ? `حساب «${customer.storeName}» مسدود شود؟`
        : `حساب «${customer.storeName}» دوباره فعال شود؟`;

    if (!window.confirm(message)) return;

    try {
      setActionId(customer._id);

      const response = await fetch(
        `/api/admin/customers/${customer._id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "تغییر وضعیت انجام نشد.");
      }

      await fetchCustomers();
      alert(data.message);
    } catch (error) {
      alert(error.message || "خطا در تغییر وضعیت مشتری.");
    } finally {
      setActionId(null);
    }
  }

  async function handleDeleteCustomer(customer) {
    const confirmed = window.confirm(
      `حساب «${customer.storeName}» برای همیشه حذف شود؟ این عملیات قابل بازگشت نیست. سفارش‌ها و فاکتورهای قبلی حذف نمی‌شوند.`
    );

    if (!confirmed) return;

    try {
      setActionId(customer._id);

      const response = await fetch(
        `/api/admin/customers/${customer._id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "حذف مشتری انجام نشد.");
      }

      await fetchCustomers();
      alert(data.message);
    } catch (error) {
      alert(error.message || "خطا در حذف مشتری.");
    } finally {
      setActionId(null);
    }
  }

  const debtCount = customers.filter(
    (customer) => customer.stats.totalDebt > 0
  ).length;

  const summaryCards = [
    {
      title: "همه مشتریان",
      value: pagination.total.toLocaleString("fa-IR"),
      subtitle: "تعداد فروشگاه‌های ثبت‌شده",
      icon: Users,
      color: "bg-sky-50 text-sky-600",
      border: "border-sky-100",
    },
    {
      title: "مشتریان این صفحه",
      value: customers.length.toLocaleString("fa-IR"),
      subtitle: "مشتریان نمایش داده‌شده",
      icon: Store,
      color: "bg-violet-50 text-violet-600",
      border: "border-violet-100",
    },
    {
      title: "دارای بدهی",
      value: debtCount.toLocaleString("fa-IR"),
      subtitle: "نیازمند پیگیری حساب",
      icon: Wallet,
      color: "bg-rose-50 text-rose-600",
      border: "border-rose-100",
    },
  ];

  return (
    <div
      dir="rtl"
      className="mx-3 my-4 space-y-5 sm:mx-5 sm:my-6 lg:mx-8"
    >
      <div className="relative overflow-hidden rounded-3xl border border-rose-100 bg-gradient-to-l from-rose-50 via-orange-50 to-violet-50 p-6 sm:p-8">
        <div className="absolute -left-8 -top-10 h-40 w-40 rounded-full bg-white/40 blur-2xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <div className="mb-3 flex items-center gap-2 text-rose-500">
              <Sparkles size={18} />
              <span className="text-sm font-semibold">
                همراهان خونه تولد
              </span>
            </div>

            <h1 className="text-2xl font-black text-gray-800 sm:text-3xl">
              مدیریت مشتریان
            </h1>

            <p className="mt-2 text-sm text-gray-600">
              حساب‌وکتاب فروشگاه‌ها و میزان خریدشون رو اینجا مدیریت کن.
            </p>
          </div>

          <button
            onClick={fetchCustomers}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-white bg-white/80 px-4 py-3 text-sm font-semibold text-gray-700 shadow-sm hover:bg-white disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            بروزرسانی
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className={`rounded-2xl border ${card.border} bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    {card.title}
                  </p>
                  <p className="mt-3 text-2xl font-black text-gray-800">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    {card.subtitle}
                  </p>
                </div>

                <div className={`rounded-2xl p-4 ${card.color}`}>
                  <Icon size={25} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="relative">
          <Search
            size={20}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="نام فروشگاه، شماره تماس یا شهر رو جست‌وجو کن..."
            className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3.5 pr-12 pl-4 text-sm outline-none transition focus:border-rose-300 focus:bg-white focus:ring-4 focus:ring-rose-50"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="font-bold text-gray-800">
              فهرست مشتریان
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              از بخش عملیات می‌توانی حساب مشتری را مدیریت کنی.
            </p>
          </div>

          <span className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600">
            {pagination.total.toLocaleString("fa-IR")} مشتری
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1450px] text-sm">
            <thead className="bg-gray-50/80 text-gray-500">
              <tr>
                <th className="p-4 text-right">فروشگاه</th>
                <th className="p-4 text-right">شماره تماس</th>
                <th className="p-4 text-right">شهر</th>
                <th className="p-4 text-right">خرید هفتگی</th>
                <th className="p-4 text-right">خرید ماهانه</th>
                <th className="p-4 text-right">تعداد سفارش ماه</th>
                <th className="p-4 text-right">خرید سالانه</th>
                <th className="p-4 text-right">کل خرید</th>
                <th className="p-4 text-right">بدهی</th>
                <th className="p-4 text-right">کل سفارش‌ها</th>
                <th className="p-4 text-right">وضعیت حساب</th>
                <th className="p-4 text-right">عملیات</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="12" className="p-14 text-center">
                    <RefreshCw
                      size={25}
                      className="mx-auto animate-spin text-rose-400"
                    />
                    <p className="mt-3 text-sm text-gray-500">
                      در حال دریافت اطلاعات مشتریان...
                    </p>
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td
                    colSpan="12"
                    className="p-14 text-center text-gray-500"
                  >
                    مشتری‌ای پیدا نشد.
                  </td>
                </tr>
              ) : (
                customers.map((customer) => (
                  <tr
                    key={customer._id}
                    className="transition hover:bg-rose-50/30"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-100 to-violet-100 text-rose-600">
                          <Store size={19} />
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            router.push(
                              `/admin/customers/${customer._id}`
                            )
                          }
                          className="text-right font-bold text-gray-800 transition hover:text-violet-700 hover:underline"
                        >
                          {customer.storeName}
                        </button>
                      </div>
                    </td>

                    <td
                      className="whitespace-nowrap p-4 text-gray-600"
                      dir="ltr"
                    >
                      {customer.phone}
                    </td>

                    <td className="p-4">
                      <button
                        onClick={() => setSelectedCustomer(customer)}
                        className="flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-2 text-sky-700 transition hover:bg-sky-100"
                      >
                        <MapPin size={15} />
                        {customer.city}
                      </button>
                    </td>

                    <td className="whitespace-nowrap p-4 text-gray-600">
                      {money(customer.stats.weeklyPurchases)}
                    </td>

                    <td className="whitespace-nowrap p-4 text-gray-600">
                      {money(customer.stats.monthlyPurchases)}
                    </td>

                    <td className="whitespace-nowrap p-4">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-2 font-semibold text-sky-700">
                        <ShoppingBag size={15} />
                        {(customer.stats.monthlyOrderCount || 0).toLocaleString("fa-IR")}
                      </span>
                    </td>

                    <td className="whitespace-nowrap p-4 text-gray-600">
                      {money(customer.stats.yearlyPurchases)}
                    </td>

                    <td className="whitespace-nowrap p-4 font-bold text-gray-800">
                      {money(customer.stats.totalPurchases)}
                    </td>

                    <td className="whitespace-nowrap p-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${
                          customer.stats.totalDebt > 0
                            ? "bg-rose-50 text-rose-600"
                            : "bg-emerald-50 text-emerald-600"
                        }`}
                      >
                        {money(customer.stats.totalDebt)}
                      </span>
                    </td>

                    <td className="p-4">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-2 font-semibold text-violet-700">
                        <ShoppingBag size={15} />
                        {customer.stats.orderCount.toLocaleString("fa-IR")}
                      </span>
                    </td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                          customer.status === "blocked"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {customer.status === "blocked" ? "مسدود" : "فعال"}
                      </span>
                    </td>

                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={actionId === customer._id}
                          onClick={() => handleCustomerStatus(customer)}
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-bold transition disabled:opacity-50 ${
                            customer.status === "blocked"
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                          }`}
                        >
                          {customer.status === "blocked" ? (
                            <UserCheck size={15} />
                          ) : (
                            <Ban size={15} />
                          )}
                          {customer.status === "blocked" ? "آن‌بَن" : "بن"}
                        </button>

                        <button
                          type="button"
                          disabled={actionId === customer._id}
                          onClick={() => handleDeleteCustomer(customer)}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                        >
                          <Trash2 size={15} />
                          حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white px-5 py-4 shadow-sm">
        <p className="text-sm text-gray-500">
          صفحه {pagination.page.toLocaleString("fa-IR")} از{" "}
          {pagination.totalPages.toLocaleString("fa-IR")}
        </p>

        <div className="flex gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || loading}
            className="rounded-xl border border-gray-200 p-2.5 text-gray-600 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
          >
            <ChevronRight size={19} />
          </button>

          <button
            onClick={() =>
              setPage((p) => Math.min(pagination.totalPages, p + 1))
            }
            disabled={page >= pagination.totalPages || loading}
            className="rounded-xl border border-gray-200 p-2.5 text-gray-600 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
          >
            <ChevronLeft size={19} />
          </button>
        </div>
      </div>

      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-sm"
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            dir="rtl"
            className="w-full max-w-md overflow-hidden rounded-3xl border border-rose-100 bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="relative bg-gradient-to-l from-rose-50 to-violet-50 p-6">
              <button
                onClick={() => setSelectedCustomer(null)}
                className="absolute left-4 top-4 rounded-xl bg-white/80 p-2 text-gray-500 hover:text-rose-600"
              >
                <X size={19} />
              </button>

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-rose-500 shadow-sm">
                <Store size={27} />
              </div>

              <h2 className="mt-4 text-xl font-black text-gray-800">
                {selectedCustomer.storeName}
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                اطلاعات و نشانی فروشگاه
              </p>
            </div>

            <div className="space-y-4 p-6">
              <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
                <Phone className="text-sky-500" size={19} />
                <div>
                  <p className="text-xs text-gray-400">شماره تماس</p>
                  <p className="mt-1 font-semibold text-gray-800" dir="ltr">
                    {selectedCustomer.phone}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
                <MapPin className="text-rose-500" size={19} />
                <div>
                  <p className="text-xs text-gray-400">استان و شهر</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {selectedCustomer.province}، {selectedCustomer.city}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-rose-100 bg-rose-50/50 p-4">
                <p className="mb-2 text-xs font-semibold text-rose-500">
                  آدرس کامل
                </p>
                <p className="text-sm leading-7 text-gray-700">
                  {selectedCustomer.address || "آدرسی ثبت نشده است."}
                </p>
              </div>

              <button
                onClick={copyAddress}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gray-800 py-3 font-semibold text-white hover:bg-gray-700"
              >
                <Copy size={17} />
                {copied ? "آدرس کپی شد ✓" : "کپی آدرس"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
