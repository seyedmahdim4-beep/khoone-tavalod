"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  RefreshCw,
  Eye,
  Package,
  MapPin,
  X,
  Copy,
  ShoppingBag,
  ChevronRight,
  ChevronLeft,
  CalendarDays,
  CreditCard,
  Store,
  Hash,
  CalendarRange,
  Plus,
  Trash2,
  Phone,
  User,
  Wallet,
} from "lucide-react";

const statusLabels = {
  pending: "در انتظار بررسی",
  confirmed: "تأیید شده",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
};

const paymentLabels = {
  pending: "در انتظار پرداخت",
  paid: "پرداخت شده",
  failed: "پرداخت ناموفق",
};

const paymentMethodLabels = {
  online: "پرداخت آنلاین",
  onsite: "پرداخت حضوری",
  manual: "ثبت تلفنی",
};

const statusColors = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  confirmed: "bg-blue-50 text-blue-700 ring-blue-200",
  processing: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  shipped: "bg-purple-50 text-purple-700 ring-purple-200",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
};

const periodLabels = {
  week: "هفت روز اخیر",
  month: "ماه جاری",
  year: "سال جاری",
  all: "تمام سفارش‌ها",
};

const formatPrice = (price) =>
  new Intl.NumberFormat("fa-IR").format(price || 0) + " تومان";

