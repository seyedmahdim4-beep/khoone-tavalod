
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  TicketPercent,
  Megaphone,
  Store,
  LogOut,
  Menu,
  X,
  FileText,
} from "lucide-react";

const menuItems = [
  {
    title: "داشبورد",
    href: "/admin",
    icon: LayoutDashboard,
  },
  {
    title: "مدیریت محصولات",
    href: "/admin/products",
    icon: Package,
  },
  {
    title: "مدیریت سفارش‌ها",
    href: "/admin/orders",
    icon: ShoppingBag,
  },
  {
    title: "فاکتورها",
    href: "/admin/invoices",
    icon: FileText,
  },
  {
    title: "مشتریان",
    href: "/admin/customers",
    icon: Users,
  },
  {
    title: "کدهای تخفیف",
    href: "/admin/coupons",
    icon: TicketPercent,
  },
  {
    title: "اطلاعیه‌ها",
    href: "/admin/announcements",
    icon: Megaphone,
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    try {
      const response = await fetch("/api/logout", {
        method: "POST",
      });

      if (response.ok) {
        router.push("/login");
        router.refresh();
      }
    } catch (error) {
      console.error("Admin logout error:", error);
    }
  }

  function renderMenuItems() {
    return menuItems.map((item) => {
      const Icon = item.icon;
      const active =
        item.href === "/admin"
          ? pathname === "/admin"
          : pathname.startsWith(item.href);

      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setMobileOpen(false)}
          className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
            active
              ? "bg-pink-600 text-white shadow-md shadow-pink-200"
              : "text-gray-600 hover:bg-pink-50 hover:text-pink-600"
          }`}
        >
          <Icon size={20} />
          <span>{item.title}</span>
        </Link>
      );
    });
  }

  return (
    <>
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-pink-100 bg-white px-4 py-3 md:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-50 text-pink-600"
          aria-label={mobileOpen ? "بستن منو" : "باز کردن منو"}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <div className="text-right">
          <p className="font-black text-pink-600">خونه تولد</p>
          <p className="text-[10px] text-gray-400">پنل مدیریت</p>
        </div>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 bg-black/30 md:hidden">
          <aside className="absolute right-0 top-0 flex h-full w-72 max-w-[85%] flex-col bg-white p-4 shadow-xl">
            <div className="mb-6 flex items-center justify-between border-b border-pink-100 pb-4">
              <div>
                <h2 className="text-lg font-black text-pink-600">
                  خونه تولد
                </h2>
                <p className="mt-1 text-xs text-gray-400">پنل مدیریت</p>
              </div>

              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-pink-50"
                aria-label="بستن منو"
              >
                <X size={21} />
              </button>
            </div>

            <nav className="flex flex-col gap-2">
              {renderMenuItems()}
            </nav>

            <div className="mt-auto border-t border-gray-100 pt-4">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-pink-50 hover:text-pink-600"
              >
                <Store size={20} />
                مشاهده فروشگاه
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-500 hover:bg-red-50"
              >
                <LogOut size={20} />
                خروج از پنل
              </button>
            </div>
          </aside>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 -z-10 h-full w-full"
            aria-label="بستن منو"
          />
        </div>
      )}

      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-l border-pink-100 bg-white p-5 md:flex">
        <div className="mb-8 border-b border-pink-100 pb-5">
          <h2 className="text-2xl font-black text-pink-600">خونه تولد</h2>
          <p className="mt-2 text-xs text-gray-400">پنل مدیریت فروشگاه</p>
        </div>

        <nav className="flex flex-col gap-2">
          {renderMenuItems()}
        </nav>

        <div className="mt-auto border-t border-gray-100 pt-4">
          <Link
            href="/"
            className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-pink-50 hover:text-pink-600"
          >
            <Store size={20} />
            مشاهده فروشگاه
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-50"
          >
            <LogOut size={20} />
            خروج از پنل
          </button>
        </div>
      </aside>
    </>
  );
}
