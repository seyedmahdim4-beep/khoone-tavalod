
"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Store, ArrowRight, MapPin, Lock } from "lucide-react";

const PROVINCES_URL =
  "https://raw.githubusercontent.com/sajaddp/list-of-cities-in-Iran/main/dist/json/provinces.json";

const CITIES_URL =
  "https://raw.githubusercontent.com/sajaddp/list-of-cities-in-Iran/main/dist/json/cities-filtered.json";

function RegisterContent() {
  const searchParams = useSearchParams();

  const [form, setForm] = useState({
    storeName: "",
    phone: "",
    province: "",
    city: "",
    address: "",
    password: "",
    confirmPassword: "",
  });

  const [provinces, setProvinces] = useState([]);
  const [cities, setCities] = useState([]);
  const [loadingLocations, setLoadingLocations] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadLocations() {
      try {
        const [provinceResponse, cityResponse] = await Promise.all([
          fetch(PROVINCES_URL),
          fetch(CITIES_URL),
        ]);

        if (!provinceResponse.ok || !cityResponse.ok) {
          throw new Error("خطا در دریافت اطلاعات استان و شهر");
        }

        const provinceData = await provinceResponse.json();
        const cityData = await cityResponse.json();

        setProvinces(provinceData);
        setCities(cityData);
      } catch (error) {
        console.error(error);
        setMessage("دریافت فهرست استان‌ها و شهرها ناموفق بود. صفحه را دوباره بارگذاری کنید.");
      } finally {
        setLoadingLocations(false);
      }
    }

    loadLocations();
  }, []);

  const selectedProvince = provinces.find(
    (province) => province.name === form.province
  );

  const filteredCities = selectedProvince
    ? cities
        .filter(
          (city) => String(city.province_id) === String(selectedProvince.id)
        )
        .sort((a, b) => a.name.localeCompare(b.name, "fa"))
    : [];

  function handleChange(e) {
    const { name, value } = e.target;

    if (name === "province") {
      setForm((previous) => ({
        ...previous,
        province: value,
        city: "",
      }));
      return;
    }

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");

    if (!/^09\d{9}$/.test(form.phone)) {
      setMessage("شماره موبایل معتبر نیست.");
      return;
    }

    if (!form.province || !form.city) {
      setMessage("استان و شهر را انتخاب کنید.");
      return;
    }

    if (form.password.length < 8) {
      setMessage("رمز عبور باید حداقل ۸ کاراکتر باشد.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setMessage("تکرار رمز عبور مطابقت ندارد.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          storeName: form.storeName,
          phone: form.phone,
          province: form.province,
          city: form.city,
          address: form.address,
          password: form.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "ثبت‌نام انجام نشد.");
        return;
      }

      const redirect = searchParams.get("redirect") || "/";
      const safeRedirect =
        redirect.startsWith("/") && !redirect.startsWith("//")
          ? redirect
          : "/";

      window.location.href = `/login?registered=1&redirect=${encodeURIComponent(safeRedirect)}`;
    } catch {
      setMessage("ارتباط با سرور برقرار نشد.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white p-3 text-gray-800 outline-none transition focus:border-pink-400 focus:ring-2 focus:ring-pink-100";

  return (
    <main className="flex min-h-[75vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-3xl border border-pink-100 bg-white p-7 shadow-sm">
        <Link
          href="/"
          className="mb-7 inline-flex items-center gap-2 text-sm text-gray-500"
        >
          <ArrowRight size={18} />
          بازگشت به خانه
        </Link>

        <div className="mb-7 text-center">
          <Store size={42} className="mx-auto text-pink-600" />
          <h1 className="mt-4 text-2xl font-black text-gray-800">
            ثبت‌نام فروشگاه
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            ایجاد حساب خرید عمده در خونه تولد
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            name="storeName"
            required
            value={form.storeName}
            onChange={handleChange}
            placeholder="نام فروشگاه"
            className={inputClass}
          />

          <input
            name="phone"
            required
            dir="ltr"
            inputMode="numeric"
            maxLength={11}
            value={form.phone}
            onChange={(e) =>
              setForm({
                ...form,
                phone: e.target.value.replace(/\D/g, ""),
              })
            }
            placeholder="شماره موبایل 09123456789"
            className={`${inputClass} text-left`}
          />

          <div className="flex items-center gap-2 pt-2">
            <MapPin size={19} className="text-pink-600" />
            <span className="font-bold text-gray-800">
              نشانی فروشگاه
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <select
              name="province"
              required
              value={form.province}
              onChange={handleChange}
              disabled={loadingLocations}
              className={`${inputClass} min-w-0`}
            >
              <option value="">
                {loadingLocations ? "در حال دریافت..." : "انتخاب استان"}
              </option>

              {provinces
                .slice()
                .sort((a, b) => a.name.localeCompare(b.name, "fa"))
                .map((province) => (
                  <option key={province.id} value={province.name}>
                    {province.name}
                  </option>
                ))}
            </select>

            <select
              name="city"
              required
              value={form.city}
              onChange={handleChange}
              disabled={!form.province || loadingLocations}
              className={`${inputClass} min-w-0`}
            >
              <option value="">
                {!form.province ? "ابتدا استان را انتخاب کنید" : "انتخاب شهر"}
              </option>

              {filteredCities.map((city) => (
                <option key={city.id} value={city.name}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>

          <textarea
            name="address"
            required
            value={form.address}
            onChange={handleChange}
            placeholder="نشانی کامل، پلاک، واحد و کد پستی"
            className={`${inputClass} min-h-24`}
          />

          <div className="flex items-center gap-2 pt-2">
            <Lock size={19} className="text-pink-600" />
            <span className="font-bold text-gray-800">رمز عبور</span>
          </div>

          <input
            type="password"
            name="password"
            required
            minLength={8}
            value={form.password}
            onChange={handleChange}
            placeholder="حداقل ۸ کاراکتر"
            className={inputClass}
          />

          <input
            type="password"
            name="confirmPassword"
            required
            value={form.confirmPassword}
            onChange={handleChange}
            placeholder="تکرار رمز عبور"
            className={inputClass}
          />

          {message && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || loadingLocations}
            className="w-full rounded-xl bg-pink-600 py-3 font-bold text-white transition hover:bg-pink-700 disabled:opacity-60"
          >
            {loading
              ? "در حال ثبت‌نام..."
              : "ایجاد حساب کاربری"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          قبلاً ثبت‌نام کرده‌اید؟
          <Link
            href={`/login?redirect=${encodeURIComponent(searchParams.get("redirect") || "/")}`}
            className="mr-2 font-bold text-pink-600"
          >
            ورود
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[75vh] items-center justify-center">
          در حال بارگذاری...
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
