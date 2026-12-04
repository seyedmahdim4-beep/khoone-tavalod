
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Menu,
  X,
  Heart,
  ChevronDown,
  LogOut,
  UserRound,
  ShieldCheck,
} from "lucide-react";

const categories = [
  " تم تولد",
  " آتیش بازی",
  " تزئینات کیک ",
  "  کادویی",
  "مواد اولیه ",
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [hasCartItems, setHasCartItems] = useState(false);
  const [hasFavorites, setHasFavorites] = useState(false);

  const refreshIndicators = useCallback(async () => {
    try {
      const cart = JSON.parse(
        localStorage.getItem("khone-cart") || "[]"
      );

      setHasCartItems(
        Array.isArray(cart) &&
          cart.some((item) => item.available !== false)
      );
    } catch {
      setHasCartItems(false);
    }

    try {
      const response = await fetch("/api/favorites", {
        cache: "no-store",
      });

      if (!response.ok) {
        setHasFavorites(false);
        return;
      }

      const data = await response.json();

      const favorites =
        data.favorites ??
        data.products ??
        data.data?.favorites ??
        data.data?.products ??
        [];

      setHasFavorites(
        Array.isArray(favorites) && favorites.length > 0
      );
    } catch {
      setHasFavorites(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function initialize() {
      try {
        const response = await fetch("/api/me", {
          cache: "no-store",
        });

        const data = await response.json();

        const user =
          data.user ??
          data.data?.user ??
          data.data ??
          {};

        if (mounted) {
          const authenticated =
            data.loggedIn === true || data.success === true;

          setLoggedIn(authenticated);
          setIsAdmin(
            authenticated &&
              (user.role === "admin" || data.role === "admin")
          );
        }
      } catch {
        if (mounted) {
          setLoggedIn(false);
          setIsAdmin(false);
        }
      } finally {
        if (mounted) setLoading(false);
      }

      if (mounted) {
        refreshIndicators();
      }
    }

    initialize();

    const handleUpdate = () => {
      if (mounted) refreshIndicators();
    };

    window.addEventListener("storage", handleUpdate);
    window.addEventListener("cartUpdated", handleUpdate);
    window.addEventListener("favoritesUpdated", handleUpdate);
    window.addEventListener("focus", handleUpdate);

    return () => {
      mounted = false;
      window.removeEventListener("storage", handleUpdate);
      window.removeEventListener("cartUpdated", handleUpdate);
      window.removeEventListener("favoritesUpdated", handleUpdate);
      window.removeEventListener("focus", handleUpdate);
    };
  }, [refreshIndicators]);

  async function handleLogout() {
    try {
      const response = await fetch("/api/logout", {
        method: "POST",
      });

      if (response.ok) {
        setLoggedIn(false);
        setIsAdmin(false);
        setHasFavorites(false);
        setHasCartItems(false);
        setMenuOpen(false);
        window.location.href = "/";
      }
    } catch (error) {
      console.error("Logout error:", error);
    }
  }

  const closeMenu = () => setMenuOpen(false);

  const mobileItemClass =
    "flex w-full items-center justify-center gap-3 rounded-2xl border border-[#F0E1E7] bg-[#F9EEF2] px-4 py-3.5 text-sm font-semibold text-[#604B54] shadow-sm transition-all duration-200 hover:border-[#D9A5B6] hover:bg-[#F4E3EA] hover:text-[#A95773] active:scale-[0.98]";

  return (
    <header className="sticky top-0 z-50 border-b border-[#F0E1E7] bg-white shadow-sm">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex h-20 items-center justify-between gap-3">
          <Link href="/" className="shrink-0">
            <span className="text-2xl font-black text-pink-600">
              خونه تولد
            </span>
            <p className="text-[10px] text-[#A38E97]">
              فروش عمده لوازم قنادی
            </p>
          </Link>

          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <Link
              href="/favorites"
              className="relative flex text-[#806B74] transition hover:text-[#B96882]"
              aria-label="علاقه‌مندی‌ها"
            >
              <Heart size={23} />
              {hasFavorites && (
                <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#C97891]" />
              )}
            </Link>

            <Link
              href="/cart"
              className="relative flex min-h-10 min-w-10 items-center justify-center text-[#806B74] transition hover:text-[#B96882]"
              aria-label="سبد خرید"
            >
              <ShoppingCart size={24} />
              {hasCartItems && (
                <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#C97891]" />
              )}
            </Link>

            {!loading && (
              <div className="hidden items-center gap-2 sm:flex">
                {loggedIn ? (
                  <>
                    {isAdmin && (
                      <Link
                        href="/admin"
                        className="flex items-center gap-2 rounded-xl bg-[#C97891] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#A95773]"
                      >
                        <ShieldCheck size={17} />
                        ورود به پنل ادمین
                      </Link>
                    )}

                    <Link
                      href="/profile"
                      className="rounded-xl border border-[#E8C8D3] px-4 py-2 text-sm font-semibold text-[#B96882] transition hover:bg-[#F9EEF2]"
                    >
                      حساب من
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center gap-2 rounded-xl border border-[#E8C8D3] px-4 py-2 text-sm font-semibold text-[#B96882] transition hover:bg-[#F9EEF2]"
                    >
                      <LogOut size={17} />
                      خروج
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      className="rounded-xl border border-[#E8C8D3] px-4 py-2 text-sm font-semibold text-[#B96882] transition hover:bg-[#F9EEF2]"
                    >
                      ورود
                    </Link>

                    <Link
                      href="/register"
                      className="rounded-xl bg-[#C97891] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#A95773]"
                    >
                      ثبت‌نام
                    </Link>
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="relative z-[60] flex min-h-11 min-w-11 items-center justify-center rounded-xl text-[#604B54] transition hover:bg-[#F9EEF2] md:hidden"
              aria-label={menuOpen ? "بستن منو" : "باز کردن منو"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        <div className="hidden items-center gap-8 border-t border-[#F3E8EC] py-3 text-sm md:flex">
          <button
            type="button"
            className="flex items-center gap-2 font-semibold text-[#B96882]"
          >
            دسته‌بندی محصولات
            <ChevronDown size={16} />
          </button>

          {categories.map((category) => (
            <Link
              key={category}
              href="/products"
              className="text-[#806B74] transition hover:text-[#B96882]"
            >
              {category}
            </Link>
          ))}
        </div>

        {menuOpen && (
          <nav className="relative z-40 border-t border-[#F0E1E7] bg-white px-2 py-5 md:hidden">
            <div className="mx-auto flex max-w-md flex-col items-center gap-2.5 text-sm">
              {!loading &&
                (loggedIn ? (
                  <>
                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={closeMenu}
                        className={`${mobileItemClass} border-[#D9A5B6] bg-[#C97891] text-white hover:bg-[#A95773] hover:text-white`}
                      >
                        <ShieldCheck size={19} />
                        ورود به پنل ادمین
                      </Link>
                    )}

                    <Link
                      href="/profile"
                      onClick={closeMenu}
                      className={mobileItemClass}
                    >
                      <UserRound size={19} className="text-[#B96882]" />
                      حساب من
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className={`${mobileItemClass} text-[#A95773]`}
                    >
                      <LogOut size={19} />
                      خروج از حساب کاربری
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={closeMenu}
                      className={mobileItemClass}
                    >
                      ورود به حساب کاربری
                    </Link>

                    <Link
                      href="/register"
                      onClick={closeMenu}
                      className="flex w-full items-center justify-center rounded-2xl bg-[#C97891] px-4 py-3.5 text-sm font-bold text-white shadow-md shadow-[#F0DCE4] transition hover:bg-[#A95773] active:scale-[0.98]"
                    >
                      ثبت‌نام فروشگاه
                    </Link>
                  </>
                ))}

              <div className="my-2 h-px w-full bg-[#F0E1E7]" />

              <Link
                href="/favorites"
                onClick={closeMenu}
                className={mobileItemClass}
              >
                <Heart size={19} className="text-[#B96882]" />
                علاقه‌مندی‌ها
                {hasFavorites && (
                  <span className="h-2.5 w-2.5 rounded-full bg-[#C97891]" />
                )}
              </Link>

              <Link
                href="/cart"
                onClick={closeMenu}
                className={mobileItemClass}
              >
                <ShoppingCart size={19} className="text-[#B96882]" />
                سبد خرید
                {hasCartItems && (
                  <span className="h-2.5 w-2.5 rounded-full bg-[#C97891]" />
                )}
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
