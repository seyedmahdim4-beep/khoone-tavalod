
"use client";

import { useEffect, useRef, useState } from "react";

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const fileRef = useRef(null);

  async function loadCategories() {
    try {
      const response = await fetch("/api/admin/categories", {
        cache: "no-store",
      });
      const data = await response.json();

      if (data.success) setCategories(data.categories);
      else setMessage(data.message || "دریافت دسته‌بندی‌ها ناموفق بود.");
    } catch {
      setMessage("خطا در ارتباط با سرور");
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  async function uploadImage(file) {
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("فرمت عکس باید JPG، PNG یا WEBP باشد.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("حجم عکس نباید بیشتر از ۵ مگابایت باشد.");
      return;
    }

    setUploading(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch("/api/upload/category", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "آپلود عکس ناموفق بود.");
      }

      setImage(data.image);
      setMessage("عکس با موفقیت آپلود شد.");
    } catch (error) {
      setMessage(error.message || "خطا در آپلود عکس");
    } finally {
      setUploading(false);
    }
  }

  async function saveCategory(e) {
    e.preventDefault();

    if (!name.trim()) {
      setMessage("نام دسته‌بندی را وارد کنید.");
      return;
    }

    if (uploading) {
      setMessage("لطفاً تا پایان آپلود عکس صبر کنید.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/categories", {
        method: editingId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          name: name.trim(),
          image,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "ذخیره دسته‌بندی ناموفق بود.");
      }

      setMessage(data.message);
      resetForm();
      await loadCategories();
    } catch (error) {
      setMessage(error.message || "خطا در ذخیره دسته‌بندی");
    } finally {
      setLoading(false);
    }
  }

  function editCategory(category) {
    setEditingId(category._id);
    setName(category.name);
    setImage(category.image || "");
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setName("");
    setImage("");
    if (fileRef.current) fileRef.current.value = "";
  }

  async function toggleActive(category) {
    try {
      const response = await fetch("/api/admin/categories/status", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: category._id,
          isActive: !category.isActive,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "تغییر وضعیت ناموفق بود.");
      }

      await loadCategories();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <main dir="rtl" className="mx-auto max-w-5xl p-4 sm:p-6">
      <h1 className="mb-6 text-2xl font-bold text-gray-800">
        مدیریت دسته‌بندی‌ها
      </h1>

      <form
        onSubmit={saveCategory}
        className="mb-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
      >
        <h2 className="mb-5 text-lg font-bold">
          {editingId ? "ویرایش دسته‌بندی" : "افزودن دسته‌بندی جدید"}
        </h2>

        <label className="mb-2 block text-sm font-medium">
          نام دسته‌بندی
        </label>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="مثلاً بادکنک"
          className="mb-5 w-full rounded-xl border border-gray-300 p-3 outline-none focus:border-pink-500"
        />

        <label className="mb-2 block text-sm font-medium">
          تصویر دسته‌بندی
        </label>

        <div className="mb-5 flex flex-wrap items-center gap-4">
          <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-pink-300 bg-pink-50">
            {image ? (
              <img
                src={image}
                alt="پیش‌نمایش دسته‌بندی"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-xs text-gray-500">بدون تصویر</span>
            )}
          </div>

          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={(e) => uploadImage(e.target.files?.[0])}
              className="block max-w-full text-sm"
            />
            <p className="mt-2 text-xs text-gray-500">
              JPG، PNG یا WEBP - حداکثر ۵ مگابایت
            </p>
            {uploading && (
              <p className="mt-2 text-sm text-pink-600">
                در حال آپلود عکس...
              </p>
            )}
          </div>
        </div>

        {message && (
          <p className="mb-4 rounded-lg bg-pink-50 p-3 text-sm text-pink-700">
            {message}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={loading || uploading}
            className="rounded-xl bg-pink-600 px-6 py-3 text-white hover:bg-pink-700 disabled:opacity-50"
          >
            {loading
              ? "در حال ذخیره..."
              : editingId
                ? "ذخیره تغییرات"
                : "ثبت دسته‌بندی"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-gray-300 px-6 py-3 text-gray-700"
            >
              انصراف
            </button>
          )}
        </div>
      </form>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <h2 className="border-b p-5 text-lg font-bold">
          دسته‌بندی‌های ثبت‌شده ({categories.length})
        </h2>

        {categories.length === 0 ? (
          <p className="p-6 text-center text-gray-500">
            هنوز دسته‌بندی ثبت نشده است.
          </p>
        ) : (
          <div className="divide-y">
            {categories.map((category) => (
              <div
                key={category._id}
                className="flex flex-wrap items-center justify-between gap-4 p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="h-16 w-16 overflow-hidden rounded-full bg-pink-50">
                    {category.image ? (
                      <img
                        src={category.image}
                        alt={category.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-gray-400">
                        بدون عکس
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="font-bold text-gray-800">
                      {category.name}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {category.isActive ? "فعال" : "غیرفعال"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => editCategory(category)}
                    className="rounded-lg bg-blue-50 px-4 py-2 text-sm text-blue-700"
                  >
                    ویرایش
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleActive(category)}
                    className="rounded-lg bg-gray-100 px-4 py-2 text-sm text-gray-700"
                  >
                    {category.isActive ? "غیرفعال کردن" : "فعال کردن"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
