
"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Phone, Lock, ArrowRight, Store } from "lucide-react";

function LoginContent() {
  const searchParams = useSearchParams();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e) {
    e.preventDefault();
    setError("");

    if (!/^09\d{9}$/.test(phone)) {
      setError("شماره موبایل معتبر نیست.");
      return;
    }

    if (!password) {
      setError("رمز عبور را وارد کنید.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "ورود ناموفق بود.");
        return;
      }

      const redirect = searchParams.get("redirect") || "/";
      const safeRedirect =
        redirect.startsWith("/") && !redirect.startsWith("//")
          ? redirect
          : "/";

      window.location.href = safeRedirect;
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-pink-50/50 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-pink-100 bg-white p-7 shadow-xl">
        <div className="mb-5 flex justify-center">
          <div className="rounded-2xl bg-pink-100 p-4 text-pink-600">
            <Store size={32} />
          </div>
        </div>

        <h1 className="text-center text-2xl font-bold text-gray-800">
          ورود به خونه تولد
        </h1>

        <p className="mb-7 mt-2 text-center text-sm text-gray-500">
          وارد حساب فروشگاهی خود شوید
        </p>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-gray-700">
              شماره موبایل
            </label>
            <div className="relative">
              <Phone
                className="absolute right-3 top-3.5 text-gray-400"
                size={19}
              />
              <input
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09123456789"
                maxLength={11}
                className="w-full rounded-xl border border-pink-100 bg-pink-50/40 py-3 pl-4 pr-11 text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-pink-400 focus:bg-white focus:ring-2 focus:ring-pink-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-700">
              رمز عبور
            </label>
            <div className="relative">
              <Lock
                className="absolute right-3 top-3.5 text-gray-400"
                size={19}
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="رمز عبور خود را وارد کنید"
                className="w-full rounded-xl border border-pink-100 bg-pink-50/40 py-3 pl-4 pr-11 text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-pink-400 focus:bg-white focus:ring-2 focus:ring-pink-100"
              />
            </div>
          </div>

          {error && (
            <p className="text-center text-sm text-red-500">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-pink-500 py-3 font-bold text-white transition hover:bg-pink-600 disabled:opacity-60"
          >
            {loading ? "در حال ورود..." : "ورود به حساب"}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-500">
          هنوز حساب ندارید؟{" "}
          <Link
            href={`/register?redirect=${encodeURIComponent(searchParams.get("redirect") || "/")}`}
            className="font-bold text-pink-600 hover:text-pink-700"
          >
            ثبت‌نام فروشگاه
          </Link>
        </div>

        <Link
          href="/"
          className="mt-6 flex items-center justify-center gap-2 text-sm text-gray-500 transition hover:text-pink-600"
        >
          <ArrowRight size={16} />
          بازگشت به فروشگاه
        </Link>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-pink-50/50 text-gray-600">
          در حال بارگذاری...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
