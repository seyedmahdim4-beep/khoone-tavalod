"use client";

import Link from "next/link";
import {
  Phone,
  MapPin,
  Mail,
  Heart,
  ShieldCheck,
  ArrowUp,
} from "lucide-react";

const quickLinks = [
  { label: "صفحه اصلی", href: "/" },
  { label: "فروشگاه محصولات", href: "/products" },
  { label: "علاقه‌مندی‌ها", href: "/favorites" },
  { label: "سبد خرید", href: "/cart" },
  { label: "حساب کاربری", href: "/login" },
];

const categories = [
  " تم تولد",
  " آتیش بازی",
  " تزئینات کیک ",
  "  کادویی",
  "مواد اولیه ",
];

const titleStyle = "mb-5 text-base font-black text-[#713B52]";
const linkStyle =
  "text-sm text-[#78334F] transition-colors hover:text-[#D94F87]";

const iconBox =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/70 text-[#D94F87]";

export default function Footer() {
  return (
    <footer className="mt-20 overflow-hidden border-t border-[#F2B6CC] bg-[#F9D4E2] text-[#713B52]">
      <div className="mx-auto max-w-7xl px-4 pb-10 pt-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 text-center sm:grid-cols-2 sm:text-right lg:grid-cols-4">

          {/* معرفی فروشگاه */}
          <div className="flex flex-col items-center sm:items-start">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm">
                🎂
              </span>
              <span className="text-2xl font-black text-[#713B52]">
                خونه تولد
              </span>
            </Link>

            <p className="mt-5 max-w-sm text-center text-sm leading-8 text-[#78334F] sm:text-right">
              خونه تولد، همراه شما در دنیای شیرین قنادی؛
              تأمین‌کننده لوازم، ابزار و مواد اولیه قنادی
              با هدف آسان‌تر کردن خرید عمده برای فروشگاه‌ها
              و فعالان این حوزه.
            </p>

            <div className="mt-5 flex items-center gap-3">
              <a href="#" target="_blank" rel="noopener noreferrer"
                aria-label="اینستاگرام خونه تولد"
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/80 transition hover:-translate-y-1 hover:bg-white">
                <img src="/icons/instagram.svg" alt="اینستاگرام" className="h-6 w-6" />
              </a>

              <a href="#" target="_blank" rel="noopener noreferrer"
                aria-label="روبیکا خونه تولد"
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/80 transition hover:-translate-y-1 hover:bg-white">
                <img src="/icons/rubika.svg" alt="روبیکا" className="h-6 w-6" />
              </a>

              <a href="#" target="_blank" rel="noopener noreferrer"
                aria-label="تلگرام خونه تولد"
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/80 transition hover:-translate-y-1 hover:bg-white">
                <img src="/icons/telegram.svg" alt="تلگرام" className="h-6 w-6" />
              </a>
            </div>
          </div>

          {/* دسترسی سریع */}
          <div className="flex flex-col items-center sm:items-start">
            <h3 className={titleStyle}>دسترسی سریع</h3>
            <ul className="flex flex-col items-center space-y-4 sm:items-start">
              {quickLinks.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={linkStyle}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* دسته‌بندی‌ها */}
          <div className="flex flex-col items-center sm:items-start">
            <h3 className={titleStyle}>دسته‌بندی محصولات</h3>
            <ul className="flex flex-col items-center space-y-4 sm:items-start">
              {categories.map((category) => (
                <li key={category}>
                  <Link href="/products" className={linkStyle}>
                    {category}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* تماس با ما */}
          <div className="flex flex-col items-center sm:items-start">
            <h3 className={titleStyle}>ارتباط با ما</h3>
            <div className="flex flex-col items-center gap-5 sm:items-start">
              <a href="tel:09XXXXXXXXX"
                className="flex flex-col items-center gap-2 text-center text-sm text-[#78334F] transition hover:text-[#D94F87] sm:flex-row sm:text-right">
                <span className={iconBox}><Phone size={19} /></span>
                شماره تماس : 09197060554
              </a>

              <a href="mailto:info@example.com"
                className="flex flex-col items-center gap-2 text-center text-sm text-[#78334F] transition hover:text-[#D94F87] sm:flex-row sm:text-right">
                <span className={iconBox}><Mail size={19} /></span>
                ایمیل :seyedmahdim4@gmail.com
              </a>

              <div className="flex flex-col items-center gap-2 text-center text-sm text-[#78334F] sm:flex-row sm:text-right">
                <span className={iconBox}><MapPin size={19} /></span>
                آدرس فروشگاه:  استان گلستان-شهرستان مینودشت
              </div>
            </div>
          </div>
        </div>

        {/* بخش اعتماد */}
        <div className="mt-14 grid gap-5 border-t border-[#F2B6CC] pt-8 text-center md:grid-cols-2">
          <div className="flex justify-center rounded-2xl border border-white/70 bg-white/50 p-5 md:justify-start">
            <div className="flex flex-col items-center gap-3 md:flex-row">
              <ShieldCheck className="text-[#D94F87]" size={28} />
              <div>
                <h3 className="font-black text-[#713B52]">
                  خرید مطمئن از خونه تولد
                </h3>
                <p className="mt-1 text-xs leading-6 text-[#78334F]">
                  پشتیبانی و همراهی در مسیر خرید عمده لوازم قنادی
                </p>
              </div>
            </div>
          </div>

          <div className="flex min-h-28 items-center justify-center rounded-2xl border border-dashed border-[#E9A9C1] bg-white/50 p-4">
            <div className="text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#D94F87] shadow-sm">
                <ShieldCheck size={23} />
              </div>
              <p className="text-sm font-bold text-[#713B52]">
                محل قرارگیری نماد اعتماد الکترونیکی
              </p>
              <p className="mt-1 text-xs text-[#78334F]">
                کد و تصویر رسمی اینماد را اینجا قرار می‌دهیم
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* نوار پایانی */}
      <div className="border-t border-[#F2B6CC] bg-[#F2B6CC]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-5 text-center sm:flex-row sm:px-6 lg:px-8">
          <p className="text-xs leading-6 text-[#713B52]">
            © {new Date().getFullYear()} خونه تولد؛ تمامی حقوق محفوظ است.
          </p>

          <div className="flex items-center gap-2 text-xs text-[#713B52]">

            designed by MAHDI MOUSAVI

          </div>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#D94F87] shadow-sm transition hover:bg-[#D94F87] hover:text-white"
          >
            بازگشت به بالا
            <ArrowUp size={15} />
          </button>
        </div>
      </div>
    </footer>
  );
}