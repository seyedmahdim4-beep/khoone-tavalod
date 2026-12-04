
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Save, Star, Loader2, X } from "lucide-react";

const initialForm = {
  name: "",
  category: "",
  description: "",
  price: "",
  costPrice: "",
  discountPercent: "0",
  stock: "0",
  lowStockThreshold: "5",
  sku: "",
  image: "",
  emoji: "📦",
  popular: false,
  isActive: true,
};

export default function EditProductPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id;

  const [form, setForm] = useState(initialForm);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  useEffect(() => {
    if (id) loadProduct();
  }, [id]);

  async function loadProduct() {
    setLoading(true);
    setError("");

    try {
      const [productsRes, categoriesRes] = await Promise.all([
        fetch("/api/admin/products", { cache: "no-store" }),
        fetch("/api/admin/categories", { cache: "no-store" }),
      ]);

      const productsData = await productsRes.json();
      const categoriesData = await categoriesRes.json();

      if (!productsRes.ok) {
        throw new Error(productsData.message || "دریافت محصولات ناموفق بود.");
      }

      if (!categoriesRes.ok) {
        throw new Error(categoriesData.message || "دریافت دسته‌بندی‌ها ناموفق بود.");
      }

      const product = (productsData.products || []).find(
        (item) => String(item._id) === String(id)
      );

      if (!product) {
        throw new Error("محصول موردنظر پیدا نشد.");
      }

      setCategories(categoriesData.categories || []);

      setForm({
        name: product.name || "",
        category: product.category || "",
        description: product.description || "",
        price: String(product.price ?? ""),
        costPrice:
          product.costPrice === null || product.costPrice === undefined
            ? ""
            : String(product.costPrice),
        discountPercent: String(product.discountPercent ?? 0),
        stock: String(product.stock ?? 0),
        lowStockThreshold: String(product.lowStockThreshold ?? 5),
        sku: product.sku || "",
        image: product.image || "",
        emoji: product.emoji || "📦",
        popular: Boolean(product.popular),
        isActive: product.isActive !== false,
      });
    } catch (err) {
      setError(err.message || "خطا در دریافت اطلاعات محصول.");
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e) {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  useEffect(() => {
    if (!imageFile) {
      setImagePreview("");
      return;
    }

    const previewUrl = URL.createObjectURL(imageFile);
    setImagePreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [imageFile]);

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
      setError("فرمت عکس باید JPG، PNG، WEBP، GIF یا AVIF باشد.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("حجم عکس نباید بیشتر از ۵ مگابایت باشد.");
      e.target.value = "";
      return;
    }

    setError("");
    setImageFile(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    const price = Number(form.price);
    const costPrice =
      form.costPrice.trim() === "" ? null : Number(form.costPrice);
    const stock = Number(form.stock);
    const lowStockThreshold = Number(form.lowStockThreshold);
    const discountPercent = Number(form.discountPercent);
    const sku = form.sku.trim();

    if (!form.name.trim()) {
      setError("نام محصول را وارد کنید.");
      setSaving(false);
      return;
    }

    if (!form.category) {
      setError("دسته‌بندی محصول را انتخاب کنید.");
      setSaving(false);
      return;
    }

    if (!sku) {
      setError("کد محصول (SKU) را وارد کنید.");
      setSaving(false);
      return;
    }

    if (sku.length > 50) {
      setError("کد محصول نباید بیشتر از ۵۰ کاراکتر باشد.");
      setSaving(false);
      return;
    }

    if (!Number.isSafeInteger(price) || price < 0) {
      setError("قیمت فروش باید یک عدد صحیح و نامنفی باشد.");
      setSaving(false);
      return;
    }

    if (
      costPrice !== null &&
      (!Number.isSafeInteger(costPrice) || costPrice < 0)
    ) {
      setError("قیمت خرید باید یک عدد صحیح و نامنفی باشد.");
      setSaving(false);
      return;
    }

    if (!Number.isSafeInteger(stock) || stock < 0) {
      setError("موجودی باید یک عدد صحیح و نامنفی باشد.");
      setSaving(false);
      return;
    }

    if (
      !Number.isSafeInteger(lowStockThreshold) ||
      lowStockThreshold < 0
    ) {
      setError("حد هشدار موجودی باید یک عدد صحیح و نامنفی باشد.");
      setSaving(false);
      return;
    }

    if (
      !Number.isInteger(discountPercent) ||
      discountPercent < 0 ||
      discountPercent > 99
    ) {
      setError("درصد تخفیف باید بین صفر تا ۹۹ باشد.");
      setSaving(false);
      return;
    }

    try {
      let imageUrl = form.image;

      if (imageFile) {
        setMessage("در حال آپلود تصویر...");

        const uploadData = new FormData();
        uploadData.append("image", imageFile);

        const uploadResponse = await fetch("/api/admin/products/upload", {
          method: "POST",
          body: uploadData,
        });

        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok || !uploadResult.success) {
          throw new Error(uploadResult.message || "آپلود تصویر ناموفق بود.");
        }

        imageUrl = uploadResult.image;
      }

      setMessage("در حال ذخیره تغییرات...");

      const response = await fetch(`/api/admin/products/${id}`, {
        method: "PATCH",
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
          sku,
          image: imageUrl.trim(),
          emoji: form.emoji.trim() || "📦",
          popular: form.popular,
          isActive: form.isActive,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage = data.message || "";

        if (
          response.status === 409 ||
          errorMessage.toLowerCase().includes("duplicate") ||
          errorMessage.toLowerCase().includes("e11000") ||
          errorMessage.includes("تکراری") ||
          errorMessage.includes("وجود دارد")
        ) {
          throw new Error(
            "این کد محصول قبلاً ثبت شده است. یک کد دیگر وارد کنید."
          );
        }

        throw new Error(errorMessage || "ویرایش محصول ناموفق بود.");
      }

      setMessage("تغییرات محصول با موفقیت ذخیره شد.");

      setTimeout(() => {
        router.push("/admin/products");
      }, 900);
    } catch (err) {
      setError(err.message || "خطا در ذخیره تغییرات.");
      setMessage("");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-gray-500">
        <Loader2 className="animate-spin" size={22} />
        در حال دریافت اطلاعات محصول...
      </div>
    );
  }

  if (error && !form.name) {
    return (
      <div className="space-y-4 p-6">
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-2 text-sm font-bold text-pink-600"
        >
          <ArrowRight size={18} />
          بازگشت به محصولات
        </Link>
      </div>
    );
  }

  const inputClass =
    "w-full rounded-xl border border-pink-100 bg-pink-50/40 px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-pink-400 focus:bg-white focus:ring-2 focus:ring-pink-100";

  const labelClass =
    "mb-2 block text-sm font-bold text-gray-700";

  const discountedPrice =
    Number(form.price) *
    (1 - Number(form.discountPercent || 0) / 100);

  const estimatedProfit =
    form.costPrice.trim() !== "" &&
    Number.isFinite(discountedPrice)
      ? discountedPrice - Number(form.costPrice)
      : null;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-gray-800">
            ویرایش محصول
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            اطلاعات محصول را ویرایش و ذخیره کنید.
          </p>
        </div>

        <Link
          href="/admin/products"
          className="flex items-center gap-2 rounded-xl border border-pink-100 bg-white px-4 py-3 text-sm font-bold text-gray-600 transition hover:bg-pink-50"
        >
          <ArrowRight size={18} />
          بازگشت
        </Link>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="space-y-5 rounded-2xl border border-pink-100 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-black text-gray-800">
            اطلاعات اصلی محصول
          </h2>

          <div>
            <label className={labelClass}>نام محصول</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              className={inputClass}
              required
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>دسته‌بندی</label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                className={inputClass}
                required
              >
                <option value="">انتخاب دسته‌بندی</option>
                {categories.map((category) => (
                  <option key={category._id} value={category.name}>
                    {category.name}
                  </option>
                ))}
                {form.category &&
                  !categories.some((c) => c.name === form.category) && (
                    <option value={form.category}>{form.category}</option>
                  )}
              </select>
            </div>

            <div>
              <label className={labelClass}>کد محصول (SKU)</label>
              <input
                name="sku"
                value={form.sku}
                onChange={handleChange}
                className={inputClass}
                required
                maxLength={50}
                dir="ltr"
                placeholder="مثلاً KT-A8F29B"
                autoComplete="off"
              />
              <p className="mt-2 text-xs text-gray-500">
                کد محصول باید یکتا باشد. می‌توانید آن را ویرایش کنید.
              </p>
            </div>
          </div>

          <div>
            <label className={labelClass}>توضیحات محصول</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={5}
              className={inputClass}
            />
          </div>
        </section>

        <section className="space-y-5 rounded-2xl border border-pink-100 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-black text-gray-800">
            قیمت، سود و موجودی
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>قیمت خرید هر عدد (تومان)</label>
              <input
                type="number"
                name="costPrice"
                min="0"
                step="1"
                value={form.costPrice}
                onChange={handleChange}
                className={inputClass}
                placeholder="مثلاً ۱۲۰۰۰۰"
              />
            </div>

            <div>
              <label className={labelClass}>قیمت فروش هر عدد (تومان)</label>
              <input
                type="number"
                name="price"
                min="0"
                step="1"
                value={form.price}
                onChange={handleChange}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>درصد تخفیف</label>
              <input
                type="number"
                name="discountPercent"
                min="0"
                max="99"
                step="1"
                value={form.discountPercent}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>موجودی فعلی</label>
              <input
                type="number"
                name="stock"
                min="0"
                step="1"
                value={form.stock}
                onChange={handleChange}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>حد هشدار موجودی</label>
              <input
                type="number"
                name="lowStockThreshold"
                min="0"
                step="1"
                value={form.lowStockThreshold}
                onChange={handleChange}
                className={inputClass}
                required
              />
              <p className="mt-2 text-xs text-gray-500">
                وقتی موجودی به این عدد یا کمتر برسد، هشدار نمایش داده می‌شود.
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-pink-50 p-4">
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
                ? "قیمت خرید وارد نشده"
                : `${Math.round(estimatedProfit).toLocaleString("fa-IR")} تومان`}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              این عدد از قیمت فروش پس از تخفیف منهای قیمت خرید محاسبه می‌شود.
            </p>
          </div>
        </section>

        <section className="space-y-5 rounded-2xl border border-pink-100 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-black text-gray-800">
            تصویر محصول
          </h2>

          <div>
            <label className={labelClass}>انتخاب تصویر جدید</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={selectImage}
              className={inputClass}
            />
            <p className="mt-2 text-xs text-gray-500">
              فرمت‌های JPG، PNG، WEBP، GIF و AVIF؛ حداکثر ۵ مگابایت
            </p>

            {(imagePreview || form.image) && (
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <img
                  src={imagePreview || form.image}
                  alt={form.name || "تصویر محصول"}
                  className="h-28 w-28 rounded-xl border border-pink-100 object-cover"
                />
                <div className="flex flex-col gap-2">
                  <span className="text-xs text-gray-500">
                    {imageFile
                      ? "پیش‌نمایش تصویر انتخاب‌شده"
                      : "تصویر فعلی محصول"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setForm((prev) => ({ ...prev, image: "" }));
                    }}
                    className="flex items-center gap-1 text-sm text-red-600"
                  >
                    <X size={16} /> حذف تصویر
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className={labelClass}>ایموجی جایگزین تصویر</label>
            <input
              name="emoji"
              value={form.emoji}
              onChange={handleChange}
              className={`${inputClass} max-w-32 text-center text-2xl`}
            />
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-pink-100 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-black text-gray-800">
            تنظیمات نمایش محصول
          </h2>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <input
              type="checkbox"
              name="popular"
              checked={form.popular}
              onChange={handleChange}
              className="h-5 w-5 accent-amber-500"
            />
            <span className="flex-1">
              <span className="flex items-center gap-2 font-bold text-amber-800">
                <Star size={18} />
                معرفی به‌عنوان محصول پرفروش
              </span>
              <span className="mt-1 block text-xs text-amber-700">
                این محصول به‌عنوان محصول پرفروش علامت‌گذاری می‌شود.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-pink-100 p-4">
            <input
              type="checkbox"
              name="isActive"
              checked={form.isActive}
              onChange={handleChange}
              className="h-5 w-5 accent-pink-600"
            />
            <span className="text-sm font-bold text-gray-700">
              محصول فعال باشد و در فروشگاه نمایش داده شود.
            </span>
          </label>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-pink-600 px-6 py-4 font-bold text-white transition hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <>
              <Loader2 size={20} className="animate-spin" />
              در حال ذخیره...
            </>
          ) : (
            <>
              <Save size={20} />
              ذخیره تغییرات محصول
            </>
          )}
        </button>
      </form>
    </div>
  );
}
