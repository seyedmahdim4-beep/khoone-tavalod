"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Package,
  RefreshCw,
  Tags,
  X,
  Check,
  AlertTriangle,
  TrendingUp,
  Wallet,
  Boxes,
} from "lucide-react";

const money = (value) =>
  `${Math.round(Number(value) || 0).toLocaleString("fa-IR")} تومان`;

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [editingCategory, setEditingCategory] = useState(null);
  const [savingCategory, setSavingCategory] = useState(false);
  const [showCategories, setShowCategories] = useState(true);

  async function loadData() {
    setLoading(true);
    setMessage("");

    try {
      const [productsRes, categoriesRes] = await Promise.all([
        fetch("/api/admin/products", { cache: "no-store" }),
        fetch("/api/admin/categories", { cache: "no-store" }),
      ]);

      const productsData = await productsRes.json();
      const categoriesData = await categoriesRes.json();

      if (!productsRes.ok) {
        throw new Error(productsData.message || "خطا در دریافت محصولات");
      }

      if (!categoriesRes.ok) {
        throw new Error(
          categoriesData.message || "خطا در دریافت دسته‌بندی‌ها"
        );
      }

      setProducts(productsData.products || []);
      setCategories(categoriesData.categories || []);
    } catch (error) {
      setMessage(error.message || "خطا در دریافت اطلاعات");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function saveCategory(e) {
    e.preventDefault();

    const name = categoryName.trim();
    if (!name) return;

    setSavingCategory(true);
    setMessage("");

    try {
      const isEditing = Boolean(editingCategory);

      const response = await fetch(
        isEditing
          ? `/api/admin/categories/${editingCategory._id}`
          : "/api/admin/categories",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "ثبت دسته‌بندی ناموفق بود");
      }

      setCategoryName("");
      setEditingCategory(null);
      setMessage(
        isEditing
          ? "دسته‌بندی و محصولات آن ویرایش شدند."
          : "دسته‌بندی ساخته شد."
      );

      await loadData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSavingCategory(false);
    }
  }

  async function toggleCategory(category) {
    try {
      const response = await fetch(
        `/api/admin/categories/${category._id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            isActive: !category.isActive,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      setCategories((prev) =>
        prev.map((item) =>
          item._id === category._id ? data.category : item
        )
      );

      setMessage("وضعیت دسته‌بندی تغییر کرد.");
    } catch (error) {
      setMessage(error.message || "تغییر وضعیت ناموفق بود.");
    }
  }

  async function deleteCategory(category) {
    if (!confirm(`دسته‌بندی «${category.name}» حذف شود؟`)) {
      return;
    }

    try {
      const response = await fetch(
        `/api/admin/categories/${category._id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      setCategories((prev) =>
        prev.filter((item) => item._id !== category._id)
      );

      if (selectedCategory === category.name) {
        setSelectedCategory("all");
      }

      setMessage("دسته‌بندی حذف شد.");
    } catch (error) {
      setMessage(error.message || "حذف دسته‌بندی ناموفق بود.");
    }
  }

  async function deleteProduct(id) {
    if (!confirm("از حذف این محصول مطمئنی؟")) return;

    try {
      const response = await fetch(`/api/admin/products/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      setProducts((prev) =>
        prev.filter((item) => item._id !== id)
      );

      setMessage("محصول حذف شد.");
    } catch (error) {
      setMessage(error.message || "حذف محصول ناموفق بود.");
    }
  }

  async function toggleProduct(product) {
    try {
      const response = await fetch(
        `/api/admin/products/${product._id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            isActive: !product.isActive,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      setProducts((prev) =>
        prev.map((item) =>
          item._id === product._id ? data.product : item
        )
      );
    } catch (error) {
      setMessage(error.message || "تغییر وضعیت محصول ناموفق بود.");
    }
  }

  const getProductNumbers = (product) => {
    const price = Number(product.price) || 0;
    const costPrice =
      product.costPrice === null ||
      product.costPrice === undefined ||
      product.costPrice === ""
        ? null
        : Number(product.costPrice);

    const discount = Number(product.discountPercent) || 0;
    const stock = Number(product.stock) || 0;

    const sellingPrice = Math.round(
      (price * (100 - discount)) / 100
    );

    const profit =
      costPrice !== null && Number.isFinite(costPrice)
        ? sellingPrice - costPrice
        : null;

    return {
      price,
      costPrice,
      discount,
      stock,
      sellingPrice,
      profit,
      threshold: Number(product.lowStockThreshold ?? 5),
    };
  };

  const outOfStockProducts = products.filter(
    (product) => Number(product.stock) <= 0
  );

  const lowStockProducts = products.filter((product) => {
    const { stock, threshold } = getProductNumbers(product);
    return stock > 0 && stock <= threshold;
  });

  const inventoryValue = products.reduce((total, product) => {
    const { stock, costPrice } = getProductNumbers(product);

    if (costPrice === null || !Number.isFinite(costPrice)) {
      return total;
    }

    return total + stock * costPrice;
  }, 0);

  const unknownCostProducts = products.filter(
    (product) => getProductNumbers(product).costPrice === null
  );

  const totalStock = products.reduce(
    (total, product) =>
      total + getProductNumbers(product).stock,
    0
  );

  const totalPotentialProfit = products.reduce((total, product) => {
    const { stock, profit } = getProductNumbers(product);

    if (profit === null) return total;
    return total + profit * stock;
  }, 0);

  const filteredProducts = products.filter((product) => {
    const term = search.trim().toLowerCase();

    const matchesSearch =
      product.name?.toLowerCase().includes(term) ||
      product.sku?.toLowerCase().includes(term) ||
      product.category?.toLowerCase().includes(term);

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && product.isActive) ||
      (statusFilter === "inactive" && !product.isActive);

    const matchesCategory =
      selectedCategory === "all" ||
      product.category === selectedCategory;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  const categoryProductCount = (name) =>
    products.filter((product) => product.category === name).length;

  return (
    <div className="w-full space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800">
            مدیریت محصولات و انبار
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            مدیریت محصولات، قیمت خرید، سود و موجودی انبار
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="flex items-center gap-2 rounded-xl bg-pink-600 px-5 py-3 text-sm font-bold text-white hover:bg-pink-700"
        >
          <Plus size={18} />
          افزودن محصول
        </Link>
      </div>

      {message && (
        <div className="flex items-center justify-between rounded-xl border border-pink-100 bg-pink-50 p-4 text-sm text-pink-700">
          <span>{message}</span>
          <button onClick={() => setMessage("")}>
            <X size={18} />
          </button>
        </div>
      )}

      {!loading &&
        (outOfStockProducts.length > 0 ||
          lowStockProducts.length > 0) && (
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 font-black text-gray-800">
              <AlertTriangle size={20} className="text-amber-500" />
              هشدارهای انبار
            </h2>

            {outOfStockProducts.length > 0 && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="font-black text-red-700">
                    محصولات ناموجود
                  </h3>
                  <span className="rounded-lg bg-red-100 px-3 py-1 text-xs font-black text-red-700">
                    {outOfStockProducts.length.toLocaleString("fa-IR")} محصول
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {outOfStockProducts.map((product) => (
                    <Link
                      key={product._id}
                      href={`/admin/products/${product._id}/edit`}
                      className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-100"
                    >
                      {product.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {lowStockProducts.length > 0 && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="font-black text-amber-800">
                    موجودی رو به اتمام
                  </h3>
                  <span className="rounded-lg bg-amber-100 px-3 py-1 text-xs font-black text-amber-800">
                    {lowStockProducts.length.toLocaleString("fa-IR")} محصول
                  </span>
                </div>

                <div className="space-y-2">
                  {lowStockProducts.map((product) => {
                    const { stock, threshold } =
                      getProductNumbers(product);

                    return (
                      <Link
                        key={product._id}
                        href={`/admin/products/${product._id}/edit`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white p-3 text-sm"
                      >
                        <span className="font-bold text-gray-800">
                          {product.name}
                        </span>
                        <span className="font-bold text-amber-700">
                          موجودی: {stock.toLocaleString("fa-IR")} عدد
                          <span className="mx-2 text-gray-300">|</span>
                          حد هشدار: {threshold.toLocaleString("fa-IR")}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

      <section className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-black text-gray-800">
              مدیریت دسته‌بندی‌ها
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              ساخت، ویرایش، فعال‌سازی و حذف دسته‌بندی‌ها
            </p>
          </div>

          <button
            onClick={() => setShowCategories(!showCategories)}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-pink-50"
          >
            {showCategories ? <X size={20} /> : <Tags size={20} />}
          </button>
        </div>

        {showCategories && (
          <>
            <form
              onSubmit={saveCategory}
              className="mb-5 flex flex-col gap-3 sm:flex-row"
            >
              <input
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                maxLength={60}
                placeholder="نام دسته‌بندی..."
                className="min-w-0 flex-1 rounded-xl border border-pink-100 bg-[#FFFAFC] px-4 py-3 text-sm text-gray-800 outline-none focus:border-pink-500"
              />

              <button
                disabled={savingCategory || !categoryName.trim()}
                className="flex items-center justify-center gap-2 rounded-xl bg-pink-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
              >
                {editingCategory ? <Check size={18} /> : <Plus size={18} />}
                {savingCategory
                  ? "در حال ثبت..."
                  : editingCategory
                    ? "ذخیره تغییرات"
                    : "ایجاد دسته‌بندی"}
              </button>

              {editingCategory && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(null);
                    setCategoryName("");
                  }}
                  className="rounded-xl border border-pink-100 px-4 py-3 text-sm text-gray-700"
                >
                  انصراف
                </button>
              )}
            </form>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => (
                <div
                  key={category._id}
                  className="rounded-xl border border-pink-100 p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <button
                      onClick={() => setSelectedCategory(category.name)}
                      className="text-right font-bold text-gray-800 hover:text-pink-600"
                    >
                      <Tags size={15} className="ml-1 inline" />
                      {category.name}
                    </button>

                    <span className="text-xs text-gray-500">
                      {categoryProductCount(category.name)} محصول
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => {
                        setEditingCategory(category);
                        setCategoryName(category.name);
                      }}
                      className="rounded-lg bg-blue-50 p-2 text-blue-600"
                      title="ویرایش نام"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      onClick={() => toggleCategory(category)}
                      className={`rounded-lg px-3 py-2 text-xs font-bold ${
                        category.isActive
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {category.isActive ? "فعال" : "غیرفعال"}
                    </button>

                    <button
                      onClick={() => deleteCategory(category)}
                      className="rounded-lg bg-red-50 p-2 text-red-600"
                      title="حذف"
                    >
                      <Trash2 size={16} />
                    </button>

                    <button
                      onClick={() => setSelectedCategory(category.name)}
                      className="mr-auto rounded-lg bg-pink-50 px-3 py-2 text-xs font-bold text-pink-700"
                    >
                      مشاهده محصولات
                    </button>
                  </div>
                </div>
              ))}

              {categories.length === 0 && (
                <p className="text-sm text-gray-500">
                  هنوز دسته‌بندی‌ای ثبت نشده است.
                </p>
              )}
            </div>
          </>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-black text-gray-800">
          خلاصه وضعیت انبار
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Stat
            title="کل محصولات"
            value={products.length}
            icon={<Package size={22} />}
          />

          <Stat
            title="مجموع موجودی انبار"
            value={`${totalStock.toLocaleString("fa-IR")} عدد`}
            icon={<Boxes size={22} />}
          />

          <Stat
            title="ارزش خرید موجودی انبار"
            value={money(inventoryValue)}
            icon={<Wallet size={22} />}
            smallNote={
              unknownCostProducts.length > 0
                ? `${unknownCostProducts.length.toLocaleString("fa-IR")} محصول بدون قیمت خرید`
                : "بر اساس قیمت خرید ثبت‌شده"
            }
          />

          <Stat
            title="سود بالقوه موجودی فعلی"
            value={money(totalPotentialProfit)}
            icon={<TrendingUp size={22} />}
            smallNote="در صورت فروش کل موجودی با قیمت فعلی"
          />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SmallStat
          title="محصولات فعال"
          value={products.filter((p) => p.isActive).length}
          color="green"
        />
        <SmallStat
          title="محصولات غیرفعال"
          value={products.filter((p) => !p.isActive).length}
          color="gray"
        />
        <SmallStat
          title="موجودی کم"
          value={lowStockProducts.length}
          color="amber"
        />
        <SmallStat
          title="ناموجود"
          value={outOfStockProducts.length}
          color="red"
        />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-pink-100 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="absolute right-3 top-3 text-gray-400"
            size={18}
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجوی نام، کد یا دسته‌بندی..."
            className="w-full rounded-xl border border-pink-100 bg-[#FFFAFC] py-3 pr-10 pl-3 text-sm text-gray-800 outline-none focus:border-pink-500"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="rounded-xl border border-pink-100 bg-[#FFFAFC] px-4 py-3 text-sm text-gray-800"
        >
          <option value="all">همه دسته‌بندی‌ها</option>
          {categories.map((category) => (
            <option key={category._id} value={category.name}>
              {category.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-pink-100 bg-[#FFFAFC] px-4 py-3 text-sm text-gray-800"
        >
          <option value="all">همه وضعیت‌ها</option>
          <option value="active">فعال</option>
          <option value="inactive">غیرفعال</option>
        </select>

        <button
          onClick={loadData}
          className="flex items-center justify-center gap-2 rounded-xl border border-pink-100 px-4 py-3 text-sm text-gray-700 transition hover:bg-pink-50"
        >
          <RefreshCw size={16} />
          بروزرسانی
        </button>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="font-black text-gray-800">
          {selectedCategory === "all"
            ? "همه محصولات"
            : `محصولات دسته‌بندی ${selectedCategory}`}
        </h2>

        {selectedCategory !== "all" && (
          <button
            onClick={() => setSelectedCategory("all")}
            className="text-sm text-pink-600"
          >
            نمایش همه محصولات
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-pink-100 bg-white">
        {loading ? (
          <div className="p-12 text-center text-gray-500">
            در حال دریافت اطلاعات...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <Package size={40} className="mx-auto mb-3 opacity-40" />
            محصولی پیدا نشد.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1250px] text-right text-sm">
              <thead className="bg-pink-50 text-gray-600">
                <tr>
                  <th className="p-4">محصول</th>
                  <th className="p-4">کد محصول</th>
                  <th className="p-4">دسته‌بندی</th>
                  <th className="p-4">قیمت خرید</th>
                  <th className="p-4">قیمت فروش نهایی</th>
                  <th className="p-4">سود هر عدد</th>
                  <th className="p-4">موجودی</th>
                  <th className="p-4">حد هشدار</th>
                  <th className="p-4">وضعیت</th>
                  <th className="p-4">عملیات</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => {
                  const {
                    costPrice,
                    discount,
                    stock,
                    sellingPrice,
                    profit,
                    threshold,
                  } = getProductNumbers(product);

                  const isOutOfStock = stock <= 0;
                  const isLowStock =
                    stock > 0 && stock <= threshold;

                  return (
                    <tr
                      key={product._id}
                      className="border-t border-pink-50"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              className="h-11 w-11 rounded-xl object-cover"
                            />
                          ) : (
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-pink-50 text-2xl">
                              {product.emoji || "📦"}
                            </div>
                          )}

                          <span className="font-bold text-gray-800">
                            {product.name}
                          </span>
                        </div>
                      </td>

                      <td className="p-4 text-gray-500">
                        {product.sku}
                      </td>

                      <td className="p-4 text-gray-500">
                        {product.category}
                      </td>

                      <td className="p-4 text-gray-700">
                        {costPrice === null
                          ? "ثبت نشده"
                          : money(costPrice)}
                      </td>

                      <td className="p-4 font-bold text-gray-800">
                        <div>
                          {money(sellingPrice)}
                          {discount > 0 && (
                            <span className="mt-1 block text-xs text-red-500">
                              {discount.toLocaleString("fa-IR")}٪ تخفیف
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-4">
                        {profit === null ? (
                          <span className="text-gray-400">نامشخص</span>
                        ) : (
                          <span
                            className={`font-bold ${
                              profit >= 0
                                ? "text-green-600"
                                : "text-red-600"
                            }`}
                          >
                            {money(profit)}
                          </span>
                        )}
                      </td>

                      <td className="p-4">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`font-black ${
                              isOutOfStock
                                ? "text-red-600"
                                : isLowStock
                                  ? "text-amber-600"
                                  : "text-gray-800"
                            }`}
                          >
                            {stock.toLocaleString("fa-IR")}
                          </span>

                          {isOutOfStock && (
                            <span className="rounded-md bg-red-100 px-2 py-1 text-xs font-bold text-red-700">
                              ناموجود
                            </span>
                          )}

                          {isLowStock && (
                            <span className="rounded-md bg-amber-100 px-2 py-1 text-xs font-bold text-amber-700">
                              موجودی کم
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-4 text-gray-500">
                        {threshold.toLocaleString("fa-IR")}
                      </td>

                      <td className="p-4">
                        <button
                          onClick={() => toggleProduct(product)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                            product.isActive
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {product.isActive ? "فعال" : "غیرفعال"}
                        </button>
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/admin/products/${product._id}/edit`}
                            className="rounded-lg bg-blue-50 p-2 text-blue-600"
                            title="ویرایش"
                          >
                            <Pencil size={17} />
                          </Link>

                          <button
                            onClick={() => deleteProduct(product._id)}
                            className="rounded-lg bg-red-50 p-2 text-red-600"
                            title="حذف"
                          >
                            <Trash2 size={17} />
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

      <p className="text-xs leading-6 text-gray-500">
        ارزش انبار بر اساس قیمت خرید ثبت‌شده و موجودی فعلی محاسبه شده است.
        سود بالقوه نیز بر اساس قیمت فروش پس از تخفیف محاسبه می‌شود و
        به معنی سود قطعی یا فروش انجام‌شده نیست.
      </p>
    </div>
  );
}

function Stat({ title, value, icon, smallNote }) {
  return (
    <div className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-gray-500">{title}</p>
        <span className="text-pink-600">{icon}</span>
      </div>

      <p className="mt-3 break-words text-xl font-black text-gray-800">
        {typeof value === "number"
          ? value.toLocaleString("fa-IR")
          : value}
      </p>

      {smallNote && (
        <p className="mt-2 text-xs text-gray-500">{smallNote}</p>
      )}
    </div>
  );
}

function SmallStat({ title, value, color }) {
  const colors = {
    green: "text-green-600",
    gray: "text-gray-500",
    amber: "text-amber-600",
    red: "text-red-600",
  };

  return (
    <div className="rounded-xl border border-pink-100 bg-white p-4">
      <p className="text-xs text-gray-500">{title}</p>
      <p className={`mt-2 text-2xl font-black ${colors[color]}`}>
        {Number(value).toLocaleString("fa-IR")}
      </p>
    </div>
  );
}