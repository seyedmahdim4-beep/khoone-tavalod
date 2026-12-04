
"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import DatePicker, { DateObject } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import {
  ArrowRight,
  Plus,
  Trash2,
  Save,
  Printer,
} from "lucide-react";

const money = (value) =>
  Number(value || 0).toLocaleString("fa-IR");

const numericValue = (value) => {
  if (value === "" || value === null || value === undefined) return 0;
  return Math.max(0, Number(value) || 0);
};

function toPersianDate(value) {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new DateObject({
    date,
    calendar: persian,
    locale: persian_fa,
  });
}

export default function InvoicePage() {
  const { id } = useParams();

  const [invoice, setInvoice] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!id) return;

    async function loadInvoice() {
      try {
        const response = await fetch(
          `/api/admin/orders/${id}/invoice`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "دریافت فاکتور ناموفق بود.");
        }

        setInvoice(data.invoice);
        setProducts(data.products || []);
      } catch (err) {
        setError(err.message || "خطا در دریافت فاکتور");
      } finally {
        setLoading(false);
      }
    }

    loadInvoice();
  }, [id]);

  function update(field, value) {
    setInvoice((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  function updateItem(index, field, value) {
    setInvoice((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  }

  function selectProduct(index, productId) {
    const product = products.find(
      (item) => item._id === productId
    );

    if (!product) {
      updateItem(index, "productId", null);
      return;
    }

    setInvoice((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index
          ? {
              ...item,
              productId: product._id,
              name: product.name,
              unitPrice: product.price,
            }
          : item
      ),
    }));
  }

  function addItem() {
    update("items", [
      ...(invoice.items || []),
      {
        name: "",
        productId: null,
        quantity: 1,
        unitPrice: 0,
      },
    ]);
  }

  function removeItem(index) {
    update(
      "items",
      invoice.items.filter((_, i) => i !== index)
    );
  }

  const subtotal = useMemo(
    () =>
      invoice?.items?.reduce(
        (sum, item) =>
          sum +
          numericValue(item.quantity) *
            numericValue(item.unitPrice),
        0
      ) || 0,
    [invoice]
  );

  const discountAmount = numericValue(invoice?.discountAmount);
  const shippingAmount = numericValue(invoice?.shippingAmount);
  const previousDebtAmount = numericValue(invoice?.previousDebtAmount);

  const total = Math.max(
    0,
    subtotal -
      discountAmount +
      shippingAmount +
      previousDebtAmount
  );

  const paidAmount = numericValue(invoice?.paidAmount);
  const balance = total - paidAmount;
  const debtAmount = Math.max(0, balance);
  const creditAmount = Math.max(0, -balance);

  async function saveInvoice() {
    try {
      setSaving(true);
      setError("");
      setMessage("");

      const payload = {
        ...invoice,
        items: (invoice.items || []).map((item) => ({
          name: item.name,
          productId: item.productId || null,
          quantity: numericValue(item.quantity),
          unitPrice: numericValue(item.unitPrice),
        })),
        subtotalAmount: subtotal,
        totalAmount: total,
        discountAmount,
        shippingAmount,
        previousDebtAmount,
      };

      const response = await fetch(
        `/api/admin/orders/${id}/invoice`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "ذخیره فاکتور ناموفق بود.");
      }

      setInvoice(data.invoice);
      setMessage("فاکتور با موفقیت ذخیره شد.");
    } catch (err) {
      setError(err.message || "خطا در ذخیره فاکتور");
    } finally {
      setSaving(false);
    }
  }

  function printInvoice() {
    window.print();
  }

  if (loading) {
    return (
      <div dir="rtl" className="p-8 text-center">
        در حال دریافت فاکتور...
      </div>
    );
  }

  if (!invoice) {
    return (
      <div dir="rtl" className="p-8 text-red-600">
        {error || "فاکتور پیدا نشد."}
      </div>
    );
  }

  const invoiceDate = toPersianDate(invoice.invoiceDate);

  const inputClass =
    "mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-pink-400 focus:ring-2 focus:ring-pink-100";

  const labelClass = "block text-xs font-bold text-slate-700";

  const sectionClass =
    "rounded-2xl border border-slate-200 bg-white p-4 md:p-5";

  return (
    <main
      dir="rtl"
      className="invoice-page min-h-screen bg-slate-50 p-4 md:p-8"
    >
      <div className="no-print mx-auto mb-5 flex max-w-5xl flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href={`/admin/orders/${id}`}
            className="mb-3 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-100"
          >
            <ArrowRight size={17} />
            بازگشت به سفارش
          </Link>

          <h1 className="text-xl font-black text-slate-900">
            فاکتور خونه تولد
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            ویرایش و چاپ فاکتور سفارش با فرمت A5
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={saveInvoice}
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-pink-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-pink-700 disabled:opacity-50"
          >
            <Save size={16} />
            {saving ? "در حال ذخیره..." : "ذخیره فاکتور"}
          </button>

          <button
            type="button"
            onClick={printInvoice}
            className="flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-900"
          >
            <Printer size={16} />
            چاپ / ذخیره PDF
          </button>
        </div>
      </div>

      <div className="no-print mx-auto mb-5 max-w-5xl space-y-2">
        {error && (
          <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {message && (
          <p className="rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}
      </div>

      <section className="no-print mx-auto mb-6 max-w-5xl space-y-5">
        <div className={sectionClass}>
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <div className="h-8 w-1 rounded-full bg-pink-500" />
            <h2 className="font-black text-slate-800">
              اطلاعات فاکتور
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <label className={labelClass}>
              شماره فاکتور
              <input
                value={invoice.invoiceNumber || ""}
                onChange={(e) =>
                  update("invoiceNumber", e.target.value)
                }
                className={inputClass}
              />
            </label>

            <div className={labelClass}>
              <label className="mb-2 block">تاریخ شمسی</label>
              <DatePicker
                calendar={persian}
                locale={persian_fa}
                calendarPosition="bottom-right"
                value={invoiceDate}
                onChange={(date) => {
                  if (date) {
                    update("invoiceDate", date.toDate().toISOString());
                  }
                }}
                format="YYYY/MM/DD"
                inputClass={inputClass}
                containerClassName="w-full"
                placeholder="انتخاب تاریخ"
              />
            </div>

            <label className={labelClass}>
              عنوان فاکتور
              <input
                value={invoice.title || ""}
                onChange={(e) => update("title", e.target.value)}
                className={inputClass}
              />
            </label>
          </div>
        </div>

        <div className={sectionClass}>
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <div className="h-8 w-1 rounded-full bg-pink-500" />
            <h2 className="font-black text-slate-800">
              مشخصات فروشنده و خریدار
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <h3 className="rounded-xl bg-pink-50 px-3 py-2 text-sm font-black text-pink-700">
                مشخصات فروشنده
              </h3>

              <label className={labelClass}>
                نام فروشنده
                <input
                  value={invoice.sellerName || ""}
                  onChange={(e) =>
                    update("sellerName", e.target.value)
                  }
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                تلفن فروشنده
                <input
                  value={invoice.sellerPhone || ""}
                  onChange={(e) =>
                    update("sellerPhone", e.target.value)
                  }
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                نشانی فروشنده
                <textarea
                  rows={3}
                  value={invoice.sellerAddress || ""}
                  onChange={(e) =>
                    update("sellerAddress", e.target.value)
                  }
                  className={inputClass}
                />
              </label>
            </div>

            <div className="space-y-4">
              <h3 className="rounded-xl bg-pink-50 px-3 py-2 text-sm font-black text-pink-700">
                مشخصات خریدار
              </h3>

              <label className={labelClass}>
                نام مشتری / فروشگاه
                <input
                  value={invoice.customerName || ""}
                  onChange={(e) =>
                    update("customerName", e.target.value)
                  }
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                تلفن مشتری
                <input
                  value={invoice.customerPhone || ""}
                  onChange={(e) =>
                    update("customerPhone", e.target.value)
                  }
                  className={inputClass}
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className={labelClass}>
                  استان
                  <input
                    value={invoice.customerProvince || ""}
                    onChange={(e) =>
                      update("customerProvince", e.target.value)
                    }
                    className={inputClass}
                  />
                </label>

                <label className={labelClass}>
                  شهر
                  <input
                    value={invoice.customerCity || ""}
                    onChange={(e) =>
                      update("customerCity", e.target.value)
                    }
                    className={inputClass}
                  />
                </label>
              </div>

              <label className={labelClass}>
                آدرس خریدار
                <textarea
                  rows={3}
                  value={invoice.customerAddress || ""}
                  onChange={(e) =>
                    update("customerAddress", e.target.value)
                  }
                  className={inputClass}
                />
              </label>
            </div>
          </div>
        </div>

        <div className={sectionClass}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-1 rounded-full bg-pink-500" />
              <h2 className="font-black text-slate-800">
                اقلام فاکتور
              </h2>
            </div>

            <button
              type="button"
              onClick={addItem}
              className="flex items-center gap-2 rounded-xl bg-pink-50 px-3 py-2 text-xs font-bold text-pink-700 transition hover:bg-pink-100"
            >
              <Plus size={16} />
              افزودن کالا
            </button>
          </div>

          <p className="mb-3 text-xs leading-6 text-slate-500">
            برای کسر موجودی، کالا را از فهرست انبار انتخاب کن.
            کالاهای غیرفعال هم قابل انتخاب هستند. کالای دستی بدون
            اتصال به انبار ثبت می‌شود و موجودی آن تغییر نمی‌کند.
          </p>

          <div className="space-y-3">
            {(invoice.items || []).map((item, index) => (
              <div
                key={index}
                className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 md:grid-cols-[1fr_100px_1fr_42px]"
              >
                <div className={labelClass}>
                  انتخاب از انبار
                  <select
                    value={item.productId || ""}
                    onChange={(e) =>
                      selectProduct(index, e.target.value)
                    }
                    className="mt-2 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-pink-400"
                  >
                    <option value="">کالای دستی / بدون اتصال به انبار</option>
                    {products.map((product) => (
                      <option key={product._id} value={product._id}>
                        {product.name}
                        {product.isActive ? "" : " (غیرفعال)"}
                        {" — موجودی: "}
                        {money(product.stock)}
                      </option>
                    ))}
                  </select>

                  <label className="mt-3 block">
                    نام کالا
                    <input
                      value={item.name || ""}
                      onChange={(e) =>
                        updateItem(index, "name", e.target.value)
                      }
                      placeholder="نام کالا"
                      className="mt-2 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-pink-400"
                    />
                  </label>
                </div>

                <label className={labelClass}>
                  تعداد
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={item.quantity ?? ""}
                    onChange={(e) =>
                      updateItem(index, "quantity", e.target.value)
                    }
                    placeholder="تعداد"
                    className="mt-2 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-pink-400"
                  />
                </label>

                <label className={labelClass}>
                  قیمت واحد (تومان)
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={item.unitPrice ?? ""}
                    onChange={(e) =>
                      updateItem(index, "unitPrice", e.target.value)
                    }
                    placeholder="قیمت واحد"
                    className="mt-2 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-pink-400"
                  />

                  {item.productId && (
                    <span className="mt-2 block text-[11px] font-normal text-green-700">
                      متصل به انبار
                    </span>
                  )}
                </label>

                <button
                  type="button"
                  onClick={() => removeItem(index)}
                  className="mt-auto flex h-10 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 transition hover:bg-red-50"
                  aria-label="حذف کالا"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}

            {(!invoice.items || invoice.items.length === 0) && (
              <p className="rounded-xl border border-dashed border-slate-300 py-6 text-center text-sm text-slate-500">
                هنوز کالایی به فاکتور اضافه نشده است.
              </p>
            )}
          </div>
        </div>

        <div className={sectionClass}>
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <div className="h-8 w-1 rounded-full bg-pink-500" />
            <h2 className="font-black text-slate-800">
              مبالغ و توضیحات
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className={labelClass}>
              تخفیف (تومان)
              <input
                type="number"
                min="0"
                value={invoice.discountAmount ?? ""}
                onChange={(e) =>
                  update("discountAmount", e.target.value)
                }
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              هزینه ارسال (تومان)
              <input
                type="number"
                min="0"
                value={invoice.shippingAmount ?? ""}
                onChange={(e) =>
                  update("shippingAmount", e.target.value)
                }
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              بدهی فاکتور قبلی (تومان)
              <input
                type="number"
                min="0"
                value={invoice.previousDebtAmount ?? ""}
                onChange={(e) =>
                  update("previousDebtAmount", e.target.value)
                }
                className={inputClass}
              />
            </label>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
              <p className="text-xs font-bold text-slate-600">
                پرداخت قبلی ثبت‌شده
              </p>
              <p className="mt-2 font-black text-slate-900">
                {money(paidAmount)} تومان
              </p>
            </div>

            <label className={`${labelClass} md:col-span-2`}>
              توضیحات
              <textarea
                rows={3}
                value={invoice.notes || ""}
                onChange={(e) => update("notes", e.target.value)}
                className={inputClass}
                placeholder="توضیحات فاکتور"
              />
            </label>
          </div>
        </div>
      </section>

      <section className="invoice-paper mx-auto max-w-5xl overflow-hidden rounded-2xl border bg-white shadow-sm">
        <header className="invoice-header border-b-2 border-pink-200 bg-pink-50 px-5 py-4 text-slate-900">
          <div className="flex flex-row items-center justify-between gap-4">
            <div className="min-w-0 text-right">
              <h1 className="text-xl font-black tracking-tight">
                خونه تولد
              </h1>
              <p className="mt-1 text-xs font-medium text-slate-600">
                لوازم و مواد اولیه قنادی
              </p>
            </div>

            <div className="min-w-0 text-left">
              <h2 className="text-base font-black">
                {invoice.title || "فاکتور فروش"}
              </h2>
              <p className="mt-1 text-xs">
                شماره: <strong>{invoice.invoiceNumber || "—"}</strong>
              </p>
              <p className="mt-1 text-xs">
                تاریخ:{" "}
                <strong>
                  {invoiceDate
                    ? invoiceDate.format("YYYY/MM/DD")
                    : "—"}
                </strong>
              </p>
            </div>
          </div>
        </header>

        <div className="invoice-content space-y-4 p-5">
          <div className="customer-box grid grid-cols-2 gap-3 rounded-xl border bg-white p-3 text-xs">
            <div className="min-w-0 border-l pl-3">
              <p className="mb-2 font-black text-pink-700">
                مشخصات فروشنده
              </p>
              <p className="break-words font-black text-slate-900">
                {invoice.sellerName || "خونه تولد"}
              </p>
              {invoice.sellerPhone && (
                <p className="mt-1 break-words text-slate-700">
                  شماره تماس: {invoice.sellerPhone}
                </p>
              )}
              {invoice.sellerAddress && (
                <p className="mt-1 break-words leading-5 text-slate-700">
                  نشانی: {invoice.sellerAddress}
                </p>
              )}
            </div>

            <div className="min-w-0">
              <p className="mb-2 font-black text-pink-700">
                مشخصات خریدار
              </p>
              <p className="break-words font-bold text-slate-900">
                {invoice.customerName || "—"}
              </p>
              {invoice.customerPhone && (
                <p className="mt-1 break-words text-slate-700">
                  شماره تماس: {invoice.customerPhone}
                </p>
              )}
              <p className="mt-1 break-words text-slate-700">
                {[invoice.customerProvince, invoice.customerCity]
                  .filter(Boolean)
                  .join("، ") || "—"}
              </p>
              <p className="mt-1 break-words leading-5 text-slate-700">
                آدرس: {invoice.customerAddress || "—"}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-pink-50 text-slate-900">
                  <th className="border p-2">ردیف</th>
                  <th className="border p-2 text-right">شرح کالا</th>
                  <th className="border p-2">تعداد</th>
                  <th className="border p-2">قیمت واحد</th>
                  <th className="border p-2">جمع</th>
                </tr>
              </thead>

              <tbody>
                {(invoice.items || []).map((item, index) => {
                  const quantity = numericValue(item.quantity);
                  const unitPrice = numericValue(item.unitPrice);

                  return (
                    <tr key={index} className="text-slate-900">
                      <td className="border p-2 text-center">
                        {(index + 1).toLocaleString("fa-IR")}
                      </td>
                      <td className="border p-2 font-bold">
                        {item.name || "—"}
                      </td>
                      <td className="border p-2 text-center">
                        {quantity.toLocaleString("fa-IR")}
                      </td>
                      <td className="border p-2 text-center">
                        {money(unitPrice)}
                      </td>
                      <td className="border p-2 text-center font-black">
                        {money(quantity * unitPrice)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-start">
            <div className="total-box w-full max-w-sm space-y-2 rounded-xl border bg-slate-50 p-4 text-xs text-slate-900">
              <div className="flex justify-between gap-3">
                <span>جمع کالاها</span>
                <strong>{money(subtotal)} تومان</strong>
              </div>
              <div className="flex justify-between gap-3">
                <span>تخفیف</span>
                <strong>{money(discountAmount)} تومان</strong>
              </div>
              <div className="flex justify-between gap-3">
                <span>هزینه ارسال</span>
                <strong>{money(shippingAmount)} تومان</strong>
              </div>
              <div className="flex justify-between gap-3">
                <span>بدهی فاکتور قبلی</span>
                <strong>{money(previousDebtAmount)} تومان</strong>
              </div>
              <div className="flex justify-between gap-3 border-t pt-2">
                <span>مبلغ کل فاکتور</span>
                <strong>{money(total)} تومان</strong>
              </div>
              <div className="flex justify-between gap-3">
                <span>پرداخت قبلی</span>
                <strong>{money(paidAmount)} تومان</strong>
              </div>

              {debtAmount > 0 && (
                <div className="flex justify-between gap-3 border-t pt-3 font-black text-red-700">
                  <span>مانده قابل دریافت</span>
                  <span>{money(debtAmount)} تومان</span>
                </div>
              )}

              {creditAmount > 0 && (
                <div className="flex justify-between gap-3 border-t pt-3 font-black text-green-700">
                  <span>بستانکاری مشتری</span>
                  <span>{money(creditAmount)} تومان</span>
                </div>
              )}

              {debtAmount === 0 && creditAmount === 0 && (
                <div className="border-t pt-3 text-center font-black text-green-700">
                  تسویه کامل
                </div>
              )}
            </div>
          </div>

          {invoice.notes?.trim() && (
            <div className="rounded-xl border p-3 text-xs leading-6">
              <p className="mb-1 font-black text-pink-700">
                توضیحات
              </p>
              <p className="whitespace-pre-wrap break-words text-slate-800">
                {invoice.notes}
              </p>
            </div>
          )}

          <footer className="footer-box mt-4 flex items-center justify-between border-t pt-4 text-xs">
            <div>
              <p className="font-black text-pink-700">
                از خرید شما سپاسگزاریم
              </p>
              <p className="mt-1 text-slate-600">خونه تولد</p>
            </div>

            <div className="text-center text-slate-800">
              <p className="mb-7 font-bold">مهر و امضا</p>
              <div className="w-24 border-b border-slate-500" />
            </div>
          </footer>
        </div>
      </section>

      <div className="no-print py-5 text-center">
        <button
          type="button"
          onClick={saveInvoice}
          disabled={saving}
          className="mx-auto flex items-center justify-center gap-2 rounded-xl bg-pink-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-pink-700 disabled:opacity-50"
        >
          <Save size={16} />
          {saving ? "در حال ذخیره..." : "ذخیره فاکتور"}
        </button>
      </div>

      <style>{`
        @page {
          size: A5 portrait;
          margin: 7mm;
        }

        @media print {
          html,
          body {
            background: #fff !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          body * {
            visibility: hidden !important;
          }

          .invoice-paper,
          .invoice-paper * {
            visibility: visible !important;
          }

          .no-print {
            display: none !important;
          }

          .invoice-paper {
            position: absolute !important;
            top: 0 !important;
            right: 0 !important;
            left: 0 !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            border: 0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            overflow: visible !important;
            background: #fff !important;
          }

          .invoice-content {
            padding: 4mm !important;
            gap: 3mm !important;
          }

          .invoice-header {
            padding: 4mm !important;
          }

          .customer-box {
            padding: 3mm !important;
            gap: 3mm !important;
          }

          .total-box {
            padding: 3mm !important;
          }

          table {
            page-break-inside: auto !important;
          }

          tr {
            page-break-inside: avoid !important;
            page-break-after: auto !important;
          }

          .footer-box {
            page-break-inside: avoid !important;
          }
        }
      `}</style>
    </main>
  );
}
