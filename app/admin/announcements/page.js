"use client";

import { useEffect, useRef, useState } from "react";

const emptyForm = {
  title: "",
  text: "",
  image: "",
  sortOrder: 0,
  isActive: true,
};

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const fileRef = useRef(null);

  async function loadAnnouncements() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/announcements");
      const data = await response.json();

      if (!response.ok || !data.success) {
        showMessage(data.message || "دریافت اطلاعیه‌ها ناموفق بود.", "error");
        return;
      }

      setAnnouncements(data.announcements || []);
    } catch {
      showMessage("خطا در ارتباط با سرور.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAnnouncements();
  }, []);

  function showMessage(text, type = "success") {
    setMessage(text);
    setMessageType(type);
  }

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function startEdit(item) {
    setEditingId(item._id);
    setForm({
      title: item.title || "",
      text: item.text || "",
      image: item.image || "",
      sortOrder: item.sortOrder ?? 0,
      isActive: item.isActive !== false,
    });
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setMessage("");
    if (fileRef.current) fileRef.current.value = "";
  }

  async function handleImageUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showMessage("فقط تصاویر JPG، PNG و WebP مجاز هستند.", "error");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showMessage("حجم تصویر نباید بیشتر از ۵ مگابایت باشد.", "error");
      event.target.value = "";
      return;
    }

    setUploading(true);
    setMessage("");

    try {
      const body = new FormData();
      body.append("image", file);

      const response = await fetch("/api/admin/announcements/upload", {
        method: "POST",
        body,
      });

      const data = await response.json();

      if (!response.ok || !data.image) {
        showMessage(data.message || "آپلود تصویر ناموفق بود.", "error");
        return;
      }

      setForm((prev) => ({ ...prev, image: data.image }));
      showMessage("تصویر با موفقیت آپلود شد.");
    } catch {
      showMessage("خطا در آپلود تصویر.", "error");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (uploading) return;

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/announcements", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingId ? { ...form, id: editingId } : form
        ),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        showMessage(data.message || "ذخیره اطلاعیه ناموفق بود.", "error");
        return;
      }

      resetForm();
      showMessage(data.message || "اطلاعیه با موفقیت ذخیره شد.");
      await loadAnnouncements();
    } catch {
      showMessage("خطا در ارتباط با سرور.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function deleteAnnouncement(id) {
    if (!window.confirm("از حذف این اطلاعیه مطمئنی؟")) return;

    try {
      const response = await fetch("/api/admin/announcements", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        showMessage(data.message || "حذف اطلاعیه ناموفق بود.", "error");
        return;
      }

      if (editingId === id) resetForm();

      showMessage("اطلاعیه حذف شد.");
      await loadAnnouncements();
    } catch {
      showMessage("خطا در ارتباط با سرور.", "error");
    }
  }

  async function toggleActive(item) {
    try {
      const response = await fetch("/api/admin/announcements", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item._id,
          isActive: !item.isActive,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        showMessage(data.message || "تغییر وضعیت ناموفق بود.", "error");
        return;
      }

      showMessage(item.isActive ? "اطلاعیه غیرفعال شد." : "اطلاعیه فعال شد.");
      await loadAnnouncements();
    } catch {
      showMessage("خطا در ارتباط با سرور.", "error");
    }
  }

  const activeCount = announcements.filter((item) => item.isActive).length;

  return (
    <main dir="rtl" className="min-h-screen bg-[#fff8fb] p-4 text-gray-800 md:p-8">
      <div className="mx-auto max-w-6xl space-y-7">

        <header className="overflow-hidden rounded-3xl bg-gradient-to-l from-[#be185d] via-[#db2777] to-[#f472b6] p-6 text-white shadow-lg shadow-pink-200 md:p-8">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div>
              <p className="mb-2 text-sm text-pink-100">پنل مدیریت خونه تولد</p>
              <h1 className="text-2xl font-black md:text-3xl">مدیریت اطلاعیه‌ها</h1>
              <p className="mt-3 text-sm text-pink-100">
                اطلاعیه‌های فروشگاهت رو اینجا مدیریت کن.
              </p>
            </div>
            <div className="flex gap-3">
              <div className="min-w-24 rounded-2xl bg-white/15 p-4 text-center backdrop-blur">
                <div className="text-2xl font-black">{announcements.length}</div>
                <div className="mt-1 text-xs text-pink-100">کل اطلاعیه‌ها</div>
              </div>
              <div className="min-w-24 rounded-2xl bg-white/15 p-4 text-center backdrop-blur">
                <div className="text-2xl font-black">{activeCount}</div>
                <div className="mt-1 text-xs text-pink-100">اطلاعیه فعال</div>
              </div>
            </div>
          </div>
        </header>

        {message && (
          <div className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-sm ${
            messageType === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-green-200 bg-green-50 text-green-700"
          }`}>
            <span>{message}</span>
            <button type="button" onClick={() => setMessage("")} className="text-lg">×</button>
          </div>
        )}

        <section className="overflow-hidden rounded-3xl border border-pink-100 bg-white shadow-sm">
          <div className="border-b border-pink-100 bg-pink-50/70 px-5 py-5 md:px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-100 text-xl">✏️</div>
              <div>
                <h2 className="font-bold text-gray-900">
                  {editingId ? "ویرایش اطلاعیه" : "ساخت اطلاعیه جدید"}
                </h2>
                <p className="mt-1 text-xs text-gray-500">اطلاعات اطلاعیه رو وارد کن.</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 p-5 md:p-7">
            <div className="grid gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-bold">عنوان اطلاعیه</label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  maxLength={100}
                  required
                  placeholder="مثلاً جشنواره تخفیف ویژه تولد"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 outline-none transition focus:border-pink-400 focus:bg-white focus:ring-4 focus:ring-pink-50"
                />
                <p className="mt-1 text-left text-xs text-gray-400">{form.title.length}/100</p>
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-bold">متن اطلاعیه</label>
                <textarea
                  name="text"
                  value={form.text}
                  onChange={handleChange}
                  maxLength={1000}
                  required
                  rows={4}
                  placeholder="متن اطلاعیه رو اینجا بنویس..."
                  className="w-full resize-y rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 leading-7 outline-none transition focus:border-pink-400 focus:bg-white focus:ring-4 focus:ring-pink-50"
                />
                <p className="mt-1 text-left text-xs text-gray-400">{form.text.length}/1000</p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold">ترتیب نمایش</label>
                <input
                  name="sortOrder"
                  type="number"
                  value={form.sortOrder}
                  onChange={handleChange}
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 outline-none focus:border-pink-400 focus:bg-white"
                />
                <p className="mt-1 text-xs text-gray-400">عدد کمتر یعنی نمایش بالاتر</p>
              </div>

              <div className="flex items-center">
                <label className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-pink-100 bg-pink-50/60 p-4">
                  <div>
                    <div className="text-sm font-bold">نمایش در سایت</div>
                    <div className="mt-1 text-xs text-gray-500">اطلاعیه برای مشتریان قابل مشاهده باشد</div>
                  </div>
                  <input
                    type="checkbox"
                    name="isActive"
                    checked={form.isActive}
                    onChange={handleChange}
                    className="h-5 w-5 accent-pink-600"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">تصویر اطلاعیه</label>
              <div className="grid gap-4 md:grid-cols-[1fr_220px]">
                <div>
                  <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-pink-200 bg-pink-50/50 p-5 text-center transition hover:border-pink-400 hover:bg-pink-50">
                    <span className="mb-2 text-3xl">📷</span>
                    <span className="text-sm font-bold text-pink-700">
                      {uploading ? "در حال آپلود تصویر..." : "انتخاب تصویر از دستگاه"}
                    </span>
                    <span className="mt-2 text-xs text-gray-500">JPG، PNG یا WebP · حداکثر ۵ مگابایت</span>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                  {uploading && (
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-pink-100">
                      <div className="h-full w-2/3 animate-pulse rounded-full bg-pink-500" />
                    </div>
                  )}
                </div>

                <div className="flex min-h-36 items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-gray-50">
                  {form.image ? (
                    <div className="relative h-full min-h-36 w-full">
                      <img src={form.image} alt="پیش‌نمایش تصویر" className="absolute inset-0 h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, image: "" }))}
                        className="absolute left-2 top-2 rounded-xl bg-black/65 px-3 py-2 text-xs text-white hover:bg-red-600"
                      >
                        حذف تصویر
                      </button>
                    </div>
                  ) : (
                    <span className="text-sm text-gray-400">پیش‌نمایش تصویر</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-gray-100 pt-5">
              <button
                type="submit"
                disabled={saving || uploading}
                className="rounded-2xl bg-pink-600 px-7 py-3 font-bold text-white shadow-md shadow-pink-200 transition hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "در حال ذخیره..." : editingId ? "ذخیره تغییرات" : "＋ ثبت اطلاعیه"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-2xl border border-gray-200 px-6 py-3 text-sm font-bold text-gray-600 hover:bg-gray-50"
                >
                  انصراف
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-gray-900">اطلاعیه‌های ثبت‌شده</h2>
              <p className="mt-1 text-xs text-gray-500">مدیریت و ویرایش اطلاعیه‌های فروشگاه</p>
            </div>
            <button
              type="button"
              onClick={loadAnnouncements}
              className="rounded-xl border border-pink-200 bg-white px-4 py-2 text-sm font-bold text-pink-700 hover:bg-pink-50"
            >
              ↻ بروزرسانی
            </button>
          </div>

          {loading ? (
            <div className="rounded-3xl border bg-white p-12 text-center text-gray-500">
              در حال دریافت اطلاعیه‌ها...
            </div>
          ) : announcements.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-pink-200 bg-white p-12 text-center">
              <div className="text-5xl">📢</div>
              <h3 className="mt-4 font-bold">هنوز اطلاعیه‌ای ثبت نشده</h3>
              <p className="mt-2 text-sm text-gray-500">اولین اطلاعیه فروشگاهت رو ایجاد کن.</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {announcements.map((item) => (
                <article key={item._id} className="overflow-hidden rounded-3xl border border-pink-100 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  {item.image ? (
                    <img src={item.image} alt={item.title} className="h-44 w-full object-cover" />
                  ) : (
                    <div className="flex h-32 items-center justify-center bg-gradient-to-l from-pink-100 to-purple-100 text-4xl">🎈</div>
                  )}

                  <div className="space-y-4 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-black text-gray-900">{item.title}</h3>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                        item.isActive
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-500"
                      }`}>
                        {item.isActive ? "● فعال" : "● غیرفعال"}
                      </span>
                    </div>

                    <p className="line-clamp-3 whitespace-pre-wrap text-sm leading-7 text-gray-600">
                      {item.text}
                    </p>

                    <div className="flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-gray-400">
                      <span>ترتیب نمایش: {item.sortOrder}</span>
                      <span>{item.image ? "دارای تصویر" : "بدون تصویر"}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="rounded-xl bg-blue-50 px-2 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
                      >
                        ویرایش
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(item)}
                        className="rounded-xl bg-amber-50 px-2 py-2.5 text-xs font-bold text-amber-700 hover:bg-amber-100"
                      >
                        {item.isActive ? "غیرفعال" : "فعال کردن"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAnnouncement(item._id)}
                        className="rounded-xl bg-red-50 px-2 py-2.5 text-xs font-bold text-red-600 hover:bg-red-100"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}