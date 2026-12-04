"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardList,
  FileText,
  Package,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShoppingCart,
  Trash2,
  Truck,
  Wallet,
  X,
} from "lucide-react";

import DatePicker from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";

const STORAGE_KEY = "purchase-invoices-page-state";

const money = (value) =>
  new Intl.NumberFormat("fa-IR").format(Number(value || 0)) + " تومان";

const number = (value) =>
  new Intl.NumberFormat("fa-IR").format(Number(value || 0));

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
};

const toGregorianDate = (date) => {
  if (!date) return today();

  const gregorian = date.toDate();
  const year = gregorian.getFullYear();
  const month = String(gregorian.getMonth() + 1).padStart(2, "0");
  const day = String(gregorian.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatPersianDate = (value) => {
  if (!value) return "—";

  const dateString = String(value).slice(0, 10);
  const [year, month, day] = dateString.split("-").map(Number);

  if (!year || !month || !day) return "—";

  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(year, month - 1, day, 12));
};

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });

const emptyInvoice = () => ({
  invoiceNumber: "",
  date: today(),
  supplier: {
    name: "",
    phone: "",
    address: "",
  },
  items: [{ productId: "", quantity: 1, price: 0 }],
  discount: 0,
  shipping: 0,
  paidAmount: 0,
  description: "",
});

