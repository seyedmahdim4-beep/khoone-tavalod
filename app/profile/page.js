
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Store,
  Phone,
  MapPin,
  UserRound,
  Package,
  LogOut,
  Pencil,
  Save,
  X,
} from "lucide-react";

const PROVINCES_URL =
  "https://raw.githubusercontent.com/sajaddp/list-of-cities-in-Iran/main/dist/json/provinces.json";

const CITIES_URL =
  "https://raw.githubusercontent.com/sajaddp/list-of-cities-in-Iran/main/dist/json/cities-filtered.json";

export default function ProfilePage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [provinces, setProvinces] = useState([]);
  const [cities, setCities] = useState([]);

  const [form, setForm] = useState({
    storeName: "",
    phone: "",
    province: "",
    city: "",
    address: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function initialize() {
      try {
        const [profileResponse, provincesResponse, citiesResponse] =
          await Promise.all([
            fetch("/api/me", { cache: "no-store" }),
            fetch(PROVINCES_URL),
            fetch(CITIES_URL),
          ]);

        const profileData = await profileResponse.json();

        if (!profileResponse.ok || !profileData.user) {
          window.location.href = "/login";
          return;
        }

        const provincesData = await provincesResponse.json();
        const citiesData = await citiesResponse.json();

        const provinceList = Array.isArray(provincesData)
          ? provincesData
          : [];

        const cityList = Array.isArray(citiesData)
          ? citiesData
          : [];

        setProvinces(provinceList);
        setCities(cityList);

        setUser(profileData.user);

        setForm({
          storeName: profileData.user.storeName || "",
          phone: profileData.user.phone || "",
          province: profileData.user.province || "",
          city: profileData.user.city || "",
          address: profileData.user.address || "",
        });
      } catch (err) {
        console.error("Profile initialization error:", err);
        setError("دریافت اطلاعات با خطا مواجه شد.");
      } finally {
        setLoading(false);
      }
    }

    initialize();
  }, []);

  const selectedProvince = provinces.find(
    (province) =>
      province.name === form.province
  );

  const availableCities = cities.filter((city) => {
    const provinceId =
      city.province_id ??
      city.provinceId ??
      city.province;

    return (
      selectedProvince &&
      String(provinceId) === String(selectedProvince.id)
    );
  });

  function updateField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function startEditing() {
    setForm({
      storeName: user.storeName || "",
      phone: user.phone || "",
      province: user.province || "",
      city: user.city || "",
      address: user.address || "",
    });

    setError("");
    setMessage("");
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setError("");
    setForm({
      storeName: user.storeName || "",
      phone: user.phone || "",
      province: user.province || "",
      city: user.city || "",
      address: user.address || "",
    });
  }

  async function saveProfile(e) {
    e.preventDefault();

    if (saving) return;

    if (
      !form.storeName.trim() ||
      !form.phone.trim() ||
      !form.province ||
      !form.city ||
      !form.address.trim()
    ) {
      setError("لطفاً تمام اطلاعات را تکمیل کنید.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/me", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          storeName: form.storeName.trim(),
          phone: form.phone.trim(),
          province: form.province,
          city: form.city,
          address: form.address.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "ذخیره اطلاعات ناموفق بود."
        );
      }

      const updatedUser = data.user || {
        ...user,
        ...form,
      };

      setUser(updatedUser);
      setForm({
        storeName: updatedUser.storeName || "",
        phone: updatedUser.phone || "",
        province: updatedUser.province || "",
        city: updatedUser.city || "",
        address: updatedUser.address || "",
      });

      setEditing(false);
      setMessage("اطلاعات حساب شما با موفقیت ویرایش شد.");
    } catch (err) {
      setError(err.message || "خطا در ذخیره اطلاعات.");
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    window.location.href = "/";
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-pink-50/50 text-gray-500">
        در حال دریافت اطلاعات...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="py-20 text-center text-gray-500">
        {error || "اطلاعات حساب کاربری دریافت نشد."}
      </div>
    );
  }

  const items = [
    { label: "نام فروشگاه", value: user.storeName, icon: Store },
    { label: "شماره موبایل", value: user.phone, icon: Phone },
    { label: "استان", value: user.province, icon: MapPin },
    { label: "شهر", value: user.city, icon: MapPin },
    { label: "نشانی", value: user.address, icon: MapPin },
  ];

  return (
    <main className="min-h-screen bg-pink-50/50 px-4 py-10">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <h1 className="text-2xl font-black text-gray-800">
            حساب کاربری من
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            اطلاعات فروشگاه و حساب خود را مدیریت کنید.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-3xl border border-pink-100 bg-white p-6 md:col-span-2">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-pink-100 p-3 text-pink-600">
                  <UserRound size={25} />
                </div>

                <div>
                  <h2 className="font-bold text-gray-800">
                    اطلاعات فروشگاه
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    مشخصات ثبت‌شده شما
                  </p>
                </div>
              </div>

              {!editing && (
                <button
                  type="button"
                  onClick={startEditing}
                  className="flex items-center gap-2 rounded-xl bg-pink-50 px-4 py-2 text-sm font-semibold text-pink-600 transition hover:bg-pink-100"
                >
                  <Pencil size={16} />
                  ویرایش
                </button>
              )}
            </div>

            {message && (
              <div className="mb-5 rounded-xl bg-green-50 p-3 text-sm text-green-700">
                {message}
              </div>
            )}

            {error && (
              <div className="mb-5 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {editing ? (
              <form onSubmit={saveProfile} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    نام فروشگاه
                  </label>

                  <input
                    required
                    value={form.storeName}
                    onChange={(e) =>
                      updateField("storeName", e.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-800 outline-none focus:border-pink-400"
                    placeholder="نام فروشگاه"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    شماره موبایل
                  </label>

                  <input
                    required
                    type="tel"
                    value={form.phone}
                    onChange={(e) =>
                      updateField("phone", e.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-800 outline-none focus:border-pink-400"
                    placeholder="شماره موبایل"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      استان
                    </label>

                    <select
                      required
                      value={form.province}
                      onChange={(e) => {
                        setForm((previous) => ({
                          ...previous,
                          province: e.target.value,
                          city: "",
                        }));
                      }}
                      className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-800 outline-none focus:border-pink-400"
                    >
                      <option value="">انتخاب استان</option>

                      {provinces.map((province) => (
                        <option
                          key={province.id}
                          value={province.name}
                        >
                          {province.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      شهر
                    </label>

                    <select
                      required
                      value={form.city}
                      disabled={!form.province}
                      onChange={(e) =>
                        updateField("city", e.target.value)
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-800 outline-none focus:border-pink-400 disabled:bg-gray-100"
                    >
                      <option value="">انتخاب شهر</option>

                      {availableCities.map((city) => (
                        <option
                          key={city.id}
                          value={city.name}
                        >
                          {city.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    نشانی کامل
                  </label>

                  <textarea
                    required
                    rows={4}
                    value={form.address}
                    onChange={(e) =>
                      updateField("address", e.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-800 outline-none focus:border-pink-400"
                    placeholder="نشانی کامل، پلاک و واحد"
                  />
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 rounded-xl bg-pink-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-pink-700 disabled:opacity-60"
                  >
                    <Save size={17} />
                    {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
                  </button>

                  <button
                    type="button"
                    onClick={cancelEditing}
                    disabled={saving}
                    className="flex items-center gap-2 rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                  >
                    <X size={17} />
                    انصراف
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-5">
                {items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.label}
                      className="flex gap-3 border-b border-pink-50 pb-4 last:border-0"
                    >
                      <Icon
                        size={20}
                        className="shrink-0 text-pink-500"
                      />

                      <div className="min-w-0">
                        <p className="mb-1 text-xs text-gray-500">
                          {item.label}
                        </p>

                        <p className="break-words text-sm font-medium text-gray-800">
                          {item.value || "ثبت نشده"}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <Link
              href="/orders"
              className="flex items-center gap-3 rounded-2xl border border-pink-100 bg-white p-5 text-gray-700 transition hover:border-pink-300 hover:bg-pink-50"
            >
              <Package className="text-pink-500" />
              <span className="text-sm font-semibold">
                سفارش‌های من
              </span>
            </Link>

            <button
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-2xl border border-pink-100 bg-white p-5 text-red-500 transition hover:border-red-300 hover:bg-red-50"
            >
              <LogOut size={20} />
              <span className="text-sm font-semibold">
                خروج از حساب
              </span>
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
