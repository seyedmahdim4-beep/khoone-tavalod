"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function generateSKU() {
  return `KT-${crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;
}

export default function NewProductPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [form, setForm] = useState({
    name: "",
    category: searchParams.get("category") || "",
    description: "",
    price: "",
    costPrice: "",
    discountPercent: "0",
    stock: "",
    lowStockThreshold: "5",
    sku: "",
    image: "",
    emoji: "📦",
    popular: false,
    isActive: true,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      sku: prev.sku || generateSKU(),
    }));
  }, []);

  useEffect(() => {
    async function loadCategories() {
      try {
        const response = await fetch("/api/admin/categories", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "دریافت دسته‌بندی‌ها ناموفق بود."
          );
        }

        setCategories(data.categories || []);
      } catch (error) {
        setMessage(error.message || "دریافت دسته‌بندی‌ها ناموفق بود.");
      } finally {
        setLoading(false);
      }
    }

    loadCategories();
  }, []);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview("");
      return;
    }

    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);

    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  function change(e) {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function regenerateSKU() {
    setForm((prev) => ({
      ...prev,
      sku: generateSKU(),
    }));
  }

  function selectImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "image/avif",
    ];

    if (!allowedTypes.includes(file.type)) {
      setMessage("فرمت عکس باید JPG، PNG، WEBP، GIF یا AVIF باشد.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("حجم عکس نباید بیشتر از ۵ مگابایت باشد.");
      e.target.value = "";
      return;
    }

    setMessage("");
    setImageFile(file);
  }

  async function submit(e) {
    e.preventDefault();

    setMessage("");

    if (!form.name.trim()) {
      setMessage("نام محصول را وارد کن.");
      return;
    }

    if (!form.category) {
      setMessage("دسته‌بندی محصول را انتخاب کن.");
      return;
    }

    if (!form.sku.trim()) {
      setMessage("کد محصول را وارد کن.");
      return;
    }

    const price = Number(form.price);
    const costPrice = Number(form.costPrice);
    const stock = Number(form.stock);
    const lowStockThreshold = Number(form.lowStockThreshold);
    const discountPercent = Number(form.discountPercent);

    if (!Number.isSafeInteger(price) || price < 0) {
      setMessage("قیمت فروش محصول معتبر نیست.");
      return;
    }

    if (
      form.costPrice === "" ||
      !Number.isSafeInteger(costPrice) ||
      costPrice < 0
    ) {
      setMessage("بهای خرید محصول معتبر نیست.");
      return;
    }

    if (!Number.isSafeInteger(stock) || stock < 0) {
      setMessage("موجودی باید عدد صحیح و غیرمنفی باشد.");
      return;
    }

    if (
      !Number.isSafeInteger(lowStockThreshold) ||
      lowStockThreshold < 0
    ) {
      setMessage("حد هشدار موجودی باید عدد صحیح و غیرمنفی باشد.");
      return;
    }

    if (
      !Number.isInteger(discountPercent) ||
      discountPercent < 0 ||
      discountPercent > 99
    ) {
      setMessage("درصد تخفیف باید عددی بین صفر تا ۹۹ باشد.");
      return;
    }

    setSaving(true);

    try {
      let imageUrl = form.image;

      if (imageFile) {
        setMessage("در حال آپلود عکس...");

        const uploadData = new FormData();
        uploadData.append("image", imageFile);

        const uploadResponse = await fetch(
          "/api/admin/products/upload",
          {
            method: "POST",
            body: uploadData,
          }
        );

        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok || !uploadResult.success) {
          throw new Error(
            uploadResult.message || "آپلود عکس ناموفق بود."
          );
        }

        imageUrl = uploadResult.image;
      }

      setMessage("در حال ذخیره محصول...");

      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.name.trim(),
          category: form.category,
          description: form.description,
          price,
          costPrice,
          discountPercent,
          stock,
          lowStockThreshold,
          sku: form.sku.trim(),
          image: imageUrl,
          emoji: form.emoji.trim() || "📦",
          popular: form.popular,
          isActive: form.isActive,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "ثبت محصول ناموفق بود.");
      }

      setMessage("محصول با موفقیت ثبت شد.");

      router.push("/admin/products");
      router.refresh();
    } catch (error) {
      setMessage(error.message || "خطا در ثبت محصول");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-pink-100 bg-[#FFFAFC] px-4 py-3 text-sm text-gray-800 outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-100";

  const activeCategories = categories.filter(
    (category) => category.isActive
  );

  const estimatedProfit =
    form.price !== "" && form.costPrice !== ""
      ? Math.round(
          Number(form.price) *
            (1 - Number(form.discountPercent || 0) / 100) -
            Number(form.costPrice)
        )
      : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8">
      <div>
        <Link href="/admin/products" className="text-sm text-pink-600">
          بازگشت به مدیریت محصولات
        </Link>

        <h1 className="mt-3 text-2xl font-black text-gray-800">
          افزودن محصول جدید
        </h1>
      </div>

      {message && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          {message}
        </div>
      )}

      {loading ? (
        <p className="text-gray-500">در حال دریافت دسته‌بندی‌ها...</p>
      ) : (
        <form
          onSubmit={submit}
          className="space-y-5 rounded-2xl border border-pink-100 bg-white p-5 shadow-sm"
        >
          <div>
            <label className="mb-2 block text-sm font-bold text-gray-800">
              نام محصول
            </label>
            <input
              name="name"
              value={form.name}
              onChange={change}
              required
              maxLength={150}
              className={inputClass}
              placeholder="نام محصول"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-gray-800">
              دسته‌بندی
            </label>
            <select
              name="category"
              value={form.category}
              onChange={change}
              required
              className={inputClass}
            >
              <option value="">انتخاب دسته‌بندی</option>

              {activeCategories.map((category) => (
                <option key={category._id} value={category.name}>
                  {category.name}
                </option>
              ))}
            </select>

            {activeCategories.length === 0 && (
              <p className="mt-2 text-xs text-red-500">
                ابتدا یک دسته‌بندی فعال بساز.
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-gray-800">
              توضیحات
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={change}
              rows={4}
              className={inputClass}
              placeholder="توضیحات محصول..."
            />
          </div>

          <div className="space-y-4">
            <h2 className="font-black text-gray-800">
              قیمت و موجودی
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-bold text-gray-800">
                  قیمت فروش (تومان)
                </label>
                <input
                  name="price"
                  type="number"
                  min="0"
                  step="1"
                  value={form.price}
                  onChange={change}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-gray-800">
                  بهای خرید (تومان)
                </label>
                <input
                  name="costPrice"
                  type="number"
                  min="0"
                  step="1"
                  value={form.costPrice}
                  onChange={change}
                  required
                  className={inputClass}
                  placeholder="قیمت خرید محصول"
                />
                <p className="mt-1 text-xs text-gray-500">
                  برای محاسبه سود هر محصول استفاده می‌شود.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-gray-800">
                  درصد تخفیف
                </label>
                <input
                  name="discountPercent"
                  type="number"
                  min="0"
                  max="99"
                  step="1"
                  value={form.discountPercent}
                  onChange={change}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-gray-800">
                  موجودی اولیه
                </label>
                <input
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={change}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-gray-800">
                  حد هشدار موجودی
                </label>
                <input
                  name="lowStockThreshold"
                  type="number"
                  min="0"
                  step="1"
                  value={form.lowStockThreshold}
                  onChange={change}
                  required
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-gray-500">
                  وقتی موجودی به این عدد یا کمتر برسد هشدار می‌گیری.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-pink-100 bg-pink-50 p-4">
              <p className="text-sm font-bold text-gray-700">
                سود تقریبی هر عدد پس از تخفیف
              </p>

              <p
                className={`mt-2 text-xl font-black ${
                  estimatedProfit === null
                    ? "text-gray-500"
                    : estimatedProfit >= 0
                      ? "text-green-600"
                      : "text-red-600"
                }`}
              >
                {estimatedProfit === null
                  ? "قیمت‌ها را وارد کن"
                  : `${estimatedProfit.toLocaleString("fa-IR")} تومان`}
              </p>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-gray-800">
              کد محصول (SKU)
            </label>

            <div className="flex gap-2">
              <input
                name="sku"
                value={form.sku}
                onChange={change}
                required
                maxLength={50}
                className={inputClass}
                placeholder="کد محصول"
                dir="ltr"
              />

              <button
                type="button"
                onClick={regenerateSKU}
                className="shrink-0 rounded-xl bg-pink-100 px-4 text-sm font-bold text-pink-700 transition hover:bg-pink-200"
              >
                تولید کد جدید
              </button>
            </div>

            <p className="mt-2 text-xs text-gray-500">
              کد به‌صورت خودکار ساخته شده؛ می‌توانی آن را تغییر بدهی.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-gray-800">
              انتخاب عکس محصول از گالری
            </label>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={selectImage}
              className={inputClass}
            />

            {imagePreview && (
              <div className="mt-3">
                <img
                  src={imagePreview}
                  alt="پیش‌نمایش محصول"
                  className="h-40 w-40 rounded-xl border border-pink-100 object-cover"
                />

                <button
                  type="button"
                  onClick={() => setImageFile(null)}
                  className="mt-2 text-sm text-red-600"
                >
                  حذف عکس انتخاب‌شده
                </button>
              </div>
            )}

            <p className="mt-2 text-xs text-gray-500">
              حداکثر حجم عکس: ۵ مگابایت
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-gray-800">
              ایموجی محصول
            </label>
            <input
              name="emoji"
              value={form.emoji}
              onChange={change}
              className={inputClass}
            />
          </div>

          <div className="flex flex-wrap gap-6 text-sm text-gray-700">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="popular"
                checked={form.popular}
                onChange={change}
                className="accent-pink-600"
              />
              محصول محبوب
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="isActive"
                checked={form.isActive}
                onChange={change}
                className="accent-pink-600"
              />
              محصول فعال
            </label>
          </div>

          <button
            type="submit"
            disabled={saving || activeCategories.length === 0}
            className="w-full rounded-xl bg-pink-600 px-5 py-3 font-bold text-white transition hover:bg-pink-700 disabled:opacity-50"
          >
            {saving ? "لطفاً صبر کن..." : "ذخیره محصول"}
          </button>
        </form>
      )}
    </div>
  );
}