function StatCard({ title, value, caption, icon: Icon, color }) {
  const colors = {
    violet: "bg-violet-50 text-violet-600 ring-violet-100",
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    amber: "bg-amber-50 text-amber-600 ring-amber-100",
    blue: "bg-blue-50 text-blue-600 ring-blue-100",
  };

  return (
    <div className="group rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-xl font-extrabold tracking-tight text-slate-800 sm:text-2xl">
            {value}
          </p>
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 ${colors[color]}`}
        >
          <Icon size={22} />
        </div>
      </div>

      {caption && (
        <p className="mt-4 text-xs text-slate-400">{caption}</p>
      )}
    </div>
  );
}

function Field({ label, children, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-xs font-semibold text-slate-600">
        {label}
      </span>
      {children}
    </label>
  );
}

function SectionTitle({ icon: Icon, title, description, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
          <Icon size={19} />
        </div>

        <div>
          <h2 className="font-bold text-slate-800">{title}</h2>
          {description && (
            <p className="mt-1 text-xs text-slate-400">{description}</p>
          )}
        </div>
      </div>

      {action}
    </div>
  );
}

function StatusBadge({ invoice }) {
  const total = Number(invoice.total || 0);
  const paid = Number(invoice.paidAmount || 0);

  if (paid >= total && total > 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
        <Check size={13} />
        تسویه شده
      </span>
    );
  }

  if (paid > 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
        پرداخت جزئی
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700">
      پرداخت نشده
    </span>
  );
}

function ProductSearch({
  selectedId,
  selectedProduct,
  onSelect,
  inputClass,
}) {
  const [query, setQuery] = useState(selectedProduct?.name || "");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (
      selectedId &&
      selectedProduct?.name &&
      selectedProduct.name !== "محصول انتخاب‌شده"
    ) {
      setQuery(selectedProduct.name);
    }
  }, [selectedId, selectedProduct?.name]);

  useEffect(() => {
    const searchValue = query.trim();

    if (!open || searchValue.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setSearching(true);

      try {
        const response = await fetch(
          `/api/admin/invoices/products?q=${encodeURIComponent(searchValue)}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "جست‌وجوی محصولات ناموفق بود");
        }

        if (!controller.signal.aborted) {
          setResults(data.products || []);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const chooseProduct = (product) => {
    onSelect(product);
    setQuery(product.name || "");
    setOpen(false);
    setResults([]);
  };

  const clearProduct = () => {
    setQuery("");
    onSelect(null);
    setResults([]);
    setOpen(true);
  };

  return (
    <div className="relative">
      <div className="relative">
        <input
          className={`${inputClass} pl-10`}
          value={query}
          onChange={(e) => {
            const value = e.target.value;

            setQuery(value);
            setOpen(true);

            if (selectedId) {
              onSelect(null);
            }
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setTimeout(() => setOpen(false), 180);
          }}
          placeholder="نام محصول یا کد کالا را جست‌وجو کنید..."
          autoComplete="off"
          required={!selectedId}
        />

        <Search
          size={17}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />

        {query && (
          <button
            type="button"
            onClick={clearProduct}
            className="absolute left-9 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-500"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
          {searching ? (
            <div className="flex items-center justify-center gap-2 p-4 text-xs text-slate-400">
              <RefreshCw size={15} className="animate-spin" />
              در حال جست‌وجو...
            </div>
          ) : query.trim().length < 2 ? (
            <div className="p-4 text-center text-xs text-slate-400">
              حداقل دو حرف وارد کنید
            </div>
          ) : results.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-400">
              محصولی با این مشخصات پیدا نشد
            </div>
          ) : (
            results.map((product) => (
              <button
                key={product._id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => chooseProduct(product)}
                className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-right transition hover:bg-violet-50 ${
                  String(selectedId) === String(product._id)
                    ? "bg-violet-50"
                    : ""
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-700">
                    {product.name}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {product.sku ? `کد: ${product.sku} | ` : ""}
                    موجودی: {number(product.stock)} عدد
                  </p>
                </div>

                <div className="shrink-0 text-left">
                  {String(selectedId) === String(product._id) ? (
                    <Check size={18} className="text-violet-600" />
                  ) : (
                    <span className="text-xs font-semibold text-violet-600">
                      انتخاب
                    </span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {selectedProduct && selectedId && (
        <p className="mt-2 text-xs text-slate-400">
          موجودی فعلی: {number(selectedProduct.stock)} عدد
        </p>
      )}
    </div>
  );
}

export default function PurchaseInvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [productCache, setProductCache] = useState({});

  const [stats, setStats] = useState({
    today: 0,
    month: 0,
    year: 0,
    total: 0,
  });

  const [lowStock, setLowStock] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const [invoice, setInvoice] = useState(emptyInvoice());
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(true);

  const [isRestored, setIsRestored] = useState(false);

  // دریافت اطلاعات فاکتورها از سرور
  const loadData = useCallback(async (searchValue = "") => {
    setLoading(true);

    try {
      const response = await fetch(
        `/api/admin/invoices?search=${encodeURIComponent(searchValue)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "دریافت اطلاعات ناموفق بود");
      }

      setInvoices(data.invoices || []);

      setStats(
        data.stats || {
          today: 0,
          month: 0,
          year: 0,
          total: 0,
        }
      );

      setLowStock(data.lowStock || []);
      setSuppliers(data.suppliers || []);
    } catch (error) {
      alert(error.message || "خطا در دریافت اطلاعات");
    } finally {
      setLoading(false);
    }
  }, []);

  // بازیابی اطلاعات قبلی هنگام برگشت به صفحه
  useEffect(() => {
    let restored = false;

    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);

      if (saved) {
        const data = JSON.parse(saved);

        setInvoices(data.invoices || []);
        setStats(
          data.stats || {
            today: 0,
            month: 0,
            year: 0,
            total: 0,
          }
        );
        setLowStock(data.lowStock || []);
        setSuppliers(data.suppliers || []);
        setInvoice(data.invoice || emptyInvoice());
        setEditingId(data.editingId || null);
        setSearch(data.search || "");
        setProductCache(data.productCache || {});
        setShowForm(data.showForm ?? true);
        setLoading(false);

        restored = true;
      }
    } catch (error) {
      console.error("خطا در بازیابی اطلاعات فاکتورها:", error);
    }

    if (!restored) {
      loadData("");
    }

    setIsRestored(true);
  }, [loadData]);

  // ذخیره خودکار وضعیت صفحه در مرورگر
  useEffect(() => {
    if (!isRestored) return;

    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          invoices,
          stats,
          lowStock,
          suppliers,
          invoice,
          editingId,
          search,
          productCache,
          showForm,
        })
      );
    } catch (error) {
      console.error("خطا در ذخیره وضعیت فاکتورها:", error);
    }
  }, [
    isRestored,
    invoices,
    stats,
    lowStock,
    suppliers,
    invoice,
    editingId,
    search,
    productCache,
    showForm,
  ]);

  const totals = useMemo(() => {
    const subtotal = invoice.items.reduce((sum, item) => {
      return sum + Number(item.quantity || 0) * Number(item.price || 0);
    }, 0);

    const discount = Math.max(0, Number(invoice.discount || 0));
    const shipping = Math.max(0, Number(invoice.shipping || 0));
    const total = Math.max(0, subtotal - discount + shipping);
    const paid = Math.max(0, Number(invoice.paidAmount || 0));

    return {
      subtotal,
      discount,
      shipping,
      total,
      paid,
      debt: Math.max(0, total - paid),
    };
  }, [invoice]);

  const updateInvoice = (key, value) => {
    setInvoice((prev) => ({ ...prev, [key]: value }));
  };

  const updateSupplier = (key, value) => {
    setInvoice((prev) => ({
      ...prev,
      supplier: {
        ...prev.supplier,
        [key]: value,
      },
    }));
  };

  const updateItem = (index, key, value) => {
    setInvoice((prev) => {
      const items = [...prev.items];
      items[index] = { ...items[index], [key]: value };

      return { ...prev, items };
    });
  };

  const addItem = () => {
    setInvoice((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { productId: "", quantity: 1, price: 0 },
      ],
    }));
  };

  const removeItem = (index) => {
    setInvoice((prev) => ({
      ...prev,
      items:
        prev.items.length === 1
          ? [{ productId: "", quantity: 1, price: 0 }]
          : prev.items.filter((_, i) => i !== index),
    }));
  };

  const selectProduct = (index, product) => {
    if (product) {
      setProductCache((prev) => ({
        ...prev,
        [String(product._id)]: product,
      }));
    }

    setInvoice((prev) => {
      const items = [...prev.items];

      items[index] = {
        ...items[index],
        productId: product ? String(product._id) : "",
        price: product
          ? product.costPrice ?? items[index].price ?? 0
          : 0,
      };

      return { ...prev, items };
    });
  };

  const resetForm = () => {
    setInvoice(emptyInvoice());
    setEditingId(null);
    setProductCache({});
  };

  const editInvoice = async (item) => {
    const nextCache = {};
    const missingIds = [];

    const rows = (item.items || []).map((row) => {
      const productId = row.productId?._id
        ? String(row.productId._id)
        : String(row.productId || "");

      if (productId) {
        const productName =
          row.productId?.name || row.title || "";

        nextCache[productId] = {
          _id: productId,
          name: productName || "محصول انتخاب‌شده",
          sku: row.productId?.sku || row.sku || "",
          stock: row.productId?.stock ?? 0,
          costPrice: Number(row.productId?.costPrice ?? row.price ?? 0),
        };

        if (!productName) {
          missingIds.push(productId);
        }
      }

      return {
        productId,
        quantity: Number(row.quantity || 1),
        price: Number(row.price || 0),
      };
    });

    setProductCache((prev) => ({ ...prev, ...nextCache }));

    setInvoice({
      invoiceNumber: item.invoiceNumber || "",
      date: item.date ? String(item.date).slice(0, 10) : today(),
      supplier: {
        name: item.supplier?.name || "",
        phone: item.supplier?.phone || "",
        address: item.supplier?.address || "",
      },
      items: rows.length
        ? rows
        : [{ productId: "", quantity: 1, price: 0 }],
      discount: Number(item.discount || 0),
      shipping: Number(item.shipping || 0),
      paidAmount: Number(item.paidAmount || 0),
      description: item.description || "",
    });

    setEditingId(item._id);
    setShowForm(true);

    window.scrollTo({ top: 0, behavior: "smooth" });

    if (missingIds.length > 0) {
      const fetchedProducts = await Promise.all(
        missingIds.map(async (id) => {
          try {
            const response = await fetch(
              `/api/admin/invoices/products?id=${encodeURIComponent(id)}`,
              { cache: "no-store" }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
              return null;
            }

            return data.products?.[0] || null;
          } catch {
            return null;
          }
        })
      );

      setProductCache((prev) => {
        const merged = { ...prev };

        fetchedProducts.filter(Boolean).forEach((product) => {
          merged[String(product._id)] = product;
        });

        return merged;
      });
    }
  };

  const saveInvoice = async (event) => {
    event.preventDefault();

    if (!invoice.supplier.name.trim()) {
      alert("نام تأمین‌کننده را وارد کنید");
      return;
    }

    const validItems = invoice.items.filter(
      (item) =>
        item.productId &&
        Number.isSafeInteger(Number(item.quantity)) &&
        Number(item.quantity) > 0 &&
        Number.isSafeInteger(Number(item.price)) &&
        Number(item.price) >= 0
    );

    if (!validItems.length) {
      alert("حداقل یک محصول معتبر انتخاب کنید");
      return;
    }

    if (validItems.length !== invoice.items.length) {
      alert("اطلاعات یکی از اقلام فاکتور ناقص یا نامعتبر است");
      return;
    }

    const discount = Number(invoice.discount || 0);
    const shipping = Number(invoice.shipping || 0);
    const paidAmount = Number(invoice.paidAmount || 0);

    if (
      ![discount, shipping, paidAmount].every(
        (value) => Number.isSafeInteger(value) && value >= 0
      )
    ) {
      alert("مقادیر تخفیف، حمل و پرداخت باید عدد صحیح و غیرمنفی باشند");
      return;
    }

    if (discount > totals.subtotal) {
      alert("مبلغ تخفیف نمی‌تواند بیشتر از جمع کالاها باشد");
      return;
    }

    if (paidAmount > totals.total) {
      alert("مبلغ پرداختی نمی‌تواند بیشتر از مبلغ فاکتور باشد");
      return;
    }

    if (!Number.isSafeInteger(totals.total)) {
      alert("مبلغ نهایی فاکتور معتبر نیست");
      return;
    }

    const payload = {
      ...invoice,
      items: validItems.map((item) => ({
        productId: item.productId,
        quantity: Number(item.quantity),
        price: Number(item.price),
      })),
      discount,
      shipping,
      paidAmount,
    };

    setSaving(true);

    try {
      const response = await fetch(
        editingId
          ? `/api/admin/invoices/${editingId}`
          : "/api/admin/invoices",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "ذخیره فاکتور ناموفق بود");
      }

      alert(editingId ? "فاکتور ویرایش شد" : "فاکتور ثبت شد");

      resetForm();
      await loadData(search);
    } catch (error) {
      alert(error.message || "خطا در ذخیره فاکتور");
    } finally {
      setSaving(false);
    }
  };

  const deleteInvoice = async (item) => {
    const confirmed = confirm(
      `فاکتور ${item.invoiceNumber || ""} حذف شود؟ موجودی محصولات نیز اصلاح خواهد شد.`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `/api/admin/invoices/${item._id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "حذف فاکتور ناموفق بود");
      }

      if (String(editingId) === String(item._id)) {
        resetForm();
      }

      await loadData(search);
    } catch (error) {
      alert(error.message || "خطا در حذف فاکتور");
    }
  };

  const printInvoice = (item = null) => {
    const current = item
      ? {
          ...item,
          supplier: item.supplier || {},
          items: item.items || [],
        }
      : {
          ...invoice,
          total: totals.total,
          subtotal: totals.subtotal,
        };

    const rows = (current.items || [])
      .map((row, index) => {
        const productId = row.productId?._id || row.productId;

        const productName =
          row.productId?.name ||
          row.title ||
          productCache[String(productId)]?.name ||
          "محصول";

        return `
          <tr>
            <td>${index + 1}</td>
            <td>${escapeHtml(productName)}</td>
            <td>${escapeHtml(number(row.quantity))}</td>
            <td>${escapeHtml(money(row.price))}</td>
            <td>${escapeHtml(
              money(Number(row.quantity || 0) * Number(row.price || 0))
            )}</td>
          </tr>
        `;
      })
      .join("");

    const subtotal = item
      ? Number(item.subtotal || 0)
      : totals.subtotal;

    const total = item
      ? Number(item.total || 0)
      : totals.total;

    const paid = item
      ? Number(item.paidAmount || 0)
      : totals.paid;

    const discount = item
      ? Number(item.discount || 0)
      : totals.discount;

    const shipping = item
      ? Number(item.shipping || 0)
      : totals.shipping;

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("لطفاً اجازه باز شدن پنجره چاپ را بدهید");
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="fa" dir="rtl">
      <head>
        <meta charset="UTF-8" />
        <title>فاکتور خرید</title>
        <style>
          * { box-sizing: border-box; }
          body {
            font-family: Tahoma, Arial, sans-serif;
            color: #1e293b;
            padding: 24px;
            font-size: 12px;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2px solid #7c3aed;
            padding-bottom: 18px;
            margin-bottom: 20px;
          }
          h1 { font-size: 22px; margin: 0 0 8px; }
          .muted { color: #64748b; }
          .info {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            margin-bottom: 20px;
          }
          .box {
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 12px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 18px;
          }
          th, td {
            border: 1px solid #e2e8f0;
            padding: 10px;
            text-align: right;
          }
          th { background: #f8fafc; }
          .summary {
            width: 280px;
            margin: 20px 0 0 auto;
          }
          .summary div {
            display: flex;
            justify-content: space-between;
            padding: 7px 0;
          }
          .grand {
            border-top: 2px solid #7c3aed;
            font-weight: bold;
            font-size: 14px;
            padding-top: 12px !important;
          }
          .footer {
            margin-top: 50px;
            display: flex;
            justify-content: space-between;
          }
          @media print {
            body { padding: 0; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1>فاکتور خرید</h1>
            <div class="muted">خونه تولد</div>
          </div>
          <div>
            <div>شماره فاکتور: ${escapeHtml(current.invoiceNumber || "—")}</div>
            <div style="margin-top:8px">تاریخ: ${escapeHtml(formatPersianDate(current.date))}</div>
          </div>
        </div>

        <div class="info">
          <div class="box">
            <strong>اطلاعات تأمین‌کننده</strong>
            <p>نام: ${escapeHtml(current.supplier?.name || "—")}</p>
            <p>تلفن: ${escapeHtml(current.supplier?.phone || "—")}</p>
            <p>آدرس: ${escapeHtml(current.supplier?.address || "—")}</p>
          </div>
          <div class="box">
            <strong>اطلاعات خرید</strong>
            <p>تعداد اقلام: ${(current.items || []).length}</p>
            <p>توضیحات: ${escapeHtml(current.description || "—")}</p>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>ردیف</th>
              <th>محصول</th>
              <th>تعداد</th>
              <th>قیمت واحد</th>
              <th>مبلغ</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>

        <div class="summary">
          <div><span>جمع کالاها</span><span>${escapeHtml(money(subtotal))}</span></div>
          <div><span>تخفیف</span><span>${escapeHtml(money(discount))}</span></div>
          <div><span>هزینه حمل</span><span>${escapeHtml(money(shipping))}</span></div>
          <div class="grand"><span>مبلغ نهایی</span><span>${escapeHtml(money(total))}</span></div>
          <div><span>پرداخت شده</span><span>${escapeHtml(money(paid))}</span></div>
          <div><span>مانده بدهی</span><span>${escapeHtml(money(Math.max(0, total - paid)))}</span></div>
        </div>

        <div class="footer">
          <span>امضای فروشنده</span>
          <span>امضای خریدار</span>
        </div>

        <script>
          window.onload = function() {
            window.print();
            window.onafterprint = function() { window.close(); };
          };
        </script>
      </body>
      </html>
    `);

    printWindow.document.close();
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-violet-400 focus:ring-4 focus:ring-violet-50";

  return (
    <main className="min-h-screen bg-[#f7f8fc] p-4 text-slate-800 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-violet-700 via-violet-600 to-indigo-600 p-6 text-white shadow-lg shadow-violet-200 sm:p-8">
          <div className="absolute -left-12 -top-20 h-56 w-56 rounded-full bg-white/5" />
          <div className="absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-white/5" />

          <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <div className="mb-3 flex items-center gap-2 text-sm text-violet-100">
                <span className="rounded-lg bg-white/15 p-2">
                  <ClipboardList size={18} />
                </span>
                پنل مدیریت فروشگاه
              </div>

              <h1 className="text-2xl font-black sm:text-3xl">
                مدیریت فاکتورهای خرید
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-7 text-violet-100">
                ثبت خرید، مدیریت تأمین‌کنندگان و کنترل موجودی محصولات
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowForm(true);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-violet-700 shadow-sm transition hover:bg-violet-50"
              >
                <Plus size={18} />
                فاکتور جدید
              </button>

              <button
                type="button"
                onClick={() => loadData(search)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <RefreshCw size={17} />
                بروزرسانی
              </button>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="خرید امروز"
            value={money(stats.today)}
            caption="مجموع فاکتورهای ثبت‌شده امروز"
            icon={ShoppingCart}
            color="violet"
          />

          <StatCard
            title="خرید این ماه"
            value={money(stats.month)}
            caption="مجموع خرید ماه جاری"
            icon={CalendarDays}
            color="blue"
          />

          <StatCard
            title="خرید امسال"
            value={money(stats.year)}
            caption="مجموع خرید سال جاری"
            icon={ArrowUpRight}
            color="emerald"
          />

          <StatCard
            title="کل خریدها"
            value={money(stats.total)}
            caption="مجموع خریدهای ثبت‌شده"
            icon={Wallet}
            color="amber"
          />
        </div>

        {/* Low stock */}
        {lowStock.length > 0 && (
          <section className="rounded-2xl border border-amber-100 bg-amber-50/70 p-5">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Package size={20} />
              </div>

              <div>
                <h2 className="font-bold text-amber-900">
                  هشدار موجودی کم
                </h2>
                <p className="mt-1 text-xs text-amber-700">
                  {number(lowStock.length)} محصول نیاز به بررسی موجودی دارد
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {lowStock.slice(0, 10).map((product) => (
                <span
                  key={product._id}
                  className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                >
                  {product.name}
                  <span className="rounded-lg bg-rose-50 px-2 py-1 font-bold text-rose-600">
                    {number(product.stock)} عدد
                  </span>
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Invoice form */}
        <section className="overflow-visible rounded-2xl border border-slate-100 bg-white shadow-sm">
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 border-b border-slate-100 p-5 text-right sm:p-6"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                {editingId ? <Pencil size={20} /> : <Plus size={20} />}
              </div>

              <div>
                <h2 className="font-bold text-slate-800">
                  {editingId ? "ویرایش فاکتور خرید" : "ثبت فاکتور خرید"}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  اطلاعات تأمین‌کننده و اقلام خرید را وارد کنید
                </p>
              </div>
            </div>

            <ChevronDown
              size={20}
              className={`text-slate-400 transition ${
                showForm ? "rotate-180" : ""
              }`}
            />
          </button>

          {showForm && (
            <form onSubmit={saveInvoice} className="p-5 sm:p-6">
              <SectionTitle
                icon={Truck}
                title="اطلاعات تأمین‌کننده"
                description="اطلاعات فروشنده یا شرکت تأمین‌کننده"
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Field label="نام تأمین‌کننده *">
                  <input
                    className={inputClass}
                    value={invoice.supplier.name}
                    onChange={(e) =>
                      updateSupplier("name", e.target.value)
                    }
                    placeholder="مثلاً شرکت پخش..."
                    required
                  />
                </Field>

                <Field label="شماره تماس">
                  <input
                    className={inputClass}
                    value={invoice.supplier.phone}
                    onChange={(e) =>
                      updateSupplier("phone", e.target.value)
                    }
                    placeholder="شماره تماس"
                    dir="ltr"
                  />
                </Field>

                <Field label="شماره فاکتور">
                  <input
                    className={inputClass}
                    value={invoice.invoiceNumber}
                    onChange={(e) =>
                      updateInvoice("invoiceNumber", e.target.value)
                    }
                    placeholder="شماره فاکتور خرید"
                  />
                </Field>

                <Field label="تاریخ فاکتور">
                  <DatePicker
                    calendar={persian}
                    locale={persian_fa}
                    calendarPosition="bottom-right"
                    format="YYYY/MM/DD"
                    value={
                      invoice.date
                        ? new Date(`${invoice.date}T12:00:00`)
                        : new Date()
                    }
                    onChange={(date) => {
                      if (date) {
                        updateInvoice("date", toGregorianDate(date));
                      }
                    }}
                    inputClass={inputClass}
                    containerClassName="w-full"
                    editable={false}
                  />
                </Field>

                <Field
                  label="آدرس تأمین‌کننده"
                  className="sm:col-span-2 xl:col-span-4"
                >
                  <input
                    className={inputClass}
                    value={invoice.supplier.address}
                    onChange={(e) =>
                      updateSupplier("address", e.target.value)
                    }
                    placeholder="آدرس تأمین‌کننده (اختیاری)"
                  />
                </Field>
              </div>

              <div className="my-7 border-t border-dashed border-slate-200" />

              <SectionTitle
                icon={Package}
                title="اقلام فاکتور"
                description="نام محصول را جست‌وجو کنید، سپس تعداد و قیمت خرید را وارد کنید"
                action={
                  <button
                    type="button"
                    onClick={addItem}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-violet-50 px-3.5 py-2.5 text-xs font-bold text-violet-700 transition hover:bg-violet-100"
                  >
                    <Plus size={15} />
                    افزودن محصول
                  </button>
                }
              />

              <div className="space-y-3">
                {invoice.items.map((item, index) => {
                  const product = productCache[String(item.productId)];

                  const lineTotal =
                    Number(item.quantity || 0) * Number(item.price || 0);

                  return (
                    <div
                      key={index}
                      className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-500">
                          قلم {number(index + 1)}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          title="حذف قلم"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-12">
                        <Field
                          label="جست‌وجو و انتخاب محصول"
                          className="xl:col-span-5"
                        >
                          <ProductSearch
                            selectedId={item.productId}
                            selectedProduct={product}
                            onSelect={(selected) =>
                              selectProduct(index, selected)
                            }
                            inputClass={inputClass}
                          />
                        </Field>

                        <Field label="تعداد" className="xl:col-span-2">
                          <input
                            type="number"
                            min="1"
                            step="1"
                            className={inputClass}
                            value={item.quantity}
                            onChange={(e) =>
                              updateItem(index, "quantity", e.target.value)
                            }
                            required
                          />
                        </Field>

                        <Field
                          label="قیمت خرید واحد (تومان)"
                          className="xl:col-span-3"
                        >
                          <input
                            type="number"
                            min="0"
                            step="1"
                            className={inputClass}
                            value={item.price}
                            onChange={(e) =>
                              updateItem(index, "price", e.target.value)
                            }
                            required
                          />
                        </Field>

                        <div className="flex flex-col justify-end xl:col-span-2">
                          <span className="mb-2 text-xs font-semibold text-slate-500">
                            مبلغ قلم
                          </span>

                          <div className="rounded-xl border border-violet-100 bg-white px-3.5 py-3 text-sm font-extrabold text-violet-700">
                            {money(lineTotal)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="my-7 border-t border-dashed border-slate-200" />

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
                <div className="space-y-4 xl:col-span-3">
                  <SectionTitle
                    icon={FileText}
                    title="توضیحات"
                    description="یادداشت یا توضیح مربوط به خرید"
                  />

                  <Field label="توضیحات فاکتور">
                    <textarea
                      className={`${inputClass} min-h-28 resize-y`}
                      value={invoice.description}
                      onChange={(e) =>
                        updateInvoice("description", e.target.value)
                      }
                      placeholder="توضیحات تکمیلی..."
                    />
                  </Field>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="تخفیف (تومان)">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        className={inputClass}
                        value={invoice.discount}
                        onChange={(e) =>
                          updateInvoice("discount", e.target.value)
                        }
                      />
                    </Field>

                    <Field label="هزینه حمل (تومان)">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        className={inputClass}
                        value={invoice.shipping}
                        onChange={(e) =>
                          updateInvoice("shipping", e.target.value)
                        }
                      />
                    </Field>

                    <Field
                      label="مبلغ پرداخت‌شده (تومان)"
                      className="sm:col-span-2"
                    >
                      <input
                        type="number"
                        min="0"
                        step="1"
                        className={inputClass}
                        value={invoice.paidAmount}
                        onChange={(e) =>
                          updateInvoice("paidAmount", e.target.value)
                        }
                      />
                    </Field>
                  </div>
                </div>

                <div className="xl:col-span-2">
                  <div className="h-full rounded-2xl bg-slate-900 p-5 text-white sm:p-6">
                    <div className="mb-5 flex items-center justify-between">
                      <h3 className="font-bold">خلاصه فاکتور</h3>
                      <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs text-slate-300">
                        خرید
                      </span>
                    </div>

                    <div className="space-y-3 text-sm">
                      <div className="flex items-center justify-between text-slate-300">
                        <span>جمع اقلام</span>
                        <span>{money(totals.subtotal)}</span>
                      </div>

                      <div className="flex items-center justify-between text-slate-300">
                        <span>تخفیف</span>
                        <span className="text-emerald-300">
                          - {money(totals.discount)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-slate-300">
                        <span>هزینه حمل</span>
                        <span>{money(totals.shipping)}</span>
                      </div>

                      <div className="border-t border-white/10 pt-4">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-semibold text-slate-200">
                            مبلغ نهایی
                          </span>
                          <span className="text-xl font-black text-white">
                            {money(totals.total)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-slate-300">
                        <span>پرداخت شده</span>
                        <span>{money(totals.paid)}</span>
                      </div>

                      <div className="flex items-center justify-between rounded-xl bg-rose-500/10 px-3 py-3">
                        <span className="font-semibold text-rose-200">
                          مانده بدهی
                        </span>
                        <span className="font-extrabold text-rose-300">
                          {money(totals.debt)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={saving}
                      className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {saving ? (
                        <RefreshCw size={17} className="animate-spin" />
                      ) : (
                        <Check size={17} />
                      )}

                      {saving
                        ? "در حال ذخیره..."
                        : editingId
                        ? "ذخیره تغییرات"
                        : "ثبت فاکتور خرید"}
                    </button>

                    <button
                      type="button"
                      onClick={() => printInvoice()}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/5"
                    >
                      <Printer size={17} />
                      چاپ پیش‌نمایش
                    </button>

                    {editingId && (
                      <button
                        type="button"
                        onClick={resetForm}
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs text-slate-400 transition hover:text-white"
                      >
                        <X size={15} />
                        انصراف از ویرایش
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </form>
          )}
        </section>

        {/* Invoice list */}
        <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <SectionTitle
                icon={ClipboardList}
                title="فاکتورهای ثبت‌شده"
                description={`${number(invoices.length)} فاکتور`}
              />

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  loadData(search);
                }}
                className="flex w-full gap-2 lg:max-w-md"
              >
                <div className="relative flex-1">
                  <Search
                    size={17}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    className={`${inputClass} pr-10`}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="جست‌وجو بر اساس شماره یا تأمین‌کننده..."
                  />
                </div>

                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
                >
                  جست‌وجو
                </button>
              </form>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 p-14 text-sm text-slate-400">
              <RefreshCw size={18} className="animate-spin" />
              در حال دریافت اطلاعات...
            </div>
          ) : invoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-14 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-50 text-slate-300">
                <FileText size={28} />
              </div>

              <p className="font-bold text-slate-600">
                فاکتوری پیدا نشد
              </p>

              <p className="mt-2 text-sm text-slate-400">
                اولین فاکتور خرید را ثبت کنید
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-right">
                <thead>
                  <tr className="bg-slate-50/80 text-xs text-slate-500">
                    <th className="px-5 py-4 font-semibold">شماره فاکتور</th>
                    <th className="px-5 py-4 font-semibold">تأمین‌کننده</th>
                    <th className="px-5 py-4 font-semibold">تاریخ</th>
                    <th className="px-5 py-4 font-semibold">مبلغ کل</th>
                    <th className="px-5 py-4 font-semibold">بدهی</th>
                    <th className="px-5 py-4 font-semibold">وضعیت</th>
                    <th className="px-5 py-4 text-center font-semibold">
                      عملیات
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {invoices.map((item) => (
                    <tr
                      key={item._id}
                      className="transition hover:bg-violet-50/30"
                    >
                      <td className="px-5 py-4">
                        <div className="font-bold text-slate-700">
                          {item.invoiceNumber || "بدون شماره"}
                        </div>

                        <div className="mt-1 text-xs text-slate-400">
                          {number(item.items?.length || 0)} قلم
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-700">
                          {item.supplier?.name || "—"}
                        </div>

                        {item.supplier?.phone && (
                          <div className="mt-1 text-xs text-slate-400">
                            {item.supplier.phone}
                          </div>
                        )}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-500">
                        {formatPersianDate(item.date)}
                      </td>

                      <td className="px-5 py-4">
                        <span className="font-bold text-slate-700">
                          {money(item.total)}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className="font-semibold text-rose-600">
                          {money(
                            Math.max(
                              0,
                              Number(item.total || 0) -
                                Number(item.paidAmount || 0)
                            )
                          )}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge invoice={item} />
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => printInvoice(item)}
                            title="چاپ فاکتور"
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Printer size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => editInvoice(item)}
                            title="ویرایش فاکتور"
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-violet-50 hover:text-violet-600"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteInvoice(item)}
                            title="حذف فاکتور"
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Supplier debts */}
        {suppliers.length > 0 && (
          <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <SectionTitle
              icon={Wallet}
              title="بدهی تأمین‌کنندگان"
              description="مانده حساب تأمین‌کنندگان بر اساس فاکتورهای خرید"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {suppliers
                .filter((supplier) => Number(supplier.debt || 0) > 0)
                .map((supplier, index) => (
                  <div
                    key={`${supplier.name}-${index}`}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-violet-100 hover:bg-violet-50/30"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-bold text-slate-700">
                          {supplier.name}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          پرداخت‌شده: {money(supplier.paid)}
                        </p>
                      </div>

                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                        <ArrowDownRight size={19} />
                      </div>
                    </div>

                    <div className="mt-4 border-t border-slate-200/70 pt-3">
                      <p className="text-xs text-slate-400">مانده بدهی</p>
                      <p className="mt-1 text-lg font-extrabold text-rose-600">
                        {money(supplier.debt)}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </section>
        )}

        <div className="pb-4 text-center text-xs text-slate-400">
          خونه تولد · مدیریت خرید و موجودی
        </div>
      </div>
    </main>
  );
}