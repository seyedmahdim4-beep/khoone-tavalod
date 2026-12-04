
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  StickyNote,
  ArrowRight,
} from "lucide-react";

export default function AdminNotesPage() {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadNotes() {
    try {
      const response = await fetch("/api/admin/notes", {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "خطا در دریافت یادداشت‌ها");
        return;
      }

      setNotes(data.notes || []);
    } catch {
      setMessage("ارتباط با سرور برقرار نشد.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotes();
  }, []);

  function resetForm() {
    setTitle("");
    setContent("");
    setEditingId(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!content.trim()) {
      setMessage("متن یادداشت را وارد کنید.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch(
        editingId
          ? `/api/admin/notes/${editingId}`
          : "/api/admin/notes",
        {
          method: editingId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ title, content }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "ذخیره یادداشت ناموفق بود.");
        return;
      }

      resetForm();
      await loadNotes();
      setMessage("یادداشت با موفقیت ذخیره شد.");
    } catch {
      setMessage("خطا در ارتباط با سرور.");
    } finally {
      setSaving(false);
    }
  }

  function startEditing(note) {
    setEditingId(note._id);
    setTitle(note.title || "");
    setContent(note.content || "");
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteNote(id) {
    if (!window.confirm("از حذف این یادداشت مطمئن هستید؟")) return;

    try {
      const response = await fetch(`/api/admin/notes/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "حذف یادداشت ناموفق بود.");
        return;
      }

      setNotes((prev) => prev.filter((note) => note._id !== id));

      if (editingId === id) resetForm();

      setMessage("یادداشت حذف شد.");
    } catch {
      setMessage("خطا در ارتباط با سرور.");
    }
  }

  function formatDate(date) {
    return new Date(date).toLocaleString("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#FFF8FA] px-4 py-8"
    >
      <div className="mx-auto max-w-5xl">
        <Link
          href="/admin"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#A95773] hover:text-[#823C58]"
        >
          <ArrowRight size={18} />
          بازگشت به پنل مدیریت
        </Link>

        <div className="mb-7 flex items-center gap-3">
          <div className="rounded-2xl bg-[#F8E5EC] p-3 text-[#B96882]">
            <StickyNote size={27} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-[#604B54]">
              یادداشت‌های مدیریت
            </h1>
            <p className="mt-1 text-sm text-[#A38E97]">
              ثبت و مدیریت یادداشت‌های شخصی و کاری
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mb-8 rounded-3xl border border-[#F0E1E7] bg-white p-5 shadow-sm sm:p-7"
        >
          <h2 className="mb-5 text-lg font-bold text-[#604B54]">
            {editingId ? "ویرایش یادداشت" : "یادداشت جدید"}
          </h2>

          <div className="mb-4">
            <label className="mb-2 block text-sm font-semibold text-[#806B74]">
              عنوان یادداشت (اختیاری)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              placeholder="مثلاً کارهای امروز"
              className="w-full rounded-xl border border-[#E8D5DC] bg-white px-4 py-3 text-[#604B54] outline-none focus:border-[#C97891]"
            />
          </div>

          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold text-[#806B74]">
              متن یادداشت
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
              maxLength={10000}
              rows={6}
              placeholder="هر چیزی که می‌خواهید یادداشت کنید..."
              className="w-full resize-y rounded-xl border border-[#E8D5DC] bg-white px-4 py-3 leading-8 text-[#604B54] outline-none focus:border-[#C97891]"
            />
          </div>

          {message && (
            <p className="mb-4 text-sm text-[#A95773]">
              {message}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-[#C97891] px-6 py-3 font-bold text-white transition hover:bg-[#A95773] disabled:opacity-50"
            >
              <Save size={18} />
              {saving
                ? "در حال ذخیره..."
                : editingId
                  ? "ذخیره تغییرات"
                  : "ثبت یادداشت"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="flex items-center gap-2 rounded-xl border border-[#E8C8D3] px-5 py-3 font-semibold text-[#A95773]"
              >
                <X size={18} />
                انصراف
              </button>
            )}
          </div>
        </form>

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-black text-[#604B54]">
            همه یادداشت‌ها
          </h2>
          <span className="rounded-full bg-[#F8E5EC] px-3 py-1 text-sm font-bold text-[#A95773]">
            {notes.length} یادداشت
          </span>
        </div>

        {loading ? (
          <p className="py-12 text-center text-[#A38E97]">
            در حال دریافت یادداشت‌ها...
          </p>
        ) : notes.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#E8C8D3] bg-white py-16 text-center">
            <StickyNote
              size={42}
              className="mx-auto mb-3 text-[#D9A5B6]"
            />
            <p className="font-semibold text-[#806B74]">
              هنوز یادداشتی ثبت نشده است.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {notes.map((note) => (
              <article
                key={note._id}
                className="rounded-2xl border border-[#F0E1E7] bg-white p-5 shadow-sm"
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <h3 className="font-black text-[#604B54]">
                    {note.title || "بدون عنوان"}
                  </h3>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => startEditing(note)}
                      aria-label="ویرایش"
                      className="rounded-lg bg-[#F9EEF2] p-2 text-[#B96882] hover:bg-[#F3DCE5]"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteNote(note._id)}
                      aria-label="حذف"
                      className="rounded-lg bg-red-50 p-2 text-red-500 hover:bg-red-100"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>

                <p className="whitespace-pre-wrap break-words text-sm leading-8 text-[#806B74]">
                  {note.content}
                </p>

                <div className="mt-5 border-t border-[#F3E8EC] pt-3 text-xs text-[#A38E97]">
                  <p>{note.createdBy || "مدیر"}</p>
                  <p className="mt-1">
                    {formatDate(note.createdAt)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