const formatNumber = (number) =>
  new Intl.NumberFormat("fa-IR").format(number || 0);

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("fa-IR", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/10";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [period, setPeriod] = useState("all");
  const [periodCount, setPeriodCount] = useState(0);
  const [page, setPage] = useState(1);
  const [selectedAddress, setSelectedAddress] = useState(null);

  const [showPhoneOrder, setShowPhoneOrder] = useState(false);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [phoneOrderError, setPhoneOrderError] = useState("");
  const [phoneOrderSuccess, setPhoneOrderSuccess] = useState("");

  const [customer, setCustomer] = useState({
    customerName: "",
    phone: "",
    province: "",
    city: "",
    address: "",
    paymentStatus: "pending",
  });

  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [phoneOrderItems, setPhoneOrderItems] = useState([]);

  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
  });

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
        period,
      });

      if (search.trim()) params.set("search", search.trim());
      if (status) params.set("status", status);
      if (paymentStatus) params.set("paymentStatus", paymentStatus);

      const response = await fetch(
        `/api/admin/orders?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "دریافت سفارش‌ها ناموفق بود.");
      }

      setOrders(data.orders || []);
      setPeriodCount(data.periodCount || 0);
      setPagination(
        data.pagination || {
          total: 0,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(err.message || "خطا در دریافت سفارش‌ها.");
    } finally {
      setLoading(false);
    }
  }, [page, search, status, paymentStatus, period]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const fetchProducts = async () => {
    try {
      setProductsLoading(true);
      setPhoneOrderError("");

      const response = await fetch("/api/admin/products", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "دریافت محصولات ناموفق بود.");
      }

      setProducts(
        (data.products || []).filter(
          (product) => product.isActive !== false
        )
      );
    } catch (err) {
      setPhoneOrderError(err.message || "خطا در دریافت محصولات.");
    } finally {
      setProductsLoading(false);
    }
  };

  const openPhoneOrder = () => {
    setShowPhoneOrder(true);
    setPhoneOrderError("");
    setPhoneOrderSuccess("");
    fetchProducts();
  };

  const changeFilter = (setter, value) => {
    setter(value);
    setPage(1);
  };

  const copyAddress = async () => {
    if (!selectedAddress) return;

    const fullAddress = [
      selectedAddress.province,
      selectedAddress.city,
      selectedAddress.address,
    ]
      .filter(Boolean)
      .join("، ");

    try {
      await navigator.clipboard.writeText(fullAddress);
    } catch {
      setError("کپی آدرس انجام نشد.");
    }
  };

  const paidCount = orders.filter(
    (order) => order.paymentStatus === "paid"
  ).length;

  const pendingCount = orders.filter(
    (order) => order.status === "pending"
  ).length;

  const onsiteCount = orders.filter(
    (order) => order.paymentMethod === "onsite"
  ).length;

  const totalAmount = orders.reduce(
    (sum, order) => sum + Number(order.totalAmount || 0),
    0
  );

  const selectedProduct = products.find(
    (product) => product._id === selectedProductId
  );

  const phoneOrderTotal = useMemo(
    () =>
      phoneOrderItems.reduce(
        (sum, item) => sum + item.unitPrice * item.quantity,
        0
      ),
    [phoneOrderItems]
  );

  const addPhoneOrderItem = () => {
    setPhoneOrderError("");

    if (!selectedProduct) {
      setPhoneOrderError("ابتدا یک محصول انتخاب کنید.");
      return;
    }

    const quantity = Number(selectedQuantity);

    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      setPhoneOrderError("تعداد محصول معتبر نیست.");
      return;
    }

    const existingItem = phoneOrderItems.find(
      (item) => item.productId === selectedProduct._id
    );

    const nextQuantity =
      quantity + (existingItem?.quantity || 0);

    if (nextQuantity > Number(selectedProduct.stock || 0)) {
      setPhoneOrderError("تعداد انتخاب‌شده بیشتر از موجودی انبار است.");
      return;
    }

    const discountPercent = Math.min(
      99,
      Math.max(0, Number(selectedProduct.discountPercent) || 0)
    );

    const unitPrice = Math.round(
      Number(selectedProduct.price) * (1 - discountPercent / 100)
    );

    if (!Number.isSafeInteger(unitPrice) || unitPrice < 0) {
      setPhoneOrderError("قیمت محصول معتبر نیست.");
      return;
    }

    setPhoneOrderItems((current) => {
      const exists = current.find(
        (item) => item.productId === selectedProduct._id
      );

      if (exists) {
        return current.map((item) =>
          item.productId === selectedProduct._id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }

      return [
        ...current,
        {
          productId: selectedProduct._id,
          name: selectedProduct.name,
          image: selectedProduct.image || "",
          unitPrice,
          quantity,
          stock: Number(selectedProduct.stock || 0),
        },
      ];
    });

    setSelectedProductId("");
    setSelectedQuantity(1);
  };

  const updatePhoneItemQuantity = (productId, value) => {
    const quantity = Number(value);
    const item = phoneOrderItems.find(
      (entry) => entry.productId === productId
    );

    if (!item || !Number.isSafeInteger(quantity) || quantity < 1) {
      return;
    }

    if (quantity > item.stock) {
      setPhoneOrderError("تعداد نمی‌تواند بیشتر از موجودی انبار باشد.");
      return;
    }

    setPhoneOrderError("");

    setPhoneOrderItems((current) =>
      current.map((entry) =>
        entry.productId === productId
          ? { ...entry, quantity }
          : entry
      )
    );
  };

  const removePhoneOrderItem = (productId) => {
    setPhoneOrderItems((current) =>
      current.filter((item) => item.productId !== productId)
    );
  };

  const submitPhoneOrder = async (event) => {
    event.preventDefault();
    setPhoneOrderError("");
    setPhoneOrderSuccess("");

    if (
      !customer.customerName.trim() ||
      !customer.phone.trim() ||
      !customer.province.trim() ||
      !customer.city.trim() ||
      !customer.address.trim()
    ) {
      setPhoneOrderError("تمام مشخصات مشتری و آدرس را وارد کنید.");
      return;
    }

    if (phoneOrderItems.length === 0) {
      setPhoneOrderError("حداقل یک محصول به سفارش اضافه کنید.");
      return;
    }

    setSubmittingOrder(true);

    try {
      const response = await fetch("/api/admin/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...customer,
          items: phoneOrderItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "ثبت سفارش ناموفق بود.");
      }

      setPhoneOrderSuccess("سفارش تلفنی با موفقیت ثبت شد.");

      setCustomer({
        customerName: "",
        phone: "",
        province: "",
        city: "",
        address: "",
        paymentStatus: "pending",
      });

      setPhoneOrderItems([]);
      setSelectedProductId("");
      setSelectedQuantity(1);

      await fetchOrders();

      if (data.orderId) {
        window.location.href = `/admin/orders/${data.orderId}/invoice`;
      }
    } catch (err) {
      setPhoneOrderError(err.message || "ثبت سفارش تلفنی ناموفق بود.");
    } finally {
      setSubmittingOrder(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen space-y-6 bg-slate-50/70 p-4 md:p-6 lg:p-8"
    >
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 p-6 text-white shadow-xl shadow-slate-900/10 md:p-8">
        <div className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/3 h-56 w-56 rounded-full bg-blue-400/10 blur-3xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-200">
              <ShoppingBag size={14} />
              پنل مدیریت فروش
            </div>

            <h1 className="text-2xl font-black tracking-tight md:text-3xl">
              مدیریت سفارش‌ها
            </h1>

            <p className="mt-2 text-sm text-slate-300">
              مشاهده، بررسی و پیگیری سفارش‌های فروشگاه
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={openPhoneOrder}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-950/20 transition hover:bg-indigo-400"
            >
              <Plus size={18} />
              ثبت سفارش تلفنی
            </button>

            <button
              onClick={fetchOrders}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={loading ? "animate-spin" : ""}
              />
              بروزرسانی اطلاعات
            </button>
          </div>
        </div>

        {/* Statistics */}
        <div className="relative mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-300">
                تعداد سفارشات
              </span>
              <CalendarRange size={17} className="text-indigo-300" />
            </div>

            <p className="mt-3 text-2xl font-black tabular-nums">
              {loading ? "…" : formatNumber(periodCount)}
            </p>

            <select
              value={period}
              onChange={(e) => {
                setPeriod(e.target.value);
                setPage(1);
              }}
              className="mt-3 w-full rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 text-xs font-semibold text-white outline-none transition focus:border-indigo-300"
            >
              <option value="week">هفت روز اخیر</option>
              <option value="month">ماه جاری</option>
              <option value="year">سال جاری</option>
              <option value="all">کل سفارش‌ها</option>
            </select>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-300">
                در انتظار بررسی در این صفحه
              </span>
              <CalendarDays size={17} className="text-amber-300" />
            </div>
            <p className="mt-3 text-2xl font-black tabular-nums">
              {formatNumber(pendingCount)}
            </p>
            <p className="mt-2 text-[10px] text-slate-400">
              سفارش‌های صفحه فعلی
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-300">
                پرداخت‌شده در این صفحه
              </span>
              <CreditCard size={17} className="text-emerald-300" />
            </div>
            <p className="mt-3 text-2xl font-black tabular-nums">
              {formatNumber(paidCount)}
            </p>
            <p className="mt-2 text-[10px] text-slate-400">
              سفارش‌های صفحه فعلی
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-300">
                مبلغ این صفحه
              </span>
              <Store size={17} className="text-sky-300" />
            </div>
            <p className="mt-3 truncate text-lg font-black tabular-nums md:text-xl">
              {formatNumber(totalAmount)}
            </p>
            <p className="mt-1 text-[10px] text-slate-400">
              تومان · سفارش‌های صفحه فعلی
            </p>
          </div>
        </div>

        <div className="relative mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <CalendarDays size={14} />
          <span>
            نمایش تعداد سفارش‌ها: {periodLabels[period]}
          </span>
          <span className="mx-1">|</span>
          <Store size={14} />
          <span>
            پرداخت حضوری در این صفحه: {formatNumber(onsiteCount)}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm md:p-5">
        <div className="mb-4 flex items-center gap-2">
          <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
            <Search size={17} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-800">
              جست‌وجو و فیلتر
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              سفارش موردنظر را سریع‌تر پیدا کنید
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              size={17}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => changeFilter(setSearch, e.target.value)}
              placeholder="نام فروشگاه یا شماره سفارش..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pr-10 pl-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>

          <select
            value={status}
            onChange={(e) => changeFilter(setStatus, e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
          >
            <option value="">همه وضعیت‌های سفارش</option>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={paymentStatus}
            onChange={(e) =>
              changeFilter(setPaymentStatus, e.target.value)
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
          >
            <option value="">همه وضعیت‌های پرداخت</option>
            {Object.entries(paymentLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <span>{error}</span>
          <button
            onClick={fetchOrders}
            className="rounded-lg bg-rose-100 px-3 py-2 font-bold transition hover:bg-rose-200"
          >
            تلاش مجدد
          </button>
        </div>
      )}

      {/* Orders table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
              <Package size={18} />
            </div>
            <div>
              <h2 className="font-bold text-slate-800">
                فهرست سفارش‌ها
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {formatNumber(orders.length)} سفارش در این صفحه
              </p>
            </div>
          </div>

          <div className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
            صفحه {formatNumber(page)} از{" "}
            {formatNumber(pagination.totalPages || 1)}
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 p-16 text-slate-400">
            <div className="rounded-2xl bg-indigo-50 p-4 text-indigo-500">
              <RefreshCw size={25} className="animate-spin" />
            </div>
            <p className="text-sm font-medium">
              در حال دریافت سفارش‌ها...
            </p>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16 text-center">
            <div className="mb-4 rounded-3xl bg-slate-100 p-5 text-slate-400">
              <Package size={34} />
            </div>
            <h3 className="font-bold text-slate-700">
              سفارشی پیدا نشد
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              عبارت جست‌وجو یا فیلترها را تغییر دهید.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1250px] text-right text-sm">
                <thead className="bg-slate-50/80 text-xs font-bold text-slate-500">
                  <tr>
                    <th className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5">
                        <Hash size={14} />
                        شماره سفارش
                      </span>
                    </th>
                    <th className="px-5 py-4">نام فروشگاه</th>
                    <th className="px-5 py-4">شماره تماس</th>
                    <th className="px-5 py-4">شهر تحویل</th>
                    <th className="px-5 py-4">مبلغ سفارش</th>
                    <th className="px-5 py-4">روش پرداخت</th>
                    <th className="px-5 py-4">وضعیت سفارش</th>
                    <th className="px-5 py-4">وضعیت پرداخت</th>
                    <th className="px-5 py-4">تاریخ ثبت</th>
                    <th className="px-5 py-4">جزئیات</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {orders.map((order) => {
                    const shipping = order.shippingAddress || {};
                    const isPhone = order.orderSource === "phone";
                    const isOnsite = order.paymentMethod === "onsite";

                    return (
                      <tr
                        key={order._id}
                        className="group transition-colors hover:bg-indigo-50/30"
                      >
                        <td className="px-5 py-4">
                          <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-1.5 font-bold text-slate-700 transition group-hover:bg-indigo-100 group-hover:text-indigo-700">
                            {order.orderNumber}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="font-semibold text-slate-800">
                            {shipping.storeName ||
                              order.userId?.storeName ||
                              "کاربر حذف‌شده"}
                          </div>
                          {isPhone && (
                            <span className="mt-1 inline-flex rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                              سفارش تلفنی
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4 text-slate-600" dir="ltr">
                          {shipping.phone || order.userId?.phone || "—"}
                        </td>

                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedAddress({
                                ...shipping,
                                userStoreName:
                                  order.userId?.storeName || "",
                                userPhone: order.userId?.phone || "",
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                          >
                            <MapPin size={15} />
                            {shipping.city || "نامشخص"}
                          </button>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <span className="font-bold text-slate-800">
                            {formatPrice(order.totalAmount)}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${
                              isPhone
                                ? "bg-violet-50 text-violet-700 ring-violet-200"
                                : isOnsite
                                ? "bg-orange-50 text-orange-700 ring-orange-200"
                                : "bg-sky-50 text-sky-700 ring-sky-200"
                            }`}
                          >
                            {isPhone ? (
                              <Phone size={14} />
                            ) : isOnsite ? (
                              <Store size={14} />
                            ) : (
                              <CreditCard size={14} />
                            )}
                            {paymentMethodLabels[order.paymentMethod] ||
                              "نامشخص"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${
                              statusColors[order.status] ||
                              "bg-slate-100 text-slate-600 ring-slate-200"
                            }`}
                          >
                            {statusLabels[order.status] || order.status}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${
                              order.paymentStatus === "paid"
                                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                : order.paymentStatus === "failed"
                                ? "bg-rose-50 text-rose-700 ring-rose-200"
                                : "bg-amber-50 text-amber-700 ring-amber-200"
                            }`}
                          >
                            {paymentLabels[order.paymentStatus] ||
                              order.paymentStatus}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                          {formatDate(order.createdAt)}
                        </td>

                        <td className="px-5 py-4">
                          <Link
                            href={`/admin/orders/${order._id}`}
                            className="inline-flex items-center gap-2 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-600 hover:text-white"
                          >
                            <Eye size={15} />
                            مشاهده
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-4">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={16} />
                صفحه قبل
              </button>

              <span className="text-xs font-medium text-slate-500">
                صفحه{" "}
                <span className="font-bold text-slate-800">
                  {formatNumber(page)}
                </span>{" "}
                از{" "}
                <span className="font-bold text-slate-800">
                  {formatNumber(pagination.totalPages || 1)}
                </span>
              </span>

              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                صفحه بعد
                <ChevronLeft size={16} />
              </button>
            </div>
          </>
        )}
      </div>

      {/* Phone order modal */}
      {showPhoneOrder && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/70 p-3 backdrop-blur-sm md:items-center md:p-6"
          onClick={() => {
            if (!submittingOrder) setShowPhoneOrder(false);
          }}
        >
          <div
            dir="rtl"
            className="my-4 w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-gradient-to-l from-slate-900 to-indigo-950 px-5 py-5 text-white md:px-7">
              <div>
                <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs text-indigo-100">
                  <Phone size={13} />
                  ثبت دستی سفارش
                </div>
                <h2 className="text-xl font-black">
                  ثبت سفارش تلفنی
                </h2>
                <p className="mt-1 text-xs text-slate-300">
                  موجودی محصولات پس از ثبت سفارش به‌صورت خودکار کسر می‌شود.
                </p>
              </div>

              <button
                type="button"
                disabled={submittingOrder}
                onClick={() => setShowPhoneOrder(false)}
                className="rounded-xl bg-white/10 p-2.5 transition hover:bg-white/20 disabled:opacity-40"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={submitPhoneOrder}>
              <div className="max-h-[75vh] space-y-6 overflow-y-auto p-5 md:p-7">
                {phoneOrderError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                    {phoneOrderError}
                  </div>
                )}

                {phoneOrderSuccess && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                    {phoneOrderSuccess}
                  </div>
                )}

                {/* Customer information */}
                <section>
                  <div className="mb-4 flex items-center gap-2">
                    <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
                      <User size={17} />
                    </div>
                    <h3 className="font-bold text-slate-800">
                      مشخصات مشتری
                    </h3>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-2">
                      <span className="text-xs font-semibold text-slate-600">
                        نام فروشگاه / مشتری
                      </span>
                      <input
                        required
                        value={customer.customerName}
                        onChange={(e) =>
                          setCustomer((current) => ({
                            ...current,
                            customerName: e.target.value,
                          }))
                        }
                        placeholder="نام مشتری"
                        className={inputClass}
                      />
                    </label>

                    <label className="space-y-2">
                      <span className="text-xs font-semibold text-slate-600">
                        شماره تماس
                      </span>
                      <input
                        required
                        type="tel"
                        dir="ltr"
                        value={customer.phone}
                        onChange={(e) =>
                          setCustomer((current) => ({
                            ...current,
                            phone: e.target.value,
                          }))
                        }
                        placeholder="09123456789"
                        className={inputClass}
                      />
                    </label>

                    <label className="space-y-2">
                      <span className="text-xs font-semibold text-slate-600">
                        استان
                      </span>
                      <input
                        required
                        value={customer.province}
                        onChange={(e) =>
                          setCustomer((current) => ({
                            ...current,
                            province: e.target.value,
                          }))
                        }
                        placeholder="استان"
                        className={inputClass}
                      />
                    </label>

                    <label className="space-y-2">
                      <span className="text-xs font-semibold text-slate-600">
                        شهر
                      </span>
                      <input
                        required
                        value={customer.city}
                        onChange={(e) =>
                          setCustomer((current) => ({
                            ...current,
                            city: e.target.value,
                          }))
                        }
                        placeholder="شهر"
                        className={inputClass}
                      />
                    </label>

                    <label className="space-y-2 sm:col-span-2">
                      <span className="text-xs font-semibold text-slate-600">
                        آدرس کامل
                      </span>
                      <textarea
                        required
                        rows={3}
                        value={customer.address}
                        onChange={(e) =>
                          setCustomer((current) => ({
                            ...current,
                            address: e.target.value,
                          }))
                        }
                        placeholder="آدرس دقیق مشتری"
                        className={inputClass}
                      />
                    </label>

                    <label className="space-y-2 sm:col-span-2">
                      <span className="text-xs font-semibold text-slate-600">
                        وضعیت پرداخت
                      </span>
                      <select
                        value={customer.paymentStatus}
                        onChange={(e) =>
                          setCustomer((current) => ({
                            ...current,
                            paymentStatus: e.target.value,
                          }))
                        }
                        className={inputClass}
                      >
                        <option value="pending">در انتظار پرداخت</option>
                        <option value="paid">پرداخت شده</option>
                        <option value="failed">پرداخت ناموفق</option>
                      </select>
                    </label>
                  </div>
                </section>

                <div className="border-t border-slate-100" />

                {/* Product selector */}
                <section>
                  <div className="mb-4 flex items-center gap-2">
                    <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
                      <Package size={17} />
                    </div>
                    <h3 className="font-bold text-slate-800">
                      انتخاب محصولات
                    </h3>
                  </div>

                  {productsLoading ? (
                    <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                      <RefreshCw size={16} className="animate-spin" />
                      در حال دریافت محصولات...
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-[1fr_120px_auto]">
                      <select
                        value={selectedProductId}
                        onChange={(e) =>
                          setSelectedProductId(e.target.value)
                        }
                        className={inputClass}
                      >
                        <option value="">انتخاب محصول</option>
                        {products.map((product) => (
                          <option
                            key={product._id}
                            value={product._id}
                            disabled={Number(product.stock || 0) < 1}
                          >
                            {product.name} — موجودی:{" "}
                            {formatNumber(product.stock)}
                          </option>
                        ))}
                      </select>

                      <input
                        type="number"
                        min="1"
                        value={selectedQuantity}
                        onChange={(e) =>
                          setSelectedQuantity(e.target.value)
                        }
                        className={inputClass}
                        placeholder="تعداد"
                      />

                      <button
                        type="button"
                        onClick={addPhoneOrderItem}
                        disabled={!selectedProduct}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus size={17} />
                        افزودن
                      </button>
                    </div>
                  )}

                  {selectedProduct && (
                    <div className="mt-3 rounded-xl bg-indigo-50 p-3 text-xs text-indigo-700">
                      قیمت واحد پس از تخفیف:{" "}
                      <strong>
                        {formatPrice(
                          Math.round(
                            Number(selectedProduct.price) *
                              (1 -
                                Math.min(
                                  99,
                                  Math.max(
                                    0,
                                    Number(selectedProduct.discountPercent) || 0
                                  )
                                ) /
                                  100)
                          )
                        )}
                      </strong>
                      <span className="mx-2">|</span>
                      موجودی: {formatNumber(selectedProduct.stock)}
                    </div>
                  )}
                </section>

                {/* Selected items */}
                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-bold text-slate-800">
                      اقلام سفارش
                    </h3>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                      {formatNumber(phoneOrderItems.length)} محصول
                    </span>
                  </div>

                  {phoneOrderItems.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-400">
                      هنوز محصولی به سفارش اضافه نشده است.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {phoneOrderItems.map((item) => (
                        <div
                          key={item.productId}
                          className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 p-3"
                        >
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                            <Package size={20} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-slate-800">
                              {item.name}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {formatPrice(item.unitPrice)} برای هر عدد
                            </p>
                          </div>

                          <div className="w-24">
                            <label className="mb-1 block text-[10px] text-slate-400">
                              تعداد
                            </label>
                            <input
                              type="number"
                              min="1"
                              max={item.stock}
                              value={item.quantity}
                              onChange={(e) =>
                                updatePhoneItemQuantity(
                                  item.productId,
                                  e.target.value
                                )
                              }
                              className="w-full rounded-lg border border-slate-200 px-2 py-2 text-center text-sm outline-none focus:border-indigo-400"
                            />
                          </div>

                          <div className="min-w-24 text-left">
                            <p className="text-xs text-slate-400">
                              جمع
                            </p>
                            <p className="mt-1 text-sm font-bold text-slate-800">
                              {formatPrice(item.unitPrice * item.quantity)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              removePhoneOrderItem(item.productId)
                            }
                            className="rounded-lg p-2 text-rose-500 transition hover:bg-rose-50"
                            title="حذف محصول"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Total */}
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-indigo-900">
                      <Wallet size={18} />
                      مبلغ کل سفارش
                    </div>
                    <p className="text-xl font-black text-indigo-700">
                      {formatPrice(phoneOrderTotal)}
                    </p>
                  </div>
                  <p className="mt-2 text-[11px] text-indigo-600">
                    قیمت‌ها بر اساس قیمت فعلی محصولات محاسبه می‌شوند.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4 md:px-7">
                <button
                  type="submit"
                  disabled={submittingOrder || phoneOrderItems.length === 0}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submittingOrder ? (
                    <>
                      <RefreshCw size={17} className="animate-spin" />
                      در حال ثبت سفارش...
                    </>
                  ) : (
                    <>
                      <Plus size={17} />
                      ثبت سفارش و ایجاد فاکتور
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={submittingOrder}
                  onClick={() => setShowPhoneOrder(false)}
                  className="rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Address modal */}
      {selectedAddress && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setSelectedAddress(null)}
        >
          <div
            dir="rtl"
            className="w-full max-w-md overflow-hidden rounded-3xl border border-white/20 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-gradient-to-l from-slate-900 to-indigo-950 px-6 py-5 text-white">
              <div>
                <h2 className="text-lg font-bold">آدرس تحویل سفارش</h2>
                <p className="mt-1 text-xs text-slate-300">
                  اطلاعات ثبت‌شده هنگام سفارش
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAddress(null)}
                className="rounded-xl bg-white/10 p-2.5 text-white transition hover:bg-white/20"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-4 p-6 text-sm">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <span className="text-xs text-slate-400">
                  نام فروشگاه
                </span>
                <p className="mt-1.5 font-bold text-slate-800">
                  {selectedAddress.storeName ||
                    selectedAddress.userStoreName ||
                    "—"}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-3.5">
                <span className="text-xs text-slate-400">
                  شماره تماس
                </span>
                <p className="mt-1.5 font-bold text-slate-800" dir="ltr">
                  {selectedAddress.phone ||
                    selectedAddress.userPhone ||
                    "—"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <span className="text-xs text-slate-400">استان</span>
                  <p className="mt-1.5 font-bold text-slate-800">
                    {selectedAddress.province || "—"}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <span className="text-xs text-slate-400">شهر</span>
                  <p className="mt-1.5 font-bold text-slate-800">
                    {selectedAddress.city || "—"}
                  </p>
                </div>
              </div>

              <div>
                <span className="text-xs text-slate-400">
                  آدرس کامل
                </span>
                <p className="mt-2 rounded-2xl border border-slate-100 bg-slate-50 p-4 leading-8 text-slate-700">
                  {selectedAddress.address || "آدرسی ثبت نشده است."}
                </p>
              </div>
            </div>

            <div className="flex gap-3 border-t border-slate-100 p-5">
              <button
                type="button"
                onClick={copyAddress}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
              >
                <Copy size={16} />
                کپی آدرس
              </button>

              <button
                type="button"
                onClick={() => setSelectedAddress(null)}
                className="flex-1 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}