
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  TrendingUp,
  Wallet,
  ShoppingBag,
  Clock,
  AlertCircle,
  RefreshCw,
  Package,
  Printer,
  BarChart3,
  Truck,
  Receipt,
  CalendarDays,
  Search,
  Sparkles,
  ChevronLeft,
  ChartNoAxesCombined,
} from "lucide-react";

import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import DatePicker from "react-multi-date-picker";
import DateObject from "react-date-object";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import gregorian from "react-date-object/calendars/gregorian";
import gregorian_en from "react-date-object/locales/gregorian_en";

const formatMoney = (value) =>
  `${Number(value || 0).toLocaleString("fa-IR")} تومان`;

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("fa-IR");

const formatShamsiDate = (value, includeYear = true) => {
  if (!value) return "—";

  try {
    let date;

    if (
      typeof value === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
      date = new DateObject({
        date: value,
        format: "YYYY-MM-DD",
        calendar: gregorian,
        locale: gregorian_en,
      });
    } else {
      date = new DateObject(new Date(value));
    }

    if (!date.isValid) return "—";

    const converted = date.convert(persian, persian_fa);

    return includeYear
      ? converted.format("YYYY/MM/DD")
      : converted.format("MM/DD");
  } catch {
    return "—";
  }
};

const getLocalISODate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const toPersianDate = (value) => {
  if (!value) return null;

  return new DateObject({
    date: value,
    format: "YYYY-MM-DD",
    calendar: gregorian,
    locale: gregorian_en,
  }).convert(persian, persian_fa);
};

const toGregorianDate = (value) => {
  if (!value) return "";

  return value.convert(gregorian, gregorian_en).format("YYYY-MM-DD");
};

const categoryLabels = {
  damage: "خسارت",
  repair: "تعمیرات",
  return: "مرجوعی",
  packaging: "بسته‌بندی",
  other: "سایر",
};

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
  change,
}) {
  return (
    <div className="group relative overflow-hidden rounded-3xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div
        className={`absolute -left-8 -top-8 h-28 w-28 rounded-full opacity-40 blur-2xl ${color}`}
      />

      <div className="relative">
        <div className="flex items-center justify-between">
          <div className={`rounded-2xl p-3 ${color}`}>
            <Icon size={23} />
          </div>

          {change !== undefined && change !== null && (
            <span
              className={`rounded-full px-3 py-1.5 text-xs font-black ${
                change >= 0
                  ? "bg-green-50 text-green-700"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {change >= 0 ? "+" : ""}
              {formatNumber(change)}٪
            </span>
          )}
        </div>

        <p className="mt-5 text-sm font-bold text-gray-500">
          {title}
        </p>

        <p className="mt-2 break-words text-xl font-black tracking-tight text-gray-900 sm:text-2xl">
          {value}
        </p>

        <p className="mt-2 text-xs leading-6 text-gray-400">
          {description}
        </p>
      </div>
    </div>
  );
}

function SectionTitle({ icon: Icon, title, description, children }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="rounded-2xl bg-pink-50 p-3 text-pink-600">
          <Icon size={21} />
        </div>

        <div>
          <h2 className="font-black text-gray-900">{title}</h2>
          {description && (
            <p className="mt-1 text-xs text-gray-400">{description}</p>
          )}
        </div>
      </div>

      {children}
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  const item = payload[0]?.payload;

  return (
    <div className="min-w-[210px] rounded-2xl border border-gray-100 bg-white p-4 text-right shadow-2xl">
      <p className="mb-3 border-b border-gray-100 pb-3 text-xs font-black text-gray-700">
        {formatShamsiDate(item?.date || label)}
      </p>

      {payload.map((entry) => (
        <div
          key={entry.dataKey}
          className="mb-2 flex items-center justify-between gap-5 text-xs"
        >
          <span style={{ color: entry.color }}>{entry.name}</span>
          <strong className="text-gray-800">
            {entry.value === null || entry.value === undefined
              ? "نامشخص"
              : formatMoney(entry.value)}
          </strong>
        </div>
      ))}
    </div>
  );
}

function getWeekStart(dateString) {
  const date = new Date(`${dateString}T00:00:00Z`);
  const day = date.getUTCDay();
  const difference = day === 0 ? 6 : day - 1;

  date.setUTCDate(date.getUTCDate() - difference);

  return date.toISOString().slice(0, 10);
}

function aggregateChartData(data, mode) {
  if (mode === "daily") return data;

  const groups = new Map();

  for (const item of data) {
    const key =
      mode === "weekly"
        ? getWeekStart(item.date)
        : item.date.slice(0, 7);

    if (!groups.has(key)) {
      groups.set(key, {
        date: key,
        revenue: 0,
        profit: 0,
        netProfit: 0,
        pending: 0,
        costOfGoods: 0,
        purchaseShipping: 0,
        expenses: 0,
        orders: 0,
        hasUnknownProfit: false,
      });
    }

    const group = groups.get(key);

    group.revenue += Number(item.revenue || 0);
    group.pending += Number(item.pending || 0);
    group.orders += Number(item.orders || 0);
    group.costOfGoods += Number(item.costOfGoods || 0);
    group.purchaseShipping += Number(item.purchaseShipping || 0);
    group.expenses += Number(item.expenses || 0);

    if (item.profit === null || item.profit === undefined) {
      group.hasUnknownProfit = true;
    } else {
      group.profit += Number(item.profit);
    }
  }

  return Array.from(groups.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((group) => {
      const profit = group.hasUnknownProfit ? null : group.profit;

      return {
        ...group,
        profit,
        netProfit: profit === null ? null : profit - group.expenses,
      };
    });
}

function calculateChange(current, previous) {
  if (!previous) return current > 0 ? 100 : 0;

  return Math.round(
    ((current - previous) / Math.abs(previous)) * 100
  );
}

function IncomeChart({ data }) {
  const [mode, setMode] = useState("daily");

  const chartData = useMemo(
    () => aggregateChartData(data, mode),
    [data, mode]
  );

  return (
    <section className="mt-6 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
      <SectionTitle
        icon={ChartNoAxesCombined}
        title="روند درآمد و سود"
        description="بررسی تغییرات مالی در طول زمان"
      >
        <div className="flex flex-wrap gap-1 rounded-xl bg-gray-100 p-1">
          {[
            { label: "روزانه", value: "daily" },
            { label: "هفتگی", value: "weekly" },
            { label: "ماهانه", value: "monthly" },
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setMode(item.value)}
              className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                mode === item.value
                  ? "bg-white text-pink-600 shadow-sm"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </SectionTitle>

      {!chartData.length ? (
        <p className="py-16 text-center text-sm text-gray-400">
          اطلاعاتی برای نمایش وجود ندارد.
        </p>
      ) : (
        <div className="h-[340px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 10, right: 5, left: 5, bottom: 5 }}
            >
              <CartesianGrid stroke="#f1f5f9" strokeDasharray="4 4" />

              <XAxis
                dataKey="date"
                tickFormatter={(value) => formatShamsiDate(value, false)}
                tick={{ fontSize: 11, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
                minTickGap={25}
              />

              <YAxis
                orientation="right"
                tickFormatter={formatNumber}
                tick={{ fontSize: 10, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
                width={70}
              />

              <Tooltip content={<CustomTooltip />} />

              <Legend
                verticalAlign="top"
                align="right"
                iconType="circle"
                wrapperStyle={{ fontSize: 11, paddingBottom: 20 }}
              />

              <Area
                type="monotone"
                dataKey="revenue"
                name="درآمد"
                stroke="#ec4899"
                fill="#fce7f3"
                strokeWidth={2.5}
                activeDot={{ r: 5 }}
              />

              <Line
                type="monotone"
                dataKey="profit"
                name="سود قبل از هزینه‌های جانبی"
                stroke="#16a34a"
                strokeWidth={2}
                connectNulls={false}
                dot={{ r: 3 }}
              />

              <Line
                type="monotone"
                dataKey="netProfit"
                name="سود خالص"
                stroke="#2563eb"
                strokeWidth={3}
                connectNulls={false}
                dot={{ r: 3 }}
                activeDot={{ r: 6 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="mt-3 rounded-xl bg-blue-50 p-3 text-xs leading-6 text-blue-700">
        سود خالص پس از کسر هزینه‌های غیرمنتظره ثبت‌شده محاسبه می‌شود.
      </p>
    </section>
  );
}

function CostChart({ data }) {
  return (
    <section className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
      <SectionTitle
        icon={BarChart3}
        title="درآمد در برابر هزینه‌ها"
        description="مقایسه فروش و هزینه‌های ثبت‌شده"
      />

      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 5, right: 0, left: 0, bottom: 5 }}
          >
            <CartesianGrid stroke="#f1f5f9" strokeDasharray="4 4" />

            <XAxis
              dataKey="date"
              tickFormatter={(value) => formatShamsiDate(value, false)}
              tick={{ fontSize: 10, fill: "#9ca3af" }}
              axisLine={false}
              tickLine={false}
              minTickGap={20}
            />

            <YAxis
              orientation="right"
              tickFormatter={formatNumber}
              tick={{ fontSize: 10, fill: "#9ca3af" }}
              axisLine={false}
              tickLine={false}
              width={65}
            />

            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: 11 }} />

            <Bar
              dataKey="revenue"
              name="درآمد"
              fill="#ec4899"
              radius={[5, 5, 0, 0]}
            />

            <Bar
              dataKey="costOfGoods"
              name="بهای کالا"
              fill="#8b5cf6"
              radius={[5, 5, 0, 0]}
            />

            <Bar
              dataKey="purchaseShipping"
              name="حمل خرید"
              fill="#f59e0b"
              radius={[5, 5, 0, 0]}
            />

            <Bar
              dataKey="expenses"
              name="هزینه‌های جانبی"
              fill="#ef4444"
              radius={[5, 5, 0, 0]}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export default function IncomePage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("30");
  const [search, setSearch] = useState("");

  const loadIncome = useCallback(async (start, end) => {
    if (!start || !end) return;

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        from: start,
        to: end,
      });

      const [incomeResponse, expensesResponse] = await Promise.all([
        fetch(`/api/admin/income?${params}`, {
          cache: "no-store",
        }),
        fetch("/api/admin/expenses", {
          cache: "no-store",
        }),
      ]);

      const [result, expensesResult] = await Promise.all([
        incomeResponse.json(),
        expensesResponse.json(),
      ]);

      if (!incomeResponse.ok || !result.success) {
        throw new Error(
          result.message || "دریافت گزارش درآمد ناموفق بود."
        );
      }

      if (!expensesResponse.ok || !expensesResult.success) {
        throw new Error(
          expensesResult.message || "دریافت هزینه‌ها ناموفق بود."
        );
      }

      const allExpenses = expensesResult.expenses || [];

      const filteredExpenses = allExpenses.filter((expense) => {
        const date = new Date(expense.expenseDate);

        if (isNaN(date.getTime())) return false;

        const expenseDate = getLocalISODate(date);

        return expenseDate >= start && expenseDate <= end;
      });

      setData(result);
      setExpenses(filteredExpenses);
    } catch (err) {
      setError(err.message || "خطا در دریافت اطلاعات");
      setData(null);
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const today = new Date();
    const start = new Date();

    start.setDate(today.getDate() - 29);

    const startDate = getLocalISODate(start);
    const endDate = getLocalISODate(today);

    setFrom(startDate);
    setTo(endDate);

    loadIncome(startDate, endDate);
  }, [loadIncome]);

  const changePeriod = (days) => {
    const today = new Date();
    const start = new Date();

    if (days === "all") {
      start.setFullYear(2020, 0, 1);
    } else {
      start.setDate(today.getDate() - Number(days) + 1);
    }

    const startDate = getLocalISODate(start);
    const endDate = getLocalISODate(today);

    setPeriod(String(days));
    setFrom(startDate);
    setTo(endDate);

    loadIncome(startDate, endDate);
  };

  const applyDateRange = () => {
    if (!from || !to) {
      setError("لطفاً تاریخ شروع و پایان را انتخاب کن.");
      return;
    }

    if (from > to) {
      setError("تاریخ شروع نمی‌تواند بعد از تاریخ پایان باشد.");
      return;
    }

    setPeriod("");
    loadIncome(from, to);
  };

  const summary = data?.summary || {};
  const dailyData = data?.dailyData || [];
  const topProducts = data?.topProducts || [];
  const transactions = data?.transactions || [];
  const comparison = data?.comparison || {};

  const totalUnexpectedExpenses = useMemo(
    () =>
      expenses.reduce(
        (sum, expense) => sum + Number(expense.amount || 0),
        0
      ),
    [expenses]
  );

  const netProfit =
    summary.grossProfit === null ||
    summary.grossProfit === undefined
      ? null
      : Number(summary.grossProfit) - totalUnexpectedExpenses;

  const expensesByDate = useMemo(() => {
    const map = new Map();

    for (const expense of expenses) {
      const date = new Date(expense.expenseDate);

      if (isNaN(date.getTime())) continue;

      const key = getLocalISODate(date);

      map.set(
        key,
        (map.get(key) || 0) + Number(expense.amount || 0)
      );
    }

    return map;
  }, [expenses]);

  const chartData = useMemo(
    () =>
      dailyData.map((item) => {
        const expensesForDay = expensesByDate.get(item.date) || 0;

        const profit =
          item.profit === null || item.profit === undefined
            ? null
            : Number(item.profit);

        return {
          ...item,
          expenses: expensesForDay,
          netProfit:
            profit === null ? null : profit - expensesForDay,
        };
      }),
    [dailyData, expensesByDate]
  );

  const filteredTransactions = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return transactions;

    return transactions.filter((item) =>
      `${item.customerName || ""} ${item.orderNumber || ""}`
        .toLowerCase()
        .includes(term)
    );
  }, [transactions, search]);

  const revenueChange =
    comparison.paidRevenue !== undefined
      ? calculateChange(
          summary.paidRevenue || 0,
          comparison.paidRevenue || 0
        )
      : null;

  const profitChange =
    summary.grossProfit !== null &&
    summary.grossProfit !== undefined &&
    comparison.grossProfit !== null &&
    comparison.grossProfit !== undefined
      ? calculateChange(
          summary.grossProfit,
          comparison.grossProfit
        )
      : null;

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#f7f8fc] px-4 py-6 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <header className="relative mb-7 overflow-hidden rounded-3xl bg-gradient-to-l from-[#831843] via-[#be185d] to-[#ec4899] p-6 text-white shadow-xl shadow-pink-200/40 sm:p-8">
          <div className="absolute -left-12 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-24 right-1/3 h-56 w-56 rounded-full bg-white/10 blur-2xl" />

          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link
                href="/admin"
                className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/25"
              >
                <ArrowRight size={16} />
                بازگشت به پنل مدیریت
              </Link>

              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-white/15 p-3">
                  <TrendingUp size={27} />
                </div>

                <div>
                  <h1 className="text-2xl font-black sm:text-3xl">
                    گزارش درآمد و سود
                  </h1>
                  <p className="mt-2 text-sm text-pink-100">
                    مدیریت و تحلیل عملکرد مالی فروشگاه
                  </p>
                </div>
              </div>

              {from && to && (
                <p className="mt-5 flex items-center gap-2 text-xs text-pink-100">
                  <CalendarDays size={15} />
                  از {formatShamsiDate(from)} تا {formatShamsiDate(to)}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/20"
              >
                <Printer size={17} />
                چاپ گزارش
              </button>

              <button
                onClick={() => loadIncome(from, to)}
                disabled={loading || !from || !to}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-black text-pink-700 shadow-lg transition hover:bg-pink-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={loading ? "animate-spin" : ""}
                />
                بروزرسانی
              </button>
            </div>
          </div>
        </header>

        <section className="mb-6 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <SectionTitle
            icon={CalendarDays}
            title="فیلتر بازه زمانی"
            description="گزارش مالی را برای بازه دلخواه مشاهده کن"
          />

          <div className="mb-5 flex flex-wrap gap-2">
            {[
              { label: "۷ روز اخیر", value: "7" },
              { label: "۳۰ روز اخیر", value: "30" },
              { label: "۹۰ روز اخیر", value: "90" },
              { label: "یک سال اخیر", value: "365" },
              { label: "همه", value: "all" },
            ].map((item) => (
              <button
                key={item.value}
                onClick={() => changePeriod(item.value)}
                className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  period === item.value
                    ? "bg-pink-600 text-white shadow-lg shadow-pink-200"
                    : "bg-gray-50 text-gray-600 hover:bg-pink-50 hover:text-pink-600"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
            <div>
              <label className="mb-2 block text-sm font-bold text-gray-600">
                از تاریخ
              </label>

              <DatePicker
                calendar={persian}
                locale={persian_fa}
                value={toPersianDate(from)}
                onChange={(value) =>
                  setFrom(value ? toGregorianDate(value) : "")
                }
                format="YYYY/MM/DD"
                calendarPosition="bottom-right"
                inputClass="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-bold text-gray-700 outline-none transition focus:border-pink-400 focus:bg-white focus:ring-4 focus:ring-pink-50"
                placeholder="انتخاب تاریخ شروع"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-gray-600">
                تا تاریخ
              </label>

              <DatePicker
                calendar={persian}
                locale={persian_fa}
                value={toPersianDate(to)}
                onChange={(value) =>
                  setTo(value ? toGregorianDate(value) : "")
                }
                format="YYYY/MM/DD"
                calendarPosition="bottom-right"
                inputClass="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-bold text-gray-700 outline-none transition focus:border-pink-400 focus:bg-white focus:ring-4 focus:ring-pink-50"
                placeholder="انتخاب تاریخ پایان"
              />
            </div>

            <button
              onClick={applyDateRange}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 py-3 text-sm font-black text-white transition hover:bg-pink-700 disabled:opacity-50"
            >
              <Search size={17} />
              اعمال فیلتر
            </button>
          </div>
        </section>

        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-medium text-red-600">
            <AlertCircle size={20} />
            {error}
          </div>
        )}

        {loading && (
          <div className="mb-6 rounded-3xl border border-gray-100 bg-white p-12 text-center shadow-sm">
            <RefreshCw
              size={30}
              className="mx-auto animate-spin text-pink-500"
            />
            <p className="mt-4 text-sm font-bold text-gray-500">
              در حال دریافت گزارش مالی...
            </p>
          </div>
        )}

        {!loading && data && (
          <>
            <div className="mb-5 flex items-center gap-2">
              <Sparkles size={18} className="text-pink-500" />
              <h2 className="font-black text-gray-800">
                خلاصه وضعیت مالی
              </h2>
              <span className="rounded-full bg-pink-50 px-3 py-1 text-xs font-bold text-pink-600">
                {formatShamsiDate(from)} تا {formatShamsiDate(to)}
              </span>
            </div>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard
                title="درآمد واقعی"
                value={formatMoney(summary.paidRevenue)}
                description={`${formatNumber(summary.paidOrders)} سفارش پرداخت‌شده`}
                icon={Wallet}
                color="bg-green-50 text-green-600"
                change={revenueChange}
              />

              <StatCard
                title="سود قبل از هزینه‌های جانبی"
                value={
                  summary.grossProfit == null
                    ? "نامشخص"
                    : formatMoney(summary.grossProfit)
                }
                description={
                  summary.unknownProfitOrders > 0
                    ? `${formatNumber(summary.unknownProfitOrders)} سفارش با بهای خرید ناقص`
                    : "پس از کسر بهای خرید کالا و حمل خرید"
                }
                icon={TrendingUp}
                color="bg-emerald-50 text-emerald-600"
                change={profitChange}
              />

              <StatCard
                title="هزینه‌های غیرمنتظره"
                value={formatMoney(totalUnexpectedExpenses)}
                description={`${formatNumber(expenses.length)} هزینه ثبت‌شده در این بازه`}
                icon={Receipt}
                color="bg-red-50 text-red-600"
              />

              <StatCard
                title="سود خالص نهایی"
                value={
                  netProfit === null
                    ? "نامشخص"
                    : formatMoney(netProfit)
                }
                description="پس از کسر هزینه‌های غیرمنتظره"
                icon={TrendingUp}
                color="bg-blue-50 text-blue-600"
              />

              <StatCard
                title="هزینه حمل خرید"
                value={formatMoney(summary.purchaseShipping)}
                description="مجموع هزینه حمل فاکتورهای خرید"
                icon={Truck}
                color="bg-orange-50 text-orange-600"
              />

              <StatCard
                title="مطالبات پرداخت‌نشده"
                value={formatMoney(summary.pendingClaims)}
                description={`${formatNumber(summary.pendingOrders)} سفارش در انتظار پرداخت`}
                icon={Clock}
                color="bg-amber-50 text-amber-600"
              />

              <StatCard
                title="بهای تمام‌شده کالا"
                value={
                  summary.costOfGoods == null
                    ? "نامشخص"
                    : formatMoney(summary.costOfGoods)
                }
                description="هزینه خرید کالاهای فروخته‌شده"
                icon={Package}
                color="bg-purple-50 text-purple-600"
              />

              <StatCard
                title="سفارش‌های ناموفق"
                value={formatMoney(summary.failedAmount)}
                description={`${formatNumber(summary.failedOrders)} سفارش ناموفق`}
                icon={AlertCircle}
                color="bg-rose-50 text-rose-600"
              />

              <StatCard
                title="تعداد کالاهای فروخته‌شده"
                value={formatNumber(summary.totalItemsSold)}
                description="مجموع تعداد اقلام سفارش‌ها"
                icon={ShoppingBag}
                color="bg-pink-50 text-pink-600"
              />
            </section>

            <IncomeChart data={chartData} />

            <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
              <CostChart data={chartData} />

              <section className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
                <SectionTitle
                  icon={BarChart3}
                  title="خلاصه عملکرد"
                  description="شاخص‌های مهم بازه انتخاب‌شده"
                />

                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                    <span className="text-sm text-gray-500">
                      میانگین مبلغ سفارش
                    </span>
                    <strong className="text-sm text-gray-800">
                      {summary.paidOrders
                        ? formatMoney(
                            Math.round(
                              summary.paidRevenue / summary.paidOrders
                            )
                          )
                        : "—"}
                    </strong>
                  </div>

                  <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                    <span className="text-sm text-gray-500">
                      نرخ پرداخت سفارش‌ها
                    </span>
                    <strong className="text-sm text-gray-800">
                      {formatNumber(
                        summary.paidOrders +
                          summary.pendingOrders +
                          summary.failedOrders
                          ? Math.round(
                              (summary.paidOrders /
                                (summary.paidOrders +
                                  summary.pendingOrders +
                                  summary.failedOrders)) *
                                100
                            )
                          : 0
                      )}
                      ٪
                    </strong>
                  </div>

                  <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                    <span className="text-sm text-gray-500">
                      سود متوسط هر سفارش
                    </span>
                    <strong className="text-sm text-gray-800">
                      {summary.grossProfit == null ||
                      !summary.paidOrders
                        ? "نامشخص"
                        : formatMoney(
                            Math.round(
                              summary.grossProfit / summary.paidOrders
                            )
                          )}
                    </strong>
                  </div>

                  <div className="flex items-center justify-between rounded-2xl bg-blue-50 p-4">
                    <span className="text-sm font-bold text-blue-700">
                      سود خالص پس از هزینه‌ها
                    </span>
                    <strong className="text-sm font-black text-blue-700">
                      {netProfit === null
                        ? "نامشخص"
                        : formatMoney(netProfit)}
                    </strong>
                  </div>
                </div>
              </section>
            </div>

            <section className="mt-6 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
              <SectionTitle
                icon={Receipt}
                title="هزینه‌های غیرمنتظره"
                description="هزینه‌هایی که از سود نهایی کسر شده‌اند"
              >
                <Link
                  href="/admin/expenses"
                  className="inline-flex items-center gap-2 rounded-xl bg-pink-50 px-4 py-2.5 text-xs font-black text-pink-600 transition hover:bg-pink-100"
                >
                  مدیریت هزینه‌ها
                  <ChevronLeft size={16} />
                </Link>
              </SectionTitle>

              {expenses.length === 0 ? (
                <div className="rounded-2xl bg-gray-50 py-10 text-center">
                  <Receipt
                    size={30}
                    className="mx-auto text-gray-300"
                  />
                  <p className="mt-3 text-sm text-gray-400">
                    در این بازه هزینه‌ای ثبت نشده است.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-right text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 bg-gray-50 text-xs text-gray-400">
                        <th className="rounded-r-xl px-4 py-4 font-bold">عنوان</th>
                        <th className="px-4 py-4 font-bold">دسته‌بندی</th>
                        <th className="px-4 py-4 font-bold">تاریخ</th>
                        <th className="rounded-l-xl px-4 py-4 font-bold">مبلغ</th>
                      </tr>
                    </thead>

                    <tbody>
                      {expenses.map((expense) => (
                        <tr
                          key={expense._id}
                          className="border-b border-gray-50 transition hover:bg-pink-50/40 last:border-0"
                        >
                          <td className="px-4 py-4 font-bold text-gray-800">
                            {expense.title}
                          </td>

                          <td className="px-4 py-4">
                            <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-bold text-gray-600">
                              {categoryLabels[expense.category] || "سایر"}
                            </span>
                          </td>

                          <td className="px-4 py-4 text-gray-600">
                            {formatShamsiDate(expense.expenseDate)}
                          </td>

                          <td className="px-4 py-4 font-black text-red-600">
                            {formatMoney(expense.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="mt-6 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
              <SectionTitle
                icon={Package}
                title="محصولات برتر"
                description="محصولات پرفروش در بازه انتخابی"
              />

              {topProducts.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-400">
                  اطلاعاتی وجود ندارد.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-right text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 bg-gray-50 text-xs text-gray-400">
                        <th className="rounded-r-xl px-4 py-4 font-bold">محصول</th>
                        <th className="px-4 py-4 font-bold">تعداد فروش</th>
                        <th className="px-4 py-4 font-bold">مبلغ فروش</th>
                        <th className="rounded-l-xl px-4 py-4 font-bold">سود</th>
                      </tr>
                    </thead>

                    <tbody>
                      {topProducts.map((product, index) => (
                        <tr
                          key={product.productId || product.name || index}
                          className="border-b border-gray-50 transition hover:bg-pink-50/40 last:border-0"
                        >
                          <td className="px-4 py-4 font-bold text-gray-800">
                            {product.name || "محصول"}
                          </td>

                          <td className="px-4 py-4 text-gray-600">
                            {formatNumber(product.quantity)}
                          </td>

                          <td className="px-4 py-4 text-gray-600">
                            {formatMoney(product.revenue)}
                          </td>

                          <td className="px-4 py-4 font-black text-green-600">
                            {product.profit == null
                              ? "نامشخص"
                              : formatMoney(product.profit)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="mt-6 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
              <SectionTitle
                icon={ShoppingBag}
                title="سفارش‌های این بازه"
                description={`${formatNumber(filteredTransactions.length)} سفارش`}
              >
                <div className="relative w-full sm:max-w-xs">
                  <Search
                    size={17}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="جستجوی مشتری یا شماره سفارش..."
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pr-10 pl-4 text-sm outline-none transition focus:border-pink-400 focus:bg-white"
                  />
                </div>
              </SectionTitle>

              {filteredTransactions.length === 0 ? (
                <div className="rounded-2xl bg-gray-50 py-10 text-center">
                  <ShoppingBag
                    size={30}
                    className="mx-auto text-gray-300"
                  />
                  <p className="mt-3 text-sm text-gray-400">
                    سفارشی پیدا نشد.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-right text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 bg-gray-50 text-xs text-gray-400">
                        <th className="rounded-r-xl px-4 py-4 font-bold">شماره سفارش</th>
                        <th className="px-4 py-4 font-bold">مشتری</th>
                        <th className="px-4 py-4 font-bold">تاریخ</th>
                        <th className="px-4 py-4 font-bold">مبلغ</th>
                        <th className="px-4 py-4 font-bold">وضعیت پرداخت</th>
                        <th className="rounded-l-xl px-4 py-4 font-bold">جزئیات</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredTransactions.map((order, index) => (
                        <tr
                          key={order._id || index}
                          className="border-b border-gray-50 transition hover:bg-pink-50/40 last:border-0"
                        >
                          <td className="px-4 py-4 font-bold text-gray-800">
                            {order.orderNumber || "—"}
                          </td>

                          <td className="px-4 py-4 text-gray-600">
                            {order.customerName || "مشتری"}
                          </td>

                          <td className="px-4 py-4 text-gray-600">
                            {formatShamsiDate(order.createdAt)}
                          </td>

                          <td className="px-4 py-4 font-bold text-gray-800">
                            {formatMoney(order.totalAmount)}
                          </td>

                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${
                                order.paymentStatus === "paid"
                                  ? "bg-green-50 text-green-700"
                                  : order.paymentStatus === "failed"
                                    ? "bg-red-50 text-red-700"
                                    : "bg-orange-50 text-orange-700"
                              }`}
                            >
                              {order.paymentStatus === "paid"
                                ? "پرداخت‌شده"
                                : order.paymentStatus === "failed"
                                  ? "ناموفق"
                                  : "در انتظار پرداخت"}
                            </span>
                          </td>

                          <td className="px-4 py-4">
                            <Link
                              href={`/admin/orders/${order._id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-pink-50 px-3 py-2 text-xs font-black text-pink-600 transition hover:bg-pink-100"
                            >
                              مشاهده
                              <ChevronLeft size={14} />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <div className="mt-6 flex items-start gap-3 rounded-2xl border border-orange-100 bg-orange-50 p-4 text-xs leading-7 text-orange-800">
              <AlertCircle size={19} className="mt-1 shrink-0" />
              <p>
                سود خالص از کسر بهای خرید کالا، هزینه حمل خرید و هزینه‌های
                غیرمنتظره ثبت‌شده در بازه انتخابی محاسبه می‌شود. اگر بهای
                خرید سفارش‌ها ناقص باشد، سود خالص نمایش داده نمی‌شود.
              </p>
            </div>
          </>
        )}
      </div>

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }

          button,
          a,
          input {
            display: none !important;
          }

          main {
            padding: 0 !important;
            background: white !important;
          }

          section,
          header {
            break-inside: avoid;
            box-shadow: none !important;
          }
        }
      `}</style>
    </main>
  );
}